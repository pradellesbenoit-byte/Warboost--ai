import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {
  createLoadingScreenController,
  LOADING_ARTWORK_PATH,
  LOADING_MIN_VISIBLE_MS,
  revealExactLoadingArtwork
} from "../lib/loading-screen.js";
import {
  createReturnViewController,
  normalizeReturnView,
  RETURN_VIEW_STORAGE_KEY
} from "../lib/return-view.js";
import {LANGUAGES,translator} from "../i18n.js";

class FakeClassList{
  values=new Set();
  contains(name){return this.values.has(name)}
  add(name){this.values.add(name)}
  remove(name){this.values.delete(name)}
  toggle(name,force){
    const next=force===undefined?!this.values.has(name):Boolean(force);
    if(next)this.values.add(name);else this.values.delete(name);
    return next;
  }
}
class FakeElement{
  constructor(id="",classes=[]){
    this.id=id;this.classList=new FakeClassList();classes.forEach(name=>this.classList.add(name));
    this.attributes=new Map();this.dataset={};this.textContent="";this.hidden=false;this.src="";
    this.scrollTop=0;
  }
  setAttribute(name,value){this.attributes.set(name,String(value))}
  getAttribute(name){return this.attributes.has(name)?this.attributes.get(name):null}
  hasAttribute(name){return this.attributes.has(name)}
  removeAttribute(name){this.attributes.delete(name);if(name==="src")this.src=""}
  async decode(){}
}
class FakeDocument{
  constructor(){
    this.body=new FakeElement("body");
    this.elements=new Map([
      ["loadingScreen",new FakeElement("loadingScreen")],
      ["loadingArtwork",new FakeElement("loadingArtwork")],
      ["loadingTitle",new FakeElement("loadingTitle")],
      ["loadingContext",new FakeElement("loadingContext")],
      ["loadingStage",new FakeElement("loadingStage")],
      ["loadingRetry",new FakeElement("loadingRetry",["hidden"])],
      ["appContent",new FakeElement("appContent")],
      ["backdrop",new FakeElement("backdrop")],
      ["allianceDrawer",new FakeElement("allianceDrawer",["drawer","open"])]
    ]);
    this.elements.get("allianceDrawer").setAttribute("aria-hidden","false");
    this.elements.get("allianceDrawer").scrollTop=321;
  }
  getElementById(id){return this.elements.get(id)||null}
  querySelectorAll(selector){
    const nodes=[...this.elements.values()].filter(node=>node.classList.contains("drawer"));
    return selector===".drawer.open"?nodes.filter(node=>node.classList.contains("open")):nodes;
  }
}
function makeStorage(){
  const values=new Map();
  return {
    getItem:key=>values.has(key)?values.get(key):null,
    setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key),
    has:key=>values.has(key)
  };
}

