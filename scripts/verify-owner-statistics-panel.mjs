import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createOwnerStatisticsMenu } from '../lib/owner-statistics-menu.js';
import { ownerStatisticsPanelCopy } from '../lib/owner-statistics-panel-copy.js';
import { LANGUAGES } from '../i18n.js';
import { createIdleHomeController } from '../lib/idle-home.js';

class Element {
  constructor(tag='div', document) {
    this.tagName=tag;this.document=document;this.children=[];this.attributes={};this.events={};this.style={};
    this.isConnected=true;this.open=false;this.textContent='';this.disabled=false;
  }
  append(...nodes){for(const node of nodes){node.parent=this;node.isConnected=true;this.children.push(node);}}
  replaceChildren(...nodes){for(const child of this.children)child.remove();this.children=[];this.textContent='';this.append(...nodes);}
  remove(){this.isConnected=false;for(const child of this.children)child.remove();if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(key,fn){(this.events[key]??=[]).push(fn);}
  dispatch(key){for(const fn of this.events[key]||[])fn({preventDefault(){}});}
  click(){if(!this.disabled)this.dispatch('click');}
  focus(){this.document.activeElement=this;}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatch('close');}
}
function documentFixture(){
  const doc={createElement:tag=>new Element(tag,doc),addEventListener(){}};
  doc.body=new Element('body',doc);
  doc.getElementById=id=>walk(doc.body).find(x=>x.id===id);
  doc.querySelectorAll=selector=>selector==='dialog[open]'?walk(doc.body).filter(x=>x.tagName==='dialog'&&x.open):[];
  return doc;
}
function walk(el){return [el,...el.children.flatMap(walk)];}
function text(el){return walk(el).map(x=>x.textContent).join(' ');}
const response=(status,data)=>({status,ok:status>=200&&status<300,json:async()=>data});
const session=id=>({user:{id},access_token:`synthetic-${id}`,expires_at:Date.now()/1000+60});
export function syntheticStatistics(days=7){
  return {ok:true,period_days:days,generated_at:'2026-12-01T12:00:00Z',truncated:false,
    metrics:{registrations:7,updated_cloud_profiles:9,ai_counter_uses:11,reserved_free_scans:13},
    daily:Array.from({length:days},(_,i)=>({date:`2026-11-${String(i+1).padStart(2,'0')}`,
      registrations:1,updated_cloud_profiles:2,ai_counter_uses:3,reserved_free_scans:4})),
    definitions:{registrations:'<img src=x onerror=alert(1)>PRIVATE_INJECTED_FREE_TEXT'}};
}
function fixture(fetchStats=async days=>response(200,syntheticStatistics(days)),timeoutMs=50){
  const doc=documentFixture(),host=doc.createElement('div');doc.body.append(host);
  const state={session:session('owner'),locale:'fr',probe:200,now:Date.now()};
  const calls=[],profile={scans:['confirmed'],plan:'preserved',pro:true};
  const menu=createOwnerStatisticsMenu({host,documentRef:doc,getSession:()=>state.session,getLocale:()=>state.locale,
    now:()=>state.now,timeoutMs,fetchImpl:async(url,options)=>{
      calls.push({url,options});assert.equal(options.method,'GET');assert.equal(options.cache,'no-store');
      assert.equal(options.headers.Authorization,`Bearer ${state.session.access_token}`);
      if(url.includes('access_only'))return response(state.probe,{ok:state.probe===200,owner_verified:state.probe===200});
      return fetchStats(Number(new URL(url,'https://test.invalid').searchParams.get('days')),options);
    }});
  const buttons=()=>doc.getElementById('ownerStatisticsPanel')?walk(doc.getElementById('ownerStatisticsPanel')).filter(x=>x.tagName==='button'):[];
  const open=async()=>{await menu.update();host.children[0]?.click();await flush();};
  const finish=()=>menu.reset();
  return {doc,host,state,menu,calls,profile,buttons,open,finish};
}
async function flush(){for(let i=0;i<15;i++)await Promise.resolve();}
let passed=0;
async function test(name,run){await run();passed++;console.log(`PASS ${name}`);}

