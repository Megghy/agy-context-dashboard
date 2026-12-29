import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { trajectoryMetrics } from '../metrics.mjs';
import { MetricsStore } from '../store.mjs';
import { SessionHistory } from '../history.mjs';

const CLOUD_ID = 'e047c94f-37e7-444b-a206-800cb02886a8';

test('trajectoryMetrics falls back to step metadata.modelUsage when cloud generatorMetadata has no chatModel', () => {
  const raw = {
    status: 'CASCADE_RUN_STATUS_IDLE',
    numTotalSteps: 3,
    numTotalGeneratorMetadata: 3,
    trajectory: {
      cascadeId: CLOUD_ID,
      steps: [
        { type: 'CORTEX_STEP_TYPE_USER_INPUT', status: 'CORTEX_STEP_STATUS_DONE', metadata: { createdAt: '2026-12-27T01:00:00Z' } },
        {
          type: 'CORTEX_STEP_TYPE_PLANNER_RESPONSE',
          status: 'CORTEX_STEP_STATUS_DONE',
          metadata: {
            createdAt: '2026-12-27T01:00:01Z',
            finishedGeneratingAt: '2026-12-27T01:00:04Z',
            generatorModel: 'MODEL_GOOGLE_GEMINI_INTERNAL_BYOM',
            modelUsage: {
              inputTokens: '1000',
              cacheReadTokens: '9000',
              outputTokens: '500',
              thinkingOutputTokens: '100',
              responseOutputTokens: '400',
            },
          },
          plannerResponse: { response: '1' },
        },
        {
          type: 'CORTEX_STEP_TYPE_PLANNER_RESPONSE',
          status: 'CORTEX_STEP_STATUS_DONE',
          metadata: {
            createdAt: '2026-12-27T01:00:10Z',
            finishedGeneratingAt: '2026-12-27T01:00:13Z',
            generatorModel: 'MODEL_GOOGLE_GEMINI_INTERNAL_BYOM',
            modelUsage: {
              inputTokens: '2200',
              cacheReadTokens: '40548',
              outputTokens: '792',
              thinkingOutputTokens: '138',
              responseOutputTokens: '654',
            },
          },
          plannerResponse: { response: '1' },
        },
      ],
      generatorMetadata: [{ stepIndices: [0] }, { stepIndices: [1] }, { stepIndices: [2] }],
    },
  };

  const result = trajectoryMetrics(raw);
  assert.equal(result.requests, 2);
  assert.equal(result.model, 'Gemini (Internal BYOM)');
  assert.equal(result.tokens.uncachedTokens, 3200);
  assert.equal(result.tokens.cachedTokens, 49548);
  assert.equal(result.tokens.inputTokens, 52748);
  assert.equal(result.tokens.outputTokens, 1292);
  assert.equal(result.tokens.totalTokens, 54040);
  assert.equal(result.cache.measuredRequests, 2);
  assert.ok(Math.abs(result.cache.hitRate - 49548 / 52748) < 1e-9);
  assert.equal(result.context.usedTokens, 43540);
  assert.equal(result.context.maxTokens, null);
  assert.equal(result.context.estimated, false);
  assert.equal(result.context.model, 'Gemini (Internal BYOM)');
});

