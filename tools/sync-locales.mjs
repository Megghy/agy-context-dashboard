// Keep the injected factory self-contained: locale JSON is embedded at build time.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, dirname} from 'node:path';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const target=join(root,'compat/i18n.cjs');
const start='  // generated-locales:start';
const end='  // generated-locales:end';
const directory=join(root,'compat/locales');
const locales=Object.fromEntries(readdirSync(directory).filter(name=>name.endsWith('.json')).sort().map(name=>[name.slice(0,-5),JSON.parse(readFileSync(join(directory,name),'utf8'))]));
const generated=start+'\n  for (const [code, entries] of Object.entries('+JSON.stringify(locales,null,2).split('\n').join('\n  ')+')) dictionary[code] = {...dictionary[code], ...entries};\n'+end;
const source=readFileSync(target,'utf8');
const from=source.indexOf(start),to=source.indexOf(end);
if(from<0||to<from)throw new Error('Missing generated locale markers');
const updated=source.slice(0,from)+generated+source.slice(to+end.length);
if(process.argv.includes('--check')){
  if(source!==updated)throw new Error('Embedded locales are stale. Run node tools/sync-locales.mjs');
  console.log('PASS embedded locales match '+Object.keys(locales).length+' source dictionaries');
}else{
  writeFileSync(target,updated);
  console.log('Embedded '+Object.keys(locales).length+' locale dictionaries');
}
