// Offline fixture for exercising the real serializable picker in Tabbit.
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const source=readFileSync(join(root,'compat/i18n.cjs'),'utf8');
const factory=source.slice(source.indexOf('module.exports = ')+'module.exports = '.length).trim().replace(/;$/,'');
const target=join(root,'.data/localization/picker-fixture.html');
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Real language picker fixture</title><style>
:root{--pulse-border:#c5c7cc;--pulse-card:#fff;--pulse-background:#f6f7f9;--pulse-foreground:#24272b;--pulse-muted:#747780;--pulse-hover:#f0f1f4;--pulse-shadow:#20263322;--pulse-font:system-ui}body{font:14px system-ui;background:var(--pulse-background);padding:20px;margin:0;color:var(--pulse-foreground)}.fixture{max-width:600px;margin:auto;border:1px solid var(--pulse-border);border-radius:16px;padding:20px;background:var(--pulse-card)}.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:24px 0}h1{font-size:18px}button:focus-visible{outline:2px solid #3864bd;outline-offset:2px}#footer{position:fixed;bottom:20px;left:20px;right:20px}.note{color:var(--pulse-muted);font-size:12px}#shadow{margin:20px 0}pre{white-space:pre-wrap}button[data-save-failed=true]{color:#a33!important}
</style><section class="fixture"><h1>Actual shared picker</h1><p class="note">Real compat/i18n.cjs. Local test preferences only.</p><div class="row"><span>Panel language</span><button id="panel-language" type="button"></button></div><div id="shadow"></div><button id="fail-next" type="button">Fail next save</button><button id="dispose" type="button">Dispose pickers</button><pre id="status" role="status">Ready</pre></section><div id="footer"><button id="footer-language" type="button"></button></div>
<script>const create=${factory};
const language=create('zh-CN'),status=document.getElementById('status');let stored={language:'zh-CN',revision:1},fail=false;
const shadow=document.getElementById('shadow').attachShadow({mode:'open'});const shadowButton=document.createElement('button');shadowButton.id='shadow-language';shadowButton.type='button';shadow.append(shadowButton);
const buttons=[document.getElementById('panel-language'),shadowButton,document.getElementById('footer-language')];const pickers=[];
function repaint(){for(let i=0;i<pickers.length;i++){buttons[i].dataset.saveFailed=String(preferences.error);pickers[i].update()}status.textContent=JSON.stringify({language:language.language,error:preferences.error,stored:stored.language})}
const preferences=language.connectPreferences({read:async()=>stored,write:async update=>{if(fail){fail=false;throw new Error('fixture save failure')}stored={...stored,...update,revision:stored.revision+1};return stored},changed:()=>{if(pickers.length)repaint()}});
for(const button of buttons)pickers.push(language.mountLanguagePicker({button,choose:value=>preferences.choose(value)}));
document.getElementById('fail-next').onclick=()=>{fail=true};document.getElementById('dispose').onclick=()=>{for(const picker of pickers)picker.dispose();preferences.dispose();status.textContent='Disposed'};
window.fixture={language,preferences,pickers,getStored:()=>stored};
</script></html>`;
mkdirSync(dirname(target),{recursive:true});writeFileSync(target,html);
console.log('Fixture: '+target);