test('MetricsStore.snapshot recovers cloud conversation metrics via direct step RPC and marks running status', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'ag-cloud-metrics-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const steps = [
    {
      type: 'CORTEX_STEP_TYPE_PLANNER_RESPONSE',
      status: 'CORTEX_STEP_STATUS_RUNNING',
      metadata: {
        createdAt: '2026-12-27T02:00:00Z',
        generatorModel: 'MODEL_PLACEHOLDER_M533',
        modelUsage: {
          inputTokens: '2000',
          cacheReadTokens: '18000',
          outputTokens: '400',
        },
      },
      plannerResponse: { response: '1' },
    },
  ];
  const client = {
    discover: async () => ({ port: 12345, csrf: 'tok', pid: 99 }),
    call: async (method, body) => {
      if (method === 'GetUserStatus') return { userStatus: { email: 'cloud@example.test' } };
      if (method === 'RetrieveUserQuotaSummary') return { response: { groups: [] } };
      if (method === 'GetCascadeTrajectorySteps') return { steps: body.stepOffset === 0 ? steps : [] };
      if (method === 'GetCascadeTrajectoryGeneratorMetadata') return { generatorMetadata: body.generatorMetadataOffset === 0 ? [{ stepIndices: [0] }] : [] };
      return {};
    },
    trajectory: async () => { throw new Error('会话暂时没有可用统计'); },
  };

  const store = new MetricsStore(client, { history: new SessionHistory(dir), background: null, transcripts: null });
  t.after(() => store.dispose());

  const snap = await store.snapshot({ conversationId: CLOUD_ID, selectLatest: false });
  assert.equal(snap.sessionError, null);
  assert.equal(snap.speed.archivedFallback, 'rpc');
  assert.equal(snap.speed.status, 'CASCADE_RUN_STATUS_RUNNING');
  assert.equal(snap.speed.requests, 1);
  assert.equal(snap.speed.model, 'Gemini 4 Neon (Medium)');
  assert.equal(snap.speed.tokens.totalTokens, 20400);
  assert.equal(snap.speed.context.usedTokens, 20400);
  assert.equal(snap.speed.context.maxTokens, null);
});

test('MetricsStore.snapshot upgrades cloud session context capacity when StreamAgentStateUpdates provides contextWindowUsage', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'ag-cloud-stream-ctx-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const steps = [
    {
      type: 'CORTEX_STEP_TYPE_PLANNER_RESPONSE',
      status: 'CORTEX_STEP_STATUS_DONE',
      metadata: {
        createdAt: '2026-12-27T02:05:00Z',
        generatorModel: 'MODEL_PLACEHOLDER_M533',
        modelUsage: {
          inputTokens: '4000',
          cacheReadTokens: '46000',
          outputTokens: '500',
        },
      },
      plannerResponse: { response: '1' },
    },
  ];
  const client = {
    discover: async () => ({ port: 12345, csrf: 'tok', pid: 100 }),
    call: async (method, body) => {
      if (method === 'GetUserStatus') return { userStatus: { email: 'cloud@example.test' } };
      if (method === 'RetrieveUserQuotaSummary') return { response: { groups: [] } };
      if (method === 'GetCascadeTrajectorySteps') return { steps: body.stepOffset === 0 ? steps : [] };
      if (method === 'GetCascadeTrajectoryGeneratorMetadata') return { generatorMetadata: body.generatorMetadataOffset === 0 ? [{ stepIndices: [0] }] : [] };
      return {};
    },
    streamContextWindowUsage: async () => ({
      contextWindowUsage: {
        estimatedTokensUsed: 50500,
        maxContextTokens: 512000,
        tokenGroups: [
          { name: 'System prompt', type: 'TOKEN_TYPE_SYSTEM_PROMPT', source: 'BUILTIN', numTokens: 12000 },
          { name: 'Chat messages', type: 'TOKEN_TYPE_CHAT_MESSAGES', source: 'BUILTIN', numTokens: 38500 },
        ],
      },
    }),
    trajectory: async () => { throw new Error('会话暂时没有可用统计'); },
  };

  const store = new MetricsStore(client, { history: new SessionHistory(dir), background: null, transcripts: null });
  t.after(() => store.dispose());

  const snap = await store.snapshot({ conversationId: CLOUD_ID, selectLatest: false });
  assert.equal(snap.sessionError, null);
  assert.equal(snap.speed.context.usedTokens, 50500);
  assert.equal(snap.speed.context.maxTokens, 512000);
  assert.ok(Math.abs(snap.speed.context.usedFraction - 50500 / 512000) < 1e-9);
  assert.ok(snap.speed.contextComposition);
});
