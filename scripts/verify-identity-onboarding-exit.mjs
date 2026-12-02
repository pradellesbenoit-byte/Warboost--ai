import assert from "node:assert/strict";
import fs from "node:fs";
import {createIdentityOnboardingController} from "../lib/identity-onboarding-controller.js";
import {LANGUAGES,translator} from "../i18n.js";

class Node {
  constructor(){this.listeners={};this.value="";this.textContent="";this.disabled=false;this.hidden=false;this.readOnly=false;this.dataset={};this.open=false;this.removed=false;this.attributes={};}
  addEventListener(type,fn){(this.listeners[type]||=[]).push(fn)}
  fire(type,event={}){for(const fn of this.listeners[type]||[])fn({preventDefault(){},...event})}
  setAttribute(key,value){this.attributes[key]=value}
  querySelectorAll(){return []}
  after(node){this.afterNode=node}
  showModal(){this.open=true}
  close(){if(!this.open)return;this.open=false;this.fire("close")}
  remove(){this.removed=true}
}
class Dialog extends Node {
  constructor(){super();this.nodes=new Map([
    ["#identityOnboardingForm",new Node()],
    ["#identityOnboardingName",new Node()],
    ["#identityOnboardingServer",new Node()],
    ["#identityOnboardingAlliance",new Node()],
    ["#identityOnboardingContinue",new Node()],
    ["#identityOnboardingHome",new Node()],
    ["#identityOnboardingStatus",new Node()]
  ])}
  querySelector(selector){return this.nodes.get(selector)||null}
}
function fixture({storageFactory=null}={}){
  const storage=new Map();
  const values={
    getItem:key=>storage.has(key)?storage.get(key):null,
    setItem:(key,value)=>storage.set(key,String(value)),
    removeItem:key=>storage.delete(key)
  };
  const backingStorage=storageFactory?storageFactory():values;
  let context={userId:"account-a",ownerId:"account-a",betaAllowed:true,consentAccepted:true,identity:{},locale:"fr",hydrating:false};
  const dialogs=[],requests=[],exits=[];
  const document={
    body:{append(node){dialogs.push(node)}},
    createElement(tag){return tag==="dialog"?new Dialog():new Node()}
  };
  const controller=createIdentityOnboardingController({
    document,getContext:()=>context,translate:translator,
    getStorage:()=>backingStorage,
    request:async(method,payload)=>{requests.push({method,payload});return method==="GET"?{identity:{},authority:{},updated_at:"revision-a"}:{identity:payload.identity,updated_at:"revision-b"}},
    onProfile:(result,{saved,ownerId})=>{if(saved)context={...context,identity:result.identity}},
    onExit:detail=>exits.push(detail)
  });
  return {controller,context:()=>context,setContext:value=>context=value,dialogs,requests,exits,storage:values};
}
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));

{
  const f=fixture();
  assert.equal(f.controller.sync(),true);
  await flush();
  let dialog=f.dialogs[0];
  assert.equal(dialog.open,true);
  dialog.querySelector("#identityOnboardingName").value="Draft Name";
  dialog.querySelector("#identityOnboardingServer").value="123";
  dialog.querySelector("#identityOnboardingAlliance").value="QAA";
  dialog.querySelector("#identityOnboardingForm").fire("input");
  assert.equal(f.requests.filter(x=>x.method==="POST").length,0,"draft input must never be sent to the server");
  dialog.querySelector("#identityOnboardingHome").fire("click");
  assert.equal(dialog.open,false,"explicit home action closes the blocking dialog");
  assert.equal(f.exits.length,1);
  assert.equal(f.controller.isRequired(),true,"closing does not satisfy identity requirements");
  assert.equal(f.controller.sync(),true);
  assert.equal(dialog.open,false,"ordinary repaint does not reopen a dismissed dialog");
  const reopened=fixture({storageFactory:()=>f.storage});
  assert.equal(reopened.controller.sync(),true);
  assert.equal(reopened.dialogs.length,0,"the public home remains available after a page restart");
  reopened.controller.sync({force:true});
  await flush();
  assert.equal(reopened.dialogs[0].querySelector("#identityOnboardingName").value,"Draft Name","the account-scoped draft survives a page restart");
  assert.equal(f.controller.sync({force:true}),true,"a protected action may prompt again");
  assert.equal(dialog.open,true);
  assert.equal(dialog.querySelector("#identityOnboardingName").value,"Draft Name","draft remains available");
  assert.equal(f.requests.filter(x=>x.method==="POST").length,0);
}

