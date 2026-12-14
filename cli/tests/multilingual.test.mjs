import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import createI18n from '../../compat/i18n.cjs';
import { PreferencesStore } from '../../compat/preferences.mjs';
import { platformPaths } from '../../compat/platform.mjs';
import { normalize } from '../metrics.mjs';
import { displayWidth, labels, render } from '../render.mjs';

const languages = createI18n().languages.map(item => item.code);
const script = fileURLToPath(new URL('../statusline.mjs', import.meta.url));
const strip = text => text.replace(/\x1b\[[\d;]*m/g, '');
const sample = normalize({
  model: { display_name: 'Model 日本語 한국어 e\u0301 👩‍💻' },
  agent_state: 'working', terminal_width: 500,
  context_window: { used_percentage: 44.2, context_window_size: 1048576,
    current_usage: { input_tokens: 190, output_tokens: 346, cache_read_input_tokens: 17244, cache_creation_input_tokens: 0 } },
  quota: { 'gemini-weekly': { remaining_fraction: 0.72, reset_in_seconds: 8100 } },
  subagents: [{ name: 'Worker', model: 'Gemini', status: 'working' }],
});
const expectedContext = { en: 'Context', 'zh-CN': '上下文', 'zh-TW': '上下文', fr: 'Contexte', ja: 'コンテキスト', ko: '컨텍스트', de: 'Kontext', es: 'Contexto', ru: 'Контекст', vi: 'Ngữ cảnh', 'pt-BR': 'Contexto', tr: 'Bağlam' };

test('CLI has a complete label dictionary for every registered locale', () => {
  assert.equal(languages.length, 12);
  assert.deepEqual(Object.keys(labels).sort(), [...languages].sort());
  for (const language of languages) {
    const dictionary = labels[language];
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(labels.en).sort(), language);
    assert.ok(Object.values(dictionary).every(value => typeof value === 'string' && value.trim()), language);
    assert.equal(dictionary.context, expectedContext[language]);
    const output = render(sample, { language, width: 500, details: true, color: false });
    for (const key of ['context', 'cache', 'read', 'left', 'week', 'working', 'capacity', 'input', 'output', 'created']) {
      assert.ok(output.includes(dictionary[key]), `${language}: missing ${key}`);
    }
    for (const state of ['idle', 'thinking', 'tool_use', 'initializing', 'unknown']) {
      assert.ok(render({ ...sample, state }, { language, width: 500, color: false }).includes(dictionary[state]), `${language}: ${state}`);
    }
    assert.ok(render({ ...sample, quotas: [] }, { language, width: 500, color: false }).includes(`${dictionary.quota} --`));
    assert.ok(render({ ...sample, quotas: sample.quotas.map(quota => ({ ...quota, disabled: true })) }, { language, width: 500, color: false }).includes(dictionary.disabled));
    assert.ok(render({ ...sample, subagents: [{ name: 'Worker' }] }, { language, width: 500, details: true, color: false }).includes(dictionary.subagents));
  }
  assert.equal(render(sample, { language: '__proto__', color: false }), render(sample, { language: 'en', color: false }));
});

test('all locales clip by terminal cells without breaking ANSI or Unicode clusters', () => {
  for (const language of languages) for (const width of [1, 2, 8, 16, 25, 32, 40, 55, 80, 100, 120, 500]) {
    for (const details of [false, true]) {
      const options = { language, width, details, showModel: true, now: 0 };
      const plain = render(sample, { ...options, color: false });
      assert.equal(strip(render(sample, { ...options, color: true })), plain);
      for (const line of plain.split('\n')) assert.ok(displayWidth(line) <= width, `${language} ${width}: ${line}`);
      assert.doesNotMatch(plain, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u);
    }
  }
});

test('CLI restores each saved locale, accepts explicit overrides, and never rewrites preferences', async t => {
  const home = await mkdtemp(join(tmpdir(), 'pulse-cli-languages-'));
  t.after(() => rm(home, { recursive: true, force: true }));
  const env = { ...process.env, HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: join(home, 'config'), XDG_DATA_HOME: join(home, 'data'), APPDATA: join(home, 'roaming'), LOCALAPPDATA: join(home, 'local') };
  const file = join(dirname(platformPaths({ home, env }).settings), 'preferences.json');
  await mkdir(dirname(file), { recursive: true });
  const store = new PreferencesStore({ file });
  const run = args => spawnSync(process.execPath, [script, '--preview', '--no-color', '--width', '500', ...args], { encoding: 'utf8', env, timeout: 10000 });
  const fresh = run([]);
  assert.equal(fresh.status, 0, fresh.stderr);
  assert.ok(fresh.stdout.startsWith('Context '), 'unset preference defaults to English');
  const help = run(['--help']);
  assert.equal(help.status, 0, help.stderr);
  assert.ok(help.stdout.includes(languages.join('|')));
  for (const language of languages) {
    await store.set({ language });
    const before = await readFile(file, 'utf8');
    for (const [args, expected] of [[[], language], [['--language', language], language], [['--language', 'en'], 'en']]) {
      const result = run(args);
      assert.equal(result.status, 0, result.stderr);
      assert.ok(result.stdout.startsWith(`${expectedContext[expected]} `), `${language}: ${result.stdout}`);
    }
    assert.equal(await readFile(file, 'utf8'), before);
  }
  for (const value of ['zh', 'fr-CA', 'pt', 'EN', '__proto__', '../fr', '']) {
    const result = run(['--language', value]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'Antigravity Dashboard: --\n');
  }
  assert.equal(run(['--language']).status, 1);
  assert.deepEqual(await readdir(dirname(file)), ['preferences.json']);
});
