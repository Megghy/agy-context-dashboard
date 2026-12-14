// Real frontend, separate origins/browser contexts, and recreated disk-backed services.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {PreferencesStore} from '../compat/preferences.mjs';
import {panelAppSource} from '../sidecars/panel/panel-source.mjs';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFile(join(root,path),'utf8');
const extract=source=>source.slice(source.indexOf('module.exports = ')+17).trim().replace(/;$/,'');
const [i18n,widget,theme]=await Promise.all(['compat/i18n.cjs','compat/inline-widget.cjs','compat/theme.cjs'].map(read));
const themeCss=createRequire(import.meta.url)('../compat/theme.cjs')().css(':root');
const directory=await mkdtemp(join(tmpdir(),'pulse-language-ui-')),file=join(directory,'preferences.json');
const id='11111111-1111-1111-1111-111111111111';
async function serve() {
  const store=new PreferencesStore({file});
  let completedWrites=0;
  const server=createServer(async(req,res)=>{
    try {
      const path=new URL(req.url,'http://127.0.0.1').pathname;let text,type='text/javascript';
      if(path==='/api/preferences'){
        if(req.method==='POST'){let input='';for await(const chunk of req)input+=chunk;text=JSON.stringify(await store.set(JSON.parse(input)));completedWrites++;}
        else text=JSON.stringify(await store.get());type='application/json';
      }else if(path==='/api/metrics'){
        text=JSON.stringify({connection:'live',serverTime:new Date().toISOString(),preferences:await store.snapshot(),groups:[],speed:{conversationId:id,counts:{},cache:null,context:null}});type='application/json';
      }else if(path==='/app.js')text=panelAppSource();
      else if(path==='/i18n.js')text='export const createI18n='+extract(i18n);
      else if(path==='/theme.js')text='export const createTheme='+extract(theme);
      else if(path==='/theme.css'){text=themeCss;type='text/css';}
      else if(path==='/inline-widget.js')text=`window.__agPulseI18nFactory=(${extract(i18n)});window.__agPulseThemeFactory=(${extract(theme)});(${extract(widget)})();`;
      else if(path==='/preload.js')text='';
      else if(path.startsWith('/toolbar-preview')){text=await read('sidecars/panel/toolbar-preview.html');type='text/html';}
      else if(['/','/app.js','/styles.css','/format.mjs'].includes(path)){text=await read('sidecars/panel/'+(path==='/'?'index.html':path.slice(1)));type=path==='/'?'text/html':path.endsWith('.css')?'text/css':'text/javascript';}
      else {res.writeHead(404);res.end();return;}
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});res.end(text);
    }catch(error){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.message}));}
  });
  server.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  return {url:'http://127.0.0.1:'+server.address().port,store,get completedWrites(){return completedWrites;},close:()=>new Promise(resolve=>server.close(resolve))};
}
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch(process.platform==='win32'&&!process.env.CI?{channel:'msedge',headless:true}:{headless:true});
const errors=[];let server;
const picker=host=>host.locator('#context-card [data-language-picker]');
const option=(host,code)=>host.locator(`[data-language-menu]:popover-open [data-language="${code}"]`);
async function expectInlineLanguage(host,code,name){
  assert.equal(await picker(host).locator('[data-language-label]').textContent(),name);
  await picker(host).click();
  assert.equal(await option(host,code).getAttribute('aria-checked'),'true');
  await option(host,code).press('Escape');
}
try {
  server=await serve();const firstOrigin=server.url;
  let context=await browser.newContext();let page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto(server.url+'/toolbar-preview');let host=page.locator('#ag-pulse-status-bar');
  await host.locator('[data-card=context]').click();await picker(host).click();
  await option(host,'zh-CN').click();
  await page.waitForFunction(async()=>{const p=await(await fetch('/api/preferences')).json();return p.language==='zh-CN';});
  assert.equal((await server.store.get()).language,'zh-CN');
  await context.close();await server.close();server=await serve();assert.notEqual(server.url,firstOrigin);
  context=await browser.newContext();page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto(server.url+'/toolbar-preview');host=page.locator('#ag-pulse-status-bar');
  await page.waitForFunction(()=>document.getElementById('ag-pulse-status-bar')?.lang==='zh-CN');
  await host.locator('[data-card=context]').click();await expectInlineLanguage(host,'zh-CN','简体中文');
  const panel=await context.newPage();panel.on('pageerror',error=>errors.push(error.message));await panel.goto(server.url+'/');
  await panel.waitForFunction(()=>document.documentElement.lang==='zh-CN');
  await panel.locator('[data-language-picker]').click();await option(panel,'en').click();
  await page.waitForFunction(()=>document.getElementById('ag-pulse-status-bar')?.lang==='en');
  assert.equal((await server.store.get()).language,'en');
  await context.close();await server.close();server=await serve();context=await browser.newContext();page=await context.newPage();
  await page.goto(server.url+'/toolbar-preview');host=page.locator('#ag-pulse-status-bar');await host.locator('[data-card=context]').click();
  await expectInlineLanguage(host,'en','English');
  // Submit all three selections in one browser task to exercise serialized writes.
  await picker(host).evaluate(button=>{
    const root=button.getRootNode();
    for(const code of ['zh-CN','en','zh-CN']){
      button.click();
      root.querySelector(`[data-language-menu]:popover-open [data-language="${code}"]`).click();
    }
  });
  // The first click also saves zh-CN. Seeing that transient disk value does not
  // mean the remaining two serialized writes finished; closing the browser at
  // that point can abort the final write and produce a false restart failure.
  const deadline=Date.now()+30000;
  while(server.completedWrites<3){
    if(Date.now()>deadline)throw new Error('The three rapid language writes did not finish');
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.equal((await server.store.get()).language,'zh-CN');
  await host.locator('[data-card=context]').click();await expectInlineLanguage(host,'zh-CN','简体中文');
  await context.close();await server.close();server=await serve();context=await browser.newContext();page=await context.newPage();await page.goto(server.url+'/');
  await page.waitForFunction(()=>document.documentElement.lang==='zh-CN');
  assert.equal(await page.locator('[data-language-picker] [data-language-label]').textContent(),'简体中文');assert.deepEqual(errors,[]);
  await page.locator('[data-language-picker]').click();await option(page,'fr').click();
  await page.waitForFunction(async()=>document.documentElement.lang==='fr'&&(await(await fetch('/api/preferences')).json()).language==='fr');
  assert.equal(await page.locator('[data-language-picker] [data-language-label]').textContent(),'Français');
  await page.locator('[data-language-picker]').click();await option(page,'zh-TW').click();
  await page.waitForFunction(async()=>document.documentElement.lang==='zh-TW'&&(await(await fetch('/api/preferences')).json()).language==='zh-TW');
  await context.close();await server.close();server=await serve();context=await browser.newContext();page=await context.newPage();
  await page.goto(server.url+'/toolbar-preview');host=page.locator('#ag-pulse-status-bar');
  await page.waitForFunction(()=>document.getElementById('ag-pulse-status-bar')?.lang==='zh-TW');
  await host.locator('[data-card=context]').click();
  await expectInlineLanguage(host,'zh-TW','繁體中文');
  assert.equal((await server.store.get()).language,'zh-TW');
  console.log(JSON.stringify({changedOrigins:true,freshBrowserStorage:true,recreatedBackend:true,chineseRestored:true,englishRestored:true,panelToInlineSync:true,rapidToggle:true,pageErrors:errors},null,2));
}finally{await browser.close();await server?.close();await rm(directory,{recursive:true,force:true});}