{
  const f=fixture();
  f.controller.sync();
  await flush();
  const dialog=f.dialogs[0];
  dialog.querySelector("#identityOnboardingName").value="Saved draft";
  dialog.querySelector("#identityOnboardingForm").fire("input");
  dialog.querySelector("#identityOnboardingHome").fire("click");
  f.setContext({...f.context(),userId:"",ownerId:""});
  assert.equal(f.controller.sync(),false,"expired or signed-out sessions cannot retain the identity dialog");
  assert.equal(dialog.removed,true);
  assert.equal(f.requests.filter(x=>x.method==="POST").length,0);
  f.setContext({...f.context(),userId:"account-a",ownerId:"account-a"});
  assert.equal(f.controller.sync(),true,"re-authentication still keeps required access gated");
  assert.equal(f.dialogs.length,1,"re-authentication returns to public home without looping the dialog");
  f.controller.sync({force:true});
  await flush();
  assert.equal(f.dialogs[1].querySelector("#identityOnboardingName").value,"Saved draft");
  assert.equal(f.requests.filter(x=>x.method==="POST").length,0);
}

{
  const f=fixture();
  f.controller.sync();
  await flush();
  const dialog=f.dialogs[0];
  dialog.querySelector("#identityOnboardingName").value="Do not lose";
  dialog.querySelector("#identityOnboardingForm").fire("input");
  f.setContext({...f.context(),userId:"account-b",ownerId:"account-b"});
  f.controller.sync();
  await flush();
  assert.equal(f.dialogs.length,2,"account switch gets a separate onboarding view");
  assert.equal(f.dialogs[1].querySelector("#identityOnboardingName").value,"","another account never receives the previous draft");
  assert.equal(f.dialogs[1].open,true);
}

{
  const f=fixture({storageFactory:()=>({getItem(){return null},setItem(){throw new Error("storage disabled")},removeItem(){}})});
  f.controller.sync();
  await flush();
  const dialog=f.dialogs[0];
  dialog.querySelector("#identityOnboardingName").value="Still here";
  dialog.querySelector("#identityOnboardingForm").fire("input");
  dialog.querySelector("#identityOnboardingHome").fire("click");
  assert.equal(dialog.open,true,"do not close when draft persistence fails");
  assert.equal(dialog.querySelector("#identityOnboardingStatus").textContent,translator("fr")("identity_onboarding_draft_storage_error"));
  assert.equal(f.exits.length,0);
}

{
  const f=fixture();
  f.controller.sync();
  await flush();
  const dialog=f.dialogs[0];
  dialog.querySelector("#identityOnboardingName").value="Pilot";
  dialog.querySelector("#identityOnboardingServer").value="123";
  dialog.querySelector("#identityOnboardingAlliance").value="QAA";
  dialog.querySelector("#identityOnboardingForm").fire("input");
  dialog.querySelector("#identityOnboardingForm").fire("submit");
  await flush();
  assert.equal(f.controller.isRequired(),false,"saving valid identity is the only completion path");
  assert.equal(dialog.removed,true);
}

for(const [locale] of LANGUAGES.filter(([code])=>code!=="auto")){
  for(const key of ["identity_onboarding_home","identity_onboarding_draft_storage_error"])
    assert.notEqual(translator(locale)(key),key,`${locale} has localized ${key}`);
}
assert.equal(translator("unknown")("identity_onboarding_home"),"Back to the home page");

const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
assert.match(app,/identityOnboardingController\?\.isRequired\(\)\}/,"incomplete identity hides private render");
assert.match(app,/sync\(\{force:true\}\)/,"a protected action can reopen identity onboarding");
assert.match(app,/onExit:\(\)=>\{closeDrawers\(\);returnViewController\?\.clear\(\);/,"exit closes drawers and clears remembered navigation");
assert.match(app,/getStorage:\(\)=>\{try\{return window\.localStorage\}/,"draft storage is account-scoped and local to this device");
console.log("PASS: home exit, no cloud draft write, per-account draft restore, no private access bypass, storage failure protection, successful completion and 23 locales.");
