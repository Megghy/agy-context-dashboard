import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {discoverIdeDebugPorts} from './discovery.mjs';
import {discoverIdeWebviews} from './webview-targets.mjs';
export function validIdeTarget(target,port){
  try{
    const page=new URL(target.url),ws=new URL(target.webSocketDebuggerUrl);
    return target.type==='page'&&page.protocol==='vscode-file:'&&page.hostname==='vscode-app'
      && /\/out\/vs\/code\/electron-browser\/workbench\/workbench\.html$/.test(page.pathname)
      && ws.protocol==='ws:'&&['127.0.0.1','localhost','[::1]'].includes(ws.hostname)&&Number(ws.port)===port;
  }catch{return false;}
}
const fallbackPorts=new Map();
const webviewCache=new Map();
const WEBVIEW_CACHE_MAX=8,WEBVIEW_CACHE_TTL_MS=30_000;
function webviewSignature(workbenches,targets){
  const iframes=targets.filter(t=>t?.type==='iframe');
  return [
    ...workbenches.map(t=>`w:${t.id||''}:${t.url||''}:${t.webSocketDebuggerUrl||''}`),
    ...iframes.map(t=>`i:${t.id||''}:${t.url||''}:${t.webSocketDebuggerUrl||''}`),
  ].join('\n');
}
function rememberWebviews(port,entry){
  if(webviewCache.has(port))webviewCache.delete(port);
  else if(webviewCache.size>=WEBVIEW_CACHE_MAX)webviewCache.delete(webviewCache.keys().next().value);
  webviewCache.set(port,entry);
}
async function probePort(port,{fetchFn=fetch,discoverWebviews=discoverIdeWebviews,forceWebviewProbe=false,now=Date.now}={}){
  const res=await fetchFn(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(2000)});
  const body=await res.text();if(!res.ok||body.length>1048576)throw Error('IDE renderer discovery failed');
  const targets=JSON.parse(body);if(!Array.isArray(targets)||targets.length>128)throw Error('Invalid IDE renderer targets');
  const workbenches=targets.filter(t=>validIdeTarget(t,port));
  const signature=webviewSignature(workbenches,targets);
  const currentNow=now();
  const cached=webviewCache.get(port);
  let webviews;
  if(!forceWebviewProbe&&cached&&cached.discoverWebviews===discoverWebviews&&cached.signature===signature&&currentNow-cached.at<WEBVIEW_CACHE_TTL_MS){
    rememberWebviews(port,cached);
    webviews=cached.webviews;
  }else{
    webviews=await discoverWebviews({targets,workbenches,port});
    const hasIframes=targets.some(t=>t?.type==='iframe');
    if(webviews.length>0||!hasIframes){
      rememberWebviews(port,{signature,webviews,at:currentNow,discoverWebviews});
    }else{
      webviewCache.delete(port);
    }
  }
  return {port,workbenches,targets:[...workbenches,...webviews]};
}
export function invalidateIdeWebviews(port){
  if(port===undefined||port===null)webviewCache.clear();
  else webviewCache.delete(port);
}
export async function ideTargets(profile,{read=readFile,fetchFn=fetch,discoverPorts=discoverIdeDebugPorts,discoverWebviews=discoverIdeWebviews,forceWebviewProbe=false,now=Date.now}={}){
  const text=await read(join(profile,'DevToolsActivePort'),'utf8');
  const port=Number(text.split(/\r?\n/)[0]);
  if(text.length>1024||!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid IDE renderer port');
  try{
    const result=await probePort(port,{fetchFn,discoverWebviews,forceWebviewProbe,now});
    fallbackPorts.delete(profile);
    return {port:result.port,targets:result.targets};
  }catch(primaryError){
    // Launching a second IDE window with --remote-debugging-port=0 lets the
    // short-lived launcher process overwrite DevToolsActivePort with an
    // ephemeral port before handing off to the existing Electron root and
    // exiting. Recover the live CDP port owned by the running IDE root.
    const cached=fallbackPorts.get(profile);
    if(cached&&cached.stalePort===port){
      try{
        const recovered=await probePort(cached.livePort,{fetchFn,discoverWebviews,forceWebviewProbe,now});
        if(recovered.workbenches.length)return {port:recovered.port,targets:recovered.targets};
      }catch{}
      fallbackPorts.delete(profile);
    }
    const candidates=await discoverPorts().catch(()=>[]);
    for(const candidate of candidates){
      if(candidate===port)continue;
      try{
        const recovered=await probePort(candidate,{fetchFn,discoverWebviews,forceWebviewProbe,now});
        if(recovered.workbenches.length){
          fallbackPorts.set(profile,{stalePort:port,livePort:candidate});
          return {port:recovered.port,targets:recovered.targets};
        }
      }catch{}
    }
    throw primaryError;
  }
}
ideTargets.invalidate=invalidateIdeWebviews;