// Opening and resume each stay visible for at least three seconds, while
// preserving modal state and the user's scroll position.
{
  let now=100;
  const doc=new FakeDocument(),timeoutDelays=[],timeoutCallbacks=[],scrollCalls=[];
  const windowRef={scrollX:55,scrollY:89,scrollTo:(x,y)=>scrollCalls.push([x,y])};
  const controller=createLoadingScreenController({
    documentRef:doc,windowRef,translate:key=>key,now:()=>now,
    setTimeoutFn:(fn,delay)=>{timeoutDelays.push(delay);timeoutCallbacks.push(fn);return timeoutCallbacks.length}
  });
  assert.equal(LOADING_MIN_VISIBLE_MS,3000);
  assert.equal(controller.isVisible(),true);
  assert.equal(doc.getElementById("appContent").hasAttribute("inert"),true);
  assert.equal(doc.getElementById("allianceDrawer").getAttribute("aria-hidden"),"true");
  controller.show("open","profile");
  const openingHide=controller.hide();
  assert.deepEqual(timeoutDelays,[3000]);
  assert.equal(controller.isVisible(),true);
  now=3099;
  assert.equal(controller.isVisible(),true);
  now=3100;timeoutCallbacks[0]();
  await openingHide;
  assert.equal(controller.isVisible(),false);
  assert.equal(doc.body.classList.contains("loading-active"),false);
  assert.equal(doc.getElementById("appContent").hasAttribute("inert"),false);
  assert.equal(doc.getElementById("allianceDrawer").getAttribute("aria-hidden"),"false");
  assert.deepEqual(scrollCalls,[[55,89]]);

  now=900_000;
  controller.show("resume","cloud");
  assert.equal(doc.getElementById("loadingTitle").textContent,"loading_resume_title");
  assert.equal(doc.getElementById("loadingStage").textContent,"loading_stage_cloud");
  controller.setStage("expired");controller.setRetryVisible(true);
  assert.equal(doc.getElementById("loadingRetry").textContent,"loading_sign_in");
  now=901_000;
  const resumeHide=controller.hide();
  assert.deepEqual(timeoutDelays,[3000,2000]);
  assert.equal(controller.isVisible(),true);
  now=903_000;timeoutCallbacks[1]();
  await resumeHide;
  assert.equal(controller.isVisible(),false);
  assert.equal(doc.body.classList.contains("loading-active"),false);
  assert.equal(doc.getElementById("appContent").hasAttribute("inert"),false);
  assert.equal(doc.getElementById("allianceDrawer").getAttribute("aria-hidden"),"false");
  assert.deepEqual(scrollCalls,[[55,89],[55,89]]);
}

// If real startup work already took longer than the minimum, do not add delay.
{
  let now=0,scheduled=0;
  const controller=createLoadingScreenController({
    documentRef:new FakeDocument(),translate:key=>key,now:()=>now,
    setTimeoutFn:()=>{scheduled++;return scheduled}
  });
  controller.show("open","profile");
  now=4500;
  await controller.hide();
  assert.equal(scheduled,0);
  assert.equal(controller.isVisible(),false);
}

// A newer show request wins over an older pending hide request.
{
  let now=0,finishWait;
  const doc=new FakeDocument();
  const controller=createLoadingScreenController({
    documentRef:doc,translate:key=>key,now:()=>now,minVisibleMs:100,
    setTimeoutFn:fn=>{finishWait=fn;return 1}
  });
  const oldHide=controller.hide();
  controller.show("update","version");
  now=100;finishWait();
  assert.equal(await oldHide,false);
  assert.equal(controller.isVisible(),true);
  assert.equal(controller.getState().mode,"update");
  assert.equal(controller.getState().stage,"version");
}

// Only the explicitly approved image path is revealed; HTML/error responses
// leave the artwork slot empty rather than substituting an unrelated image.
{
  const image=new FakeElement("loadingArtwork"),requests=[];
  const missing=await revealExactLoadingArtwork({
    imageElement:image,path:LOADING_ARTWORK_PATH,
    fetchImpl:async(path,options)=>{
      requests.push({path,options});
      return {ok:false,headers:{get:()=>"text/html"}};
    }
  });
  assert.equal(missing,false);
  assert.equal(requests[0].path,LOADING_ARTWORK_PATH);
  assert.equal(requests[0].options.method,"HEAD");
  assert.equal(image.hidden,true);
  assert.equal(image.src,"");

  const available=await revealExactLoadingArtwork({
    imageElement:image,path:LOADING_ARTWORK_PATH,
    fetchImpl:async()=>({ok:true,headers:{get:()=>"image/webp"}})
  });
  assert.equal(available,true);
  assert.equal(image.hidden,false);
  assert.equal(image.src,LOADING_ARTWORK_PATH);
}

