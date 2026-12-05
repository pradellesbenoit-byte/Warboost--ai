import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {createTestContractUi} from "../lib/test-contract-ui.js";
import {getTestOperationCopy} from "../lib/test-contract-operation-copy.js";
import {getTestContractCopy} from "../lib/test-contract-copy.js";
import {CONTRACT_LOCALES} from "../lib/test-contracts.js";
import {mailCopy} from "../lib/test-mail-copy.js";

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
async function fixture({locale="fr",completed=false,delayed=false,authorized=false,binaryFailure=false,
  linkUrl="https://invoice.stripe.com/i/acct_fixture/test_fixture",linkFailure=false,operationFailure=false,
  syncFailure=false,mailAvailable=false,mailState="accepted"}={}){
  const doc=docFixture(),host=doc.createElement("main"),calls=[];
  let entitlementRefreshes=0,mail=[],confirmSend=true;
  doc.defaultView.confirm=()=>confirmSend;
  let session={user:{id:"owner"},access_token:"synthetic"},resolveBinary;
  const controller=createTestContractUi({host,getLocale:()=>locale,getSession:()=>session,
    onSettlementReconciled:()=>{entitlementRefreshes++},request:async(action,body,options)=>{
    calls.push({action,body,options});
    if(options?.binary){
      if(binaryFailure)throw new Error("TEST_PDF_DOWNLOAD_FAILED");
      if(delayed)return new Promise(r=>{resolveBinary=r});
      return new Blob(["%PDF-1.7\nsynthetic"],{type:"application/pdf"});
    }
    if(action==="contract_test_initialize")return {ok:true,test:true,offer:{version:"v1"},contracts:[
      {id:contractId,terms_version:"v1",accepted_at:"2026-12-02T10:00:00Z"}]};
    if(action==="contract_test_document")return {contract:{id:contractId,terms_content:"Original français accepté",terms_version:"v1"},
      events:[{id:"20000000-0000-4000-8000-000000000001",kind:"order"},
        {id:"30000000-0000-4000-8000-000000000001",kind:"withdrawal",payload:{}}]};
    if(action==="contract_test_invoice_link"){
      if(linkFailure)throw new Error("NETWORK_ERROR");
      return {url:linkUrl};
    }
    if(action==="contract_test_execute_withdrawal"){
      if(operationFailure)throw new Error("TIMEOUT");
      return {state:"pending",refunded:false,cancellation_verified:true};
    }
    if(action==="contract_test_prepare_mail"){
      assert.equal(body.confirmed,true);assert.equal(body.send,true);
      mail=[{kind:body.kind,state:mailState,accepted_at:mailState==="accepted"?"2026-12-03T12:00:00Z":null}];
      return {mail,mail_result:{state:mailState,received:false}};
    }
    if(action==="contract_test_operations")return {schema_ready:true,withdrawal_execution_available:authorized,
      mail_schema_ready:true,mail_capability:{send_available:mailAvailable},mail,operation:completed?
      {state:"completed",refunded:true,cancellation_verified:true}:{state:"pending",refunded:false,cancellation_verified:false}};
    if(action==="contract_test_sync_order"){
      if(syncFailure)throw new Error("PROVIDER_UNAVAILABLE");
      return {order:{id:"20000000-0000-4000-8000-000000000001",kind:"order"},operations:{
        schema_ready:true,operation:{state:"completed",refunded:true,cancellation_verified:true,refund_source:"external"}}};
    }
    throw new Error("UNEXPECTED_UI_MUTATION");
  }});
  controller.sync({mode:"test"});
  flatten(host).find(n=>n.tagName==="BUTTON").click();
  for(let i=0;i<6;i++)await settle();
  return {doc,host,calls,controller,entitlementRefreshes:()=>entitlementRefreshes,
    resolveBinary:()=>resolveBinary?.(new Blob(["%PDF-1.7\nsynthetic"],{type:"application/pdf"})),
    cancelMailConfirmation:()=>{confirmSend=false},
    logout:()=>{session=null;controller.sync({mode:"test"})}};
}
for(const locale of CONTRACT_LOCALES)test(`SMTP UI explicit capture action, no automatic history send: ${locale}`,async()=>{
  const f=await fixture({locale,completed:true,mailAvailable:true}),copy=mailCopy(locale);
  const button=()=>flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===`${copy.action} · ${copy.refund} · TEST`);
  assert.ok(button());assert.equal(f.calls.filter(c=>c.action==="contract_test_prepare_mail").length,0);
  button().click();await settle();await settle();
  assert.equal(f.calls.filter(c=>c.action==="contract_test_prepare_mail").length,1);
  assert.ok(f.host.textContent.includes(copy.accepted));
  assert.equal(button(),undefined);
  f.logout();assert.ok(!f.host.textContent.includes(copy.accepted));
});
test("SMTP UI cancellation of confirmation and indeterminate state never trigger a retry",async()=>{
  const declined=await fixture({completed:true,mailAvailable:true});
  declined.cancelMailConfirmation();
  flatten(declined.host).find(n=>n.tagName==="BUTTON"&&n.textContent==="Envoyer · Remboursement vérifié · TEST").click();await settle();
  assert.equal(declined.calls.filter(c=>c.action==="contract_test_prepare_mail").length,0);
  const f=await fixture({completed:true,mailAvailable:true,mailState:"indeterminate"});
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent==="Envoyer · Remboursement vérifié · TEST").click();await settle();await settle();
  assert.ok(f.host.textContent.includes(mailCopy("fr").indeterminate));
  assert.ok(!flatten(f.host).some(n=>n.tagName==="BUTTON"&&n.textContent==="Envoyer · Remboursement vérifié · TEST"));
  assert.equal(f.calls.filter(c=>c.action==="contract_test_prepare_mail").length,1);
});
for(const locale of CONTRACT_LOCALES){
  test(`${locale}: UI exposes one invoice action and preserves contract PDF and private state`,async()=>{
    const f=await fixture({locale}),copy=getTestOperationCopy(locale),old=getTestContractCopy(locale);
    const buttons=()=>flatten(f.host).filter(n=>n.tagName==="BUTTON");
    assert.ok(buttons().some(n=>n.textContent===copy.pdf));
    assert.ok(!buttons().some(n=>n.textContent===copy.invoicePdf));
    assert.ok(buttons().some(n=>n.textContent===copy.invoiceView));
    assert.ok(!buttons().some(n=>n.textContent===copy.operatorExecute));
    assert.ok(f.host.textContent.includes(copy.cancelUnknown));
    assert.ok(f.host.textContent.includes(mailCopy(locale).blocked_configuration));
    assert.ok(!f.host.textContent.includes(old.refundConfirmed));
    assert.ok(!f.host.textContent.includes(contractId));
    buttons().find(n=>n.textContent===copy.pdf).click();await settle();
    buttons().find(n=>n.textContent===copy.invoiceView).click();await settle();
    const links=flatten(f.host).filter(n=>n.tagName==="A"&&n.textContent===copy.invoiceView);
    assert.equal(links.length,1);
    assert.ok(!buttons().some(n=>n.textContent===copy.invoiceView));
    assert.equal(f.doc.downloads,1);
    assert.deepEqual(f.calls.map(c=>c.action),["contract_test_initialize","contract_test_document",
      "contract_test_operations","contract_test_pdf","contract_test_invoice_link"]);
    assert.ok(!f.calls.some(c=>/accept|withdraw|ack|payment/.test(c.action)));
    f.logout();assert.ok(!f.host.textContent.includes("Original français accepté"));
  });
}
test("UI shows cancellation and refund only with persisted server proof",async()=>{
  const f=await fixture({completed:true});
  assert.ok(f.host.textContent.includes(getTestOperationCopy("fr").cancelConfirmed));
  assert.ok(f.host.textContent.includes(getTestOperationCopy("fr").settlementRefund));
});
for(const locale of CONTRACT_LOCALES){
  test(`${locale}: settlement is reconciled at opening and checking order, preserves invoice and refreshes PRO`,async()=>{
    const f=await fixture({completed:true,locale}),copy=getTestOperationCopy(locale);
    assert.ok(f.host.textContent.includes(copy.settlementRefund));
    assert.ok(f.host.textContent.includes(copy.cancelConfirmed));
    assert.ok(f.host.textContent.includes(copy.settlementAccess));
    assert.equal(f.entitlementRefreshes(),1);
    assert.ok(flatten(f.host).some(n=>n.textContent===copy.invoiceView));
    flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===getTestContractCopy(locale).syncAction).click();
    await settle();
    assert.equal(f.entitlementRefreshes(),2);
    assert.ok(f.host.textContent.includes(copy.settlementRefund));
    assert.ok(!f.calls.some(c=>c.action==="contract_test_execute_withdrawal"));
    f.logout();assert.ok(!f.host.textContent.includes(copy.settlementRefund));
  });
}
test("settlement refresh failure removes cached success instead of claiming a new verification",async()=>{
  const f=await fixture({completed:true,syncFailure:true}),copy=getTestOperationCopy("fr");
  assert.ok(f.host.textContent.includes(copy.settlementRefund));
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===getTestContractCopy("fr").syncAction).click();
  await settle();
  assert.ok(!f.host.textContent.includes(copy.settlementRefund));
  assert.ok(f.host.textContent.includes(copy.operationUnknown));
  assert.equal(f.entitlementRefreshes(),1);
});
test("invoice uses only the explicit official Stripe link, never requests a direct PDF or claims download",async()=>{
  const f=await fixture({binaryFailure:true}),copy=getTestOperationCopy("fr");
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===copy.invoiceView).click();await settle();
  const a=flatten(f.host).find(n=>n.tagName==="A");
  assert.equal(a.href,"https://invoice.stripe.com/i/acct_fixture/test_fixture");
  assert.equal(a.target,"_blank");assert.equal(a.rel,"noopener noreferrer");
  assert.equal(a.referrerPolicy,"no-referrer");
  // No async window.open/automatic navigation; opening requires a second tap.
  assert.equal(f.doc.downloads,0);
  assert.ok(!f.calls.some(c=>c.action==="contract_test_invoice_pdf"));
  assert.ok(!f.host.textContent.includes(copy.invoiceFailed));
  assert.ok(!f.host.textContent.includes(getTestContractCopy("fr").downloadStarted));
  f.logout();assert.ok(!flatten(f.host).some(n=>n.tagName==="A"));
});
test("invoice fallback refuses a malicious server link",async()=>{
  const f=await fixture({linkUrl:"https://evil.invalid/invoice/a"}),copy=getTestOperationCopy("fr");
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===copy.invoiceView).click();await settle();
  assert.ok(!flatten(f.host).some(n=>n.tagName==="A"));
  assert.ok(f.host.textContent.includes(copy.invoiceFailed));
});
for(const options of [{linkUrl:""},{linkFailure:true}]){
  test(`invoice unavailable link is visible without a false success: ${options.linkFailure?"network":"missing"}`,async()=>{
    const f=await fixture(options),copy=getTestOperationCopy("fr");
    flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===copy.invoiceView).click();await settle();
    assert.ok(f.host.textContent.includes(copy.invoiceFailed));
    assert.ok(!flatten(f.host).some(n=>n.tagName==="A"));
    assert.equal(f.doc.downloads,0);
    assert.ok(!f.host.textContent.includes(getTestContractCopy("fr").downloadStarted));
    assert.ok(flatten(f.host).some(n=>n.tagName==="BUTTON"&&n.textContent===copy.invoiceView));
  });
}
for(const locale of CONTRACT_LOCALES){
  test(`${locale}: scoped TEST operator requires explicit confirmation and does not claim a pending refund`,async()=>{
    const f=await fixture({authorized:true,locale}),copy=getTestOperationCopy(locale);
    const btn=()=>flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===copy.operatorExecute);
    assert.ok(btn()?.disabled);
    btn().click();await settle();
    assert.ok(!f.calls.some(c=>c.action==="contract_test_execute_withdrawal"));
    const check=flatten(f.host).find(n=>n.tagName==="INPUT"&&n.attributes["aria-label"]===copy.operatorConfirm);
    assert.ok(check);check.checked=true;check.listeners.change[0]();
    assert.equal(btn().disabled,false);
    btn().click();btn().click();await settle();
    const calls=f.calls.filter(c=>c.action==="contract_test_execute_withdrawal");
    assert.equal(calls.length,1);
    assert.deepEqual(calls[0].body,{contract_id:contractId,confirmed:true});
    assert.ok(f.host.textContent.includes(copy.cancelConfirmed));
    assert.ok(!f.host.textContent.includes(getTestContractCopy(locale).refundConfirmed));
    assert.ok(f.host.textContent.includes(copy.operatorPending));
  });
}
test("operator network ambiguity is visible, no success presumed and no automatic retry",async()=>{
  const f=await fixture({authorized:true,operationFailure:true}),copy=getTestOperationCopy("fr");
  const check=flatten(f.host).find(n=>n.tagName==="INPUT"&&n.attributes["aria-label"]===copy.operatorConfirm);
  check.checked=true;check.listeners.change[0]();
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===copy.operatorExecute).click();await settle();
  assert.equal(f.calls.filter(c=>c.action==="contract_test_execute_withdrawal").length,1);
  assert.ok(f.host.textContent.includes(copy.operatorPending));
  assert.ok(!f.host.textContent.includes(copy.cancelConfirmed));
});
test("late PDF response after logout cannot trigger a download",async()=>{
  const f=await fixture({delayed:true});
  flatten(f.host).find(n=>n.tagName==="BUTTON"&&n.textContent===getTestOperationCopy("fr").pdf).click();
  await settle();f.logout();f.resolveBinary();await settle();
  assert.equal(f.doc.downloads,0);
});