await test('real button handler opens inline, only one request on double tap; 7/30 and refresh',async()=>{
  let answer;
  const f=fixture(days=>new Promise(resolve=>{answer=()=>resolve(response(200,syntheticStatistics(days)));}));
  const before=JSON.stringify(f.profile);
  await f.menu.update();assert.equal(f.calls.length,1);
  const button=f.host.children[0];assert.equal(button.type,'button');assert.equal(button.href,undefined);
  button.click();button.click();
  assert.equal(f.calls.length,2);assert.equal(f.doc.getElementById('ownerStatisticsPanel').open,true);
  assert.match(text(f.doc.body),/Chargement/);
  answer();await flush();
  assert.match(text(f.doc.body),/comptabilisés/);
  assert.equal(walk(f.doc.body).filter(x=>x.tagName==='tbody')[0].children.length,7);
  assert.doesNotMatch(text(f.doc.body),/PRIVATE_INJECTED|<img/);
  assert.equal(walk(f.doc.body).filter(x=>x.tagName==='iframe').length,0);
  f.buttons()[2].click();answer();await flush();
  assert.match(f.calls.at(-1).url,/days=30$/);
  assert.equal(walk(f.doc.body).filter(x=>x.tagName==='tbody')[0].children.length,30);
  f.buttons()[3].click();answer();await flush();assert.equal(f.calls.length,4);
  f.buttons()[0].click();assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);
  assert.equal(JSON.stringify(f.profile),before);f.finish();
});
await test('anonymous, non-owner and expired: no panel or statistics request',async()=>{
  for(const mode of ['anonymous','non-owner','expired']){
    const f=fixture();
    if(mode==='anonymous')f.state.session=null;
    if(mode==='non-owner')f.state.probe=403;
    if(mode==='expired')f.state.session.expires_at=1;
    await f.open();assert.equal(f.host.children.length,0);assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);
    assert.equal(f.calls.some(x=>x.url.includes('&days=')),false);f.finish();
  }
});
await test('401/403 statistics response removes and empties both menu and panel',async()=>{
  for(const code of [401,403]){
    const f=fixture(async()=>response(code,{}));await f.open();
    assert.equal(f.host.children.length,0);assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);f.finish();
  }
});
await test('logout, account change, expiry and PWA background reset erase loaded and delayed results',async()=>{
  for(const mode of ['logout','change','expired','hidden']){
    let resolve;const f=fixture(()=>new Promise(r=>{resolve=r;}));await f.open();
    const old=f.doc.getElementById('ownerStatisticsPanel');
    if(mode==='logout')f.state.session=null;
    if(mode==='change'){f.state.session=session('other');f.state.probe=403;}
    if(mode==='expired')f.state.now+=120000;
    if(mode==='hidden')f.menu.reset();else await f.menu.update();
    resolve(response(200,syntheticStatistics()));await flush();
    assert.equal(old.children.length,0);assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);
    assert.equal(f.host.children.length,0);f.finish();
  }
  const f=fixture();await f.open();const old=f.doc.getElementById('ownerStatisticsPanel');
  f.menu.reset();assert.equal(old.children.length,0);assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);f.finish();
});
await test('out-of-order 7/30, close/reopen and language changes ignore stale results',async()=>{
  const pending=[];const f=fixture(days=>new Promise(resolve=>pending.push(()=>resolve(response(200,syntheticStatistics(days))))));
  await f.open();f.buttons()[2].click();pending[1]();await flush();pending[0]();await flush();
  assert.equal(walk(f.doc.body).find(x=>x.tagName==='tbody').children.length,30);
  f.buttons()[0].click();await f.open();
  f.state.locale='ja';await f.menu.update();pending[2]();await flush();
  assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);f.finish();
});
await test('all 23 locales: localized controls, metrics, limits, error and RTL, no server text',async()=>{
  const locales=LANGUAGES.map(x=>x[0]).filter(x=>x!=='auto');assert.equal(locales.length,23);
  for(const locale of locales){
    const f=fixture();f.state.locale=locale;await f.open();
    const copy=ownerStatisticsPanelCopy(locale),panel=f.doc.getElementById('ownerStatisticsPanel');
    assert.equal(panel.dir,locale==='ar'?'rtl':'ltr');
    for(const key of ['close','refresh','registrations','profiles','ai','scans','limits'])assert.ok(text(panel).includes(copy[key]),`${locale}:${key}`);
    assert.doesNotMatch(text(panel),/PRIVATE_INJECTED/);f.finish();
    const failure=fixture(async()=>response(503,{}));failure.state.locale=locale;await failure.open();
    assert.ok(text(failure.doc.body).includes(copy.error));failure.finish();
  }
});
await test('timeout, malformed JSON and invalid metrics expose no stale numbers and allow explicit retry',async()=>{
  for(const mode of ['timeout','json','values']){
    let attempt=0;const f=fixture(async(days,{signal})=>{
      if(attempt++)return response(200,syntheticStatistics(days));
      if(mode==='timeout')return new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout'))));
      if(mode==='json')return {status:200,ok:true,json:async()=>{throw Error('JSON');}};
      return response(200,{...syntheticStatistics(days),metrics:{registrations:'untrusted'}});
    },5);
    await f.open();if(mode==='timeout')await new Promise(resolve=>setTimeout(resolve,15));await flush();
    assert.equal(f.doc.getElementById('ownerStatisticsContent').children.length,0);
    assert.match(text(f.doc.body),/indisponibles/);
    f.buttons()[3].click();await flush();assert.ok(f.doc.getElementById('ownerStatisticsContent').children.length>0);f.finish();
  }
});
await test('Home/idle close hook purges native dialog; period controls create no form drafts',async()=>{
  const f=fixture();await f.open();
  assert.equal(walk(f.doc.body).some(x=>['input','textarea','select'].includes(x.tagName)),false);
  const old=f.doc.getElementById('ownerStatisticsPanel');
  const home=createIdleHomeController({documentRef:f.doc,windowRef:{scrollTo(){}},closeDrawers:()=>f.menu.closePanel()});
  home.home();assert.equal(old.children.length,0);assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);
  const app=fs.readFileSync('app.js','utf8');
  assert.match(app,/function closeDrawers[^]*?ownerStatisticsMenu\?\.closePanel\(\)/);
  await f.open();const beforeSuspend=f.doc.getElementById('ownerStatisticsPanel');
  const suspend=app.match(/onSuspend:\(\)=>\{([^\n]+)\}/);
  assert.ok(suspend);
  vm.runInNewContext(`(()=>{${suspend[1]}})()`,{
    ownerStatisticsMenu:f.menu,stopForegroundRefreshes(){},loadingScreen:{show(){}}
  });
  assert.equal(beforeSuspend.children.length,0,'even a deferred draft must not keep statistics above the idle screen');
  assert.equal(f.doc.getElementById('ownerStatisticsPanel'),undefined);
  f.finish();
});
await test('existing SW can return Home for an uncached failed navigation (synthetic browser event)',async()=>{
  let handle,responsePromise;
  const root={syntheticHome:true};
  const context={URL,Response,Request,fetch:async()=>{throw Error('synthetic offline');},
    caches:{open:async()=>({match:async key=>key==='/'?root:undefined})},
    ACCOUNT_SYNC_CACHE:'synthetic',
    self:{addEventListener:(_type,fn)=>{handle=fn;}}};
  vm.createContext(context);
  const source=fs.readFileSync('sw.js','utf8');vm.runInContext(source.slice(source.indexOf('self.addEventListener("fetch"')),context);
  handle({request:{url:'https://synthetic.invalid/admin-analytics.html',method:'GET',mode:'navigate'},respondWith:value=>{responsePromise=value;}});
  assert.equal(await responsePromise,root);
});
console.log(`PASS ${passed} inline statistics groups; 23 locales; synthetic data only; no writes.`);