// A service-worker reload can restore the current drawer and both page/drawer
// scroll positions, while private drawers remain gated by current access.
{
  const doc=new FakeDocument(),storage=makeStorage(),scrolled=[],opened=[];
  const windowRef={scrollX:7,scrollY:88,scrollTo:(x,y)=>scrolled.push([x,y])};
  const controller=createReturnViewController({
    documentRef:doc,windowRef,storage,openDrawer:name=>opened.push(name),
    canRestorePrivateData:()=>true,requestFrame:fn=>fn()
  });
  const saved=controller.remember("alliance");
  assert.deepEqual(saved,{drawer:"alliance",pageX:7,pageY:88,drawerY:321});
  assert.deepEqual(controller.read(),saved);
  doc.getElementById("allianceDrawer").scrollTop=0;
  const restored=controller.restore();
  assert.equal(restored.ok,true);
  assert.deepEqual(opened,["alliance"]);
  assert.deepEqual(scrolled,[[7,88]]);
  assert.equal(doc.getElementById("allianceDrawer").scrollTop,321);
  assert.equal(storage.has(RETURN_VIEW_STORAGE_KEY),false);

  controller.remember("alliance");
  let blockedOpen=false;
  const locked=createReturnViewController({
    documentRef:doc,windowRef,storage,openDrawer:()=>{blockedOpen=true},
    canRestorePrivateData:()=>false,requestFrame:fn=>fn()
  });
  assert.equal(locked.restore().reason,"private-data-not-ready");
  assert.equal(blockedOpen,false);
  assert.deepEqual(normalizeReturnView({drawer:"not-a-drawer",pageX:-4,pageY:2_000_000,drawerY:"bad"}),{
    drawer:null,pageX:0,pageY:1_000_000,drawerY:0
  });
}

// All supported app languages receive translated startup, resume, failure, and
// recovery copy; the Auto selector is not counted as a language.
{
  const languages=LANGUAGES.filter(([code])=>code!=="auto");
  assert.equal(languages.length,23);
  const keys=[
    "loading_open_title","loading_resume_title","loading_update_title","loading_context",
    "loading_stage_profile","loading_stage_session","loading_stage_cloud","loading_stage_alliance",
    "loading_stage_scans","loading_stage_version","loading_stage_error","loading_stage_expired",
    "loading_continue","loading_sign_in"
  ];
  const english=translator("en-GB");
  for(const [code] of languages){
    const t=translator(code);
    for(const key of keys){
      const text=t(key);
      assert.ok(text&&text!==key,`${code} is missing ${key}`);
      if(code!=="en-GB"&&code!=="en-US")assert.notEqual(text,english(key),`${code} is using English fallback for ${key}`);
    }
  }
}

