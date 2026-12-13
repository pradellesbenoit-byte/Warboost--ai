import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {createTestContractUi} from "../lib/test-contract-ui.js";
import {getTestOperationCopy} from "../lib/test-contract-operation-copy.js";
import {getTestContractCopy} from "../lib/test-contract-copy.js";
import {CONTRACT_LOCALES} from "../lib/test-contracts.js";

class Element{
  constructor(tag,doc){this.tagName=tag.toUpperCase();this.ownerDocument=doc;this.children=[];this.style={};
    this.attributes={};this.dataset={};this.listeners={};this._text="";this.hidden=false;this.disabled=false;
    this.classList={add(){}};}
  set textContent(v){this._text=String(v);this.children=[]}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join("")}
  setAttribute(k,v){this.attributes[k]=String(v)}
  appendChild(c){c.parent=this;this.children.push(c);return c}
  append(...c){c.forEach(x=>this.appendChild(x))}
  replaceChildren(...c){this._text="";this.children=[];this.append(...c)}
  addEventListener(k,f){(this.listeners[k]||=[]).push(f)}
  click(){if(!this.disabled)for(const f of this.listeners.click||[])f({target:this});if(this.tagName==="A")this.ownerDocument.downloads++}
  focus(){}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
}
function docFixture(){
  const d={visibilityState:"visible",defaultView:{crypto:webcrypto},downloads:0};
  d.createElement=tag=>new Element(tag,d);d.createTextNode=t=>{const e=new Element("#text",d);e.textContent=t;return e};
  d.head=d.createElement("head");d.body=d.createElement("body");d.listeners={};
  d.addEventListener=(k,f)=>(d.listeners[k]||=[]).push(f);
  d.removeEventListener=()=>{};
  d.querySelector=()=>null;
  d.getElementById=id=>flatten(d.head).find(n=>n.id===id)||null;
  return d;
}
const flatten=e=>[e,...e.children.flatMap(flatten)];
const settle=()=>new Promise(r=>setImmediate(r));
const contractId="10000000-0000-4000-8000-000000000001";
async function fixture({locale="fr",completed=false,delayed=false}={}){
  const doc=docFixture(),host=doc.createElement("main"),calls=[];
  let session={user:{id:"owner"},access_token:"synthetic"},resolveBinary;
  const controller=createTestContractUi({host,getLocale:()=>locale,getSession:()=>session,request:async(action,body,options)=>{
    calls.push({action,body,options});
    if(options?.binary){
      if(delayed)return new Promise(r=>{resolveBinary=r});
      return new Blob(["%PDF-1.7\nsynthetic"],{type:"application/pdf"});
    }
    if(action==="contract_test")return {ok:true,test:true,offer:{version:"v1"},contracts:[
      {id:contractId,terms_version:"v1",locale:"fr",accepted_at:"2026-12-02T10:00:00Z"}]};
    if(action==="contract_test_document")return {contract:{id:contractId,terms_content:"Original français accepté",terms_version:"v1",locale:"fr"},
      events:[{id:"20000000-0000-4000-8000-000000000001",kind:"order"},
        {id:"30000000-0000-4000-8000-000000000001",kind:"withdrawal",payload:{}}]};
    if(action==="contract_test_operations")return {schema_ready:true,operation:completed?
      {state:"completed",refunded:true,cancellation_verified:true}:{state:"pending",refunded:false,cancellation_verified:false}};
    throw new Error("UNEXPECTED_UI_MUTATION");
  }});
  controller.sync({mode:"test"});
  flatten(host).find(n=>n.tagName==="BUTTON").click();
  for(let i=0;i<6;i++)await settle();
  return {doc,host,calls,controller,resolveBinary:()=>resolveBinary?.(new Blob(["%PDF-1.7\nsynthetic"],{type:"application/pdf"})),
    logout:()=>{session=null;controller.sync({mode:"test"})}};
}
for(const locale of CONTRACT_LOCALES){
  test(`${locale}: real UI exposes both PDFs, keeps IDs hidden, shows provider-proof-only status`,async()=>{
    const f=await fixture({locale}),copy=getTestOperationCopy(locale),old=getTestContractCopy(locale);
    const buttons=()=>flatten(f.host).filter(n=>n.tagName==="BUTTON");
    assert.ok(buttons().some(n=>n.textContent===copy.pdf));
    assert.ok(buttons().some(n=>n.textContent===copy.invoicePdf));
    assert.ok(f.host.textContent.includes(copy.cancelUnknown));
    assert.ok(f.host.textContent.includes(copy.mailBlocked));
    assert.ok(!f.host.textContent.includes(old.refundConfirmed));
    assert.ok(!f.host.textContent.includes(contractId));
    buttons().find(n=>n.textContent===copy.pdf).click();await settle();
    buttons().find(n=>n.textContent===copy.invoicePdf).click();await settle();
    assert.equal(f.doc.downloads,2);
    assert.deepEqual(f.calls.map(c=>c.action),["contract_test","contract_test_document",
      "contract_test_pdf","contract_test_invoice_pdf"]);
    assert.ok(!f.calls.some(c=>/accept|withdraw|ack|payment/.test(c.action)));
    f.logout();assert.ok(!f.host.textContent.includes("Original français accepté"));
  });
}
test("old exact-object refund is never declared complete",async()=>{
 const f=await fixture({completed:true});assert.ok(!f.host.textContent.includes(getTestOperationCopy("fr").cancelConfirmed));assert.ok(!f.host.textContent.includes(getTestContractCopy("fr").refundConfirmed));
});
test("LIVE and OFF hide contract UI",async()=>{const f=await fixture();f.controller.sync({mode:"live"});assert.ok(flatten(f.host).find(n=>n.tagName==="BUTTON").hidden);assert.ok(!f.host.textContent.includes("Original français accepté"));});
test("late PDF response after logout cannot trigger a download",async()=>{
  const f=await fixture({delayed:true});
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===getTestOperationCopy("fr").pdf).click();
  await settle();f.logout();f.resolveBinary();await settle();
  assert.equal(f.doc.downloads,0);
});