const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const index=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const css=fs.readFileSync(new URL("../loading-screen.css",import.meta.url),"utf8");
const sw=fs.readFileSync(new URL("../sw.js",import.meta.url),"utf8");
const server=fs.readFileSync(new URL("../server.mjs",import.meta.url),"utf8");
const artwork=fs.readFileSync(new URL("../assets/warboost-loading-scene.webp",import.meta.url));
assert.match(index,/id="loadingScreen"/);
assert.match(index,/id="loadingScreen"[^>]*tabindex="-1"/);
assert.match(index,/id="appContent"/);
assert.match(app,/loadingScreen\?\.show\(mode,"profile"\)/);
assert.match(app,/await initCloudAuth\(\)/);
assert.match(app,/restorePendingScans\(\)/);
assert.match(app,/STARTUP_SCAN_RESTORE_WAIT_MS=5000/);
assert.match(app,/Promise\.race\(\[\s*restorePendingScans\(\)/);
assert.match(app,/scanInputRevision!==inputRevision\|\|scanFileSelectionRevision!==fileRevision/);
assert.match(app,/serviceWorkerUpdatePromise/);
assert.doesNotMatch(app,/returnViewController\?\.restore\(\)/);
assert.match(app,/persistAcrossReload:false/);
assert.match(app,/freshLaunch\.start\(\)/);
assert.doesNotMatch(app,/returnViewController\?\.capture\(\)/);
assert.match(app,/dataset\.artwork=found\?"available":"missing"/);
assert.match(app,/onSuspend:\(\)=>\{ownerStatisticsMenu\?\.closePanel\(\);stopForegroundRefreshes\(\);loadingScreen\?\.show\("resume","cloud"\)\}/);
assert.doesNotMatch(app,/onSuspend:[^\n]*closeDrawers/);
assert.match(app,/finishOperation\(\)/);
assert.match(index,/loading-screen\.css\?v=warboost-startup-screen-r2/);
assert.match(index,/app\.js\?v=player-hq-confirmation-r1/);
assert.match(app,/lib\/loading-screen\.js\?v=warboost-startup-screen-r2/);
assert.match(sw,/const CACHE="warboost-v\d[^"]*";/,"active cache is versioned for the current shell while loading assets remain present");
assert.match(sw,/lib\/loading-screen\.js\?v=warboost-startup-screen-r2/);
assert.match(sw,/loading-screen\.css\?v=warboost-startup-screen-r2/);
assert.match(sw,/SHELL\.push\("\/assets\/warboost-loading-scene\.webp"\)/);
assert.match(sw,/e\.request\.method==="HEAD"/);
assert.match(server,/["']\.webp["']:"image\/webp"/);
assert.match(css,/env\(safe-area-inset-/);
assert.match(css,/\.loadingScreen\.hidden\{[\s\S]*opacity:0;[\s\S]*visibility:hidden;[\s\S]*transition:opacity 180ms ease,visibility 0s linear 180ms/);
assert.match(css,/@media\(max-width:540px\)/);
assert.match(css,/@media\(max-aspect-ratio:9\/16\)/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
assert.match(css,/\.loadingScreen\.hidden\{transition:none\}/);
assert.match(css,/data-artwork="available"[\s\S]*object-fit:contain/);
assert.equal(LOADING_ARTWORK_PATH,"/assets/warboost-loading-scene.webp");
assert.equal(artwork.subarray(0,4).toString("ascii"),"RIFF");
assert.equal(artwork.subarray(8,12).toString("ascii"),"WEBP");

// Exercise the actual guest startup with deterministic timers and no network.
for(const failure of ["http","headers","body"]){
  const timers=new Map(),sessions=[];
  let calls=0,hidden=false;
  const ctx=vm.createContext({
    AbortController,cloud:null,cloudSession:null,cloudInit:{status:"starting"},
    isNativeWarBoost:false,configureMobileAuth(){},renderAuth(){},renderBeta(){},
    setTimeout(fn,ms){timers.set(ms,fn);return ms},clearTimeout(ms){timers.delete(ms)},
    loadingScreen:{hide(){hidden=true}},
    async fetch(url,{signal,cache}){
      calls++;
      assert.equal(url,"/api/cloud-config");assert.equal(cache,"no-store");
      const stall=()=>new Promise((_,reject)=>signal.addEventListener("abort",()=>reject(signal.reason)));
      if(calls===1){
        if(failure==="http")return {ok:false};
        if(failure==="headers")return stall();
        return {ok:true,json:stall};
      }
      return {ok:true,json:async()=>({configured:true,url:"https://fixture.invalid",key:"synthetic"})};
    },
    createWarBoostSupabaseAuthClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){}}}),
    applySession(session){sessions.push(session)}
  });
  vm.runInContext(app.slice(app.indexOf("let cloudInitPromise="),app.indexOf("async function refreshBeta(")),ctx);
  const start=app.indexOf("const guestTimer=");
  const boot=vm.runInContext(`(async()=>{${app.slice(start,app.indexOf('loadingScreen?.setStage("scans")',start))}})()`,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  if(failure!=="http"){
    timers.get(3000)();assert.equal(hidden,true);
    timers.get(8000)();
  }
  await boot;
  assert.equal(ctx.cloudInit.status,"config-unreachable");
  assert.equal(calls,1);assert.deepEqual(sessions,[]);
  await Promise.all([ctx.initCloudAuth(),ctx.initCloudAuth()]);
  assert.equal(ctx.cloudInit.status,"ready");assert.equal(calls,2);
  assert.deepEqual(sessions,[null]);
  ctx.cloudSession={user:{id:"fixture"}};ctx.cloudInit.status="config-unreachable";
  await ctx.initCloudAuth();assert.equal(calls,2);assert.equal(ctx.cloudSession.user.id,"fixture");
  console.log(`PASS guest ${failure}: single retry, no authenticated session replaced`);
}
console.log("WarBoost loading, safe resume, route restoration, artwork slot, and localization: PASS");