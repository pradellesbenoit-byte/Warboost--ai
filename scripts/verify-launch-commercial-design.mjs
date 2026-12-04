// New design/render/access regressions ONLY. No external financial or SMTP call.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import {designFixture,hash,canonical} from "./fixtures/launch-design.mjs";
import {designDom} from "./fixtures/design-dom.mjs";
const jwt=role=>Buffer.from('{"alg":"HS256"}').toString("base64url")+"."+
 Buffer.from(JSON.stringify({ref:"zaioadmbhqzeihkvdjsd",role})).toString("base64url")+".fixture";
process.env={PATH:process.env.PATH,TZ:"UTC",VERCEL:"1",VERCEL_ENV:"preview",
 VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
 WARBOOST_COMMERCIAL_MODE:"test",SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",
 SUPABASE_ANON_KEY:jwt("anon"),SUPABASE_SERVICE_ROLE_KEY:jwt("service_role"),STRIPE_SECRET_KEY:"sk_test_fixture_not_a_credential",
 STRIPE_WEBHOOK_SECRET:"whsec_fixture_not_a_credential",STRIPE_PRICE_PRO_MONTHLY:"price_fixture",STRIPE_PRODUCT_PRO:"prod_fixture",
 WARBOOST_LAUNCH_STRIPE_TEST_ENABLED:"false",WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED:"false",WARBOOST_LAUNCH_MAIL_MODE:"capture"};
const {launchInvoicePdf}=await import("../lib/launch-invoice.js");
const {launchContractPdf}=await import("../lib/launch-contract-pdf.js");
const {createLaunchCandidateUi}=await import("../lib/launch-candidate-ui.js");
const {launchFixture}=await import("./fixtures/launch-candidate-app.mjs");
const out="generated-artifacts/commercial-design";
await mkdir(out,{recursive:true});
await import("./render-launch-design-examples.mjs");
async function pdfText(name,bytes){
 const file=`${out}/${name}.pdf`;await writeFile(file,bytes);
 return execFileSync("pdftotext",["-layout",file,"-"],{encoding:"utf8"});
}
test("invoice uses dedicated table, localized dates, postal address and immutable proof; no contract heading",async()=>{
 const x=designFixture(),before=canonical(x);
 const text=await pdfText("facture-test",await launchInvoicePdf(x.invoice,x));
 assert.match(text,/Facture acquittée/);assert.match(text,/Prestation/);assert.match(text,/Prix unitaire/);
 assert.match(text,/4,99/);assert.match(text,/0,00/);assert.match(text,/4 décembre 2026 à 23:05/);
 assert.match(text,/75001 Paris/);assert.match(text,/293 B/);
 assert(!text.includes("Copie fidèle du texte accepté"));assert(!text.includes("Accepté :"));assert(!text.includes("TVA 0"));
 assert(text.includes(x.invoice.number));assert(text.includes(x.invoice.sha256));assert(text.includes(x.invoice.document.intent_id));
 assert.equal(canonical(x),before);
 execFileSync("pdfdetach",["-save","1","-o",`${out}/snapshot-extracted.json`,`${out}/facture-test.pdf`]);
 assert.equal(await readFile(`${out}/snapshot-extracted.json`,"utf8"),canonical(x.invoice.document));
});
test("credit has its own immutable number, original reference, signed amount and verified refund reference",async()=>{
 const x=designFixture();
 const text=await pdfText("avoir-test",await launchInvoicePdf(x.credit,x));
 assert.match(text,/Avoir/);assert(text.includes(x.credit.number));assert(text.includes(x.invoice.number));
 assert.match(text,/-4,99/);assert(text.includes(x.refundProof.refund_id));assert(text.includes(x.credit.sha256));
});
test("missing archived values are not reconstructed; conditional tax snapshot is not replaced; tampering rejected",async()=>{
 const x=designFixture(),d={...x.invoice.document,paid_at:null,footer:"Traitement territorial distinct — fixture sans mention de franchise"};
 const invoice={...x.invoice,document:d,sha256:hash(canonical(d))};
 const text=await pdfText("facture-incomplete-test",await launchInvoicePdf(invoice));
 assert.match(text,/Non archivé/);assert.match(text,/Non renseignée/);assert(!text.includes("293 B"));
 assert(!text.includes("4,99"));assert(!text.includes("0,00"));
 await assert.rejects(()=>launchInvoicePdf({...invoice,number:"LIVE-1"}));
 await assert.rejects(()=>launchInvoicePdf({...invoice,document:{...d,paid_at:"2026-12-04"}}));
 await assert.rejects(()=>launchInvoicePdf(x.invoice,{paymentProof:{...x.paymentProof,intent_id:"pi_wrong"}}));
 await assert.rejects(()=>launchInvoicePdf(x.credit,{...x,refundProof:{...x.refundProof,amount:498}}));
});
test("contract preserves original UTF-8 attachment and SHA, contains all sections, localized acceptance and pagination",async()=>{
 const x=designFixture(),original=canonical(x.contract),bytes=await launchContractPdf(x);
 const text=await pdfText("contrat-test",bytes);
 assert.match(text,/Mon contrat WarBoost/);assert.match(text,/4 décembre 2026 à 23:01/);
 assert(text.includes(x.contract.terms_sha256));assert.match(text,/2\s*\/\s*\d/);
 assert.equal((text.match(/Les scans restent gratuits/g)||[]).length,7);
 assert.equal(canonical(x.contract),original);
 execFileSync("pdfdetach",["-save","1","-o",`${out}/terms-extracted.txt`,`${out}/contrat-test.pdf`]);
 assert.equal(await readFile(`${out}/terms-extracted.txt`,"utf8"),x.contract.terms_content);
 assert.equal(hash(await readFile(`${out}/terms-extracted.txt`)),x.contract.terms_sha256);
 await assert.rejects(()=>launchContractPdf({contract:{...x.contract,terms_content:x.contract.terms_content+"X"}}));
});
const days=n=>new Date(Date.now()+n*86400000).toISOString();
function uiState({active=true,operator=false,test=true,age=2,events=[],expired=false,renewals=false}={}){
 const c={id:"contract_fixture",accepted_at:days(-age),terms_version:"V3-FIXTURE",renewal_enabled:renewals,events};
 return {test,schema_ready:true,operator_tools_available:operator,renewals_enabled:renewals,
  terms:{version:"V3-FIXTURE",sha256:"a".repeat(64)},sandbox_payment_available:false,mail_mode:"capture",
  entitlement:{active:active&&!expired,current_period_end:days(expired?-1:28)},contracts:[c],
  periods:active?[{id:"period_fixture",contract_id:c.id,state:"paid",period_start:days(-2),period_end:days(expired?-1:28),due_at:days(-2)},
   {id:"next_fixture",contract_id:c.id,state:"due",due_at:days(28)}]:[]};
}
async function ui(state){
 const d=designDom(),requests=[],confirmations=[];let current=state,user="holder_fixture";
 d.doc.defaultView.confirm=msg=>{confirmations.push(msg);return false};
 const component=createLaunchCandidateUi({host:d.host,getSession:()=>({user:{id:user}}),getLocale:()=>"fr",authenticate:()=>{throw Error("NO_AUTH_FLOW")},
  request:async(action,input,method)=>{requests.push({action,input,method});if(action==="launch_status")return current;
   if(action==="launch_invoice_pdf"||action==="launch_pdf")return;
   throw Error("UNEXPECTED_ACTION") }});
 component.sync();await d.all(d.host).find(n=>n.tag==="button").onclick();
 return {...d,component,requests,confirmations,setState:s=>current=s,setUser:u=>user=u};
}
test("server-derived paid active access is independent of renewal disabled; dates and consumer withdrawal stay truthful",async()=>{
 const v=await ui(uiState());
 assert.match(v.host.textContent,/WarBoost PRO actif/);
 assert(!v.host.textContent.includes("Prochaine échéance :"));
 assert(v.button(v.host,"Résilier"));assert(v.button(v.host,"Exercer mon droit"));
 assert(!v.host.textContent.includes("Outils TEST"));
 for(const label of ["Mes factures","Mes documents contractuels","Gérer mon moyen de paiement","Contacter le support"])
  assert(v.all(v.host).some(n=>n.tag==="summary"&&n.textContent===label));
 assert(!v.host.textContent.includes("gérer votre nouvel abonnement depuis le portail historique"));
 await v.button(v.host,"Télécharger la facture").onclick();
 assert(v.requests.some(r=>r.action==="launch_invoice_pdf"&&r.method==="PDF"));
 assert(!v.requests.some(r=>r.action==="launch_reconcile"||r.action==="launch_pay"));
});
test("inactive/expired/future/missing end never invent active; cancellation keeps remaining access and withdrawal window",async()=>{
 for(const params of [{active:false},{expired:true}]){
  const v=await ui(uiState(params));assert(!v.host.textContent.includes("WarBoost PRO actif"));
 }
 const missing=uiState();missing.entitlement.active=false;delete missing.periods[0].period_end;
 const a=await ui(missing);assert(!a.host.textContent.includes("WarBoost PRO actif"));
 const future=uiState();future.entitlement.active=false;future.periods[0].period_start=days(1);
 const b=await ui(future);assert(!b.host.textContent.includes("WarBoost PRO actif"));
 const canceled=await ui(uiState({events:[{kind:"cancellation",created_at:days(-1)}]}));
 assert.match(canceled.host.textContent,/WarBoost PRO actif/);assert(canceled.button(canceled.host,"Exercer mon droit"));
 const withdrawn=await ui(uiState({events:[{kind:"withdrawal",created_at:days(-1)}]}));
 assert(!withdrawn.button(withdrawn.host,"Exercer mon droit"));
 for(const age of [15,-1])assert(!(await ui(uiState({age}))).host.textContent.includes("Exercer mon droit"));
});
test("operator tools are closed, require server TEST capability, confirm effects, preserve expansions and focus, clear on account change",async()=>{
 for(const state of [uiState({operator:false}),uiState({operator:true,test:false})]){
  const v=await ui(state);assert(!v.all(v.host).some(n=>n.tag==="summary"&&n.textContent==="Outils TEST"));
 }
 const v=await ui(uiState({operator:true}));
 const tools=v.all(v.host).find(n=>n.tag==="details"&&n.dataset.wbDetail==="test-tools");
 assert(tools);assert.equal(tools.open,false);tools.open=true;
 const capture=v.button(v.host,"Capturer les notifications");assert(capture);
 capture.focus();await capture.onclick();
 assert.equal(v.confirmations.length,1);assert(!v.requests.some(x=>x.action==="launch_capture_mail"));
 const verify=v.button(v.host,"Vérifier le paiement TEST");assert(verify);await verify.onclick();
 assert.equal(v.confirmations.length,2);assert(!v.requests.some(x=>x.action==="launch_reconcile"));
 assert(v.all(v.host).find(n=>n.dataset.wbDetail==="test-tools").open);
 const summaries=v.all(v.host).filter(n=>n.tag==="summary");
 assert(summaries.every(n=>n.dataset.wbFocus));assert.equal(v.host["aria-live"],undefined);
 v.setUser("another_fixture");v.component.sync();
 assert(!v.host.textContent.includes("WarBoost PRO actif"));assert(!v.host.textContent.includes("Outils TEST"));
});
test("multiple contracts never transfer aggregate PRO to an unpaid contract; every contract retains consumer actions",async()=>{
 const state=uiState(),paid=state.contracts[0];
 state.contracts.unshift({...paid,id:"new_unpaid_fixture",accepted_at:days(-1)});
 const v=await ui(state),nodes=v.all(v.host);
 const cancel=nodes.filter(n=>n.tag==="button"&&n.textContent==="Résilier mon abonnement");
 assert.equal(cancel[0].dataset.wbFocus,`cancel:${paid.id}`);
 const docs=nodes.find(n=>n.dataset.wbDetail==="documents");
 assert(v.all(docs).some(n=>n.dataset.wbFocus==="withdraw:new_unpaid_fixture"));
 assert(v.all(docs).some(n=>n.dataset.wbFocus==="cancel:new_unpaid_fixture"));
 const inconsistent=uiState({active:false});inconsistent.entitlement.active=true;
 assert(!(await ui(inconsistent)).host.textContent.includes("WarBoost PRO actif"));
});
test("actual TEST route returns accurate periods and tools scope; PDF reads never mutate archive/counter or call Stripe; other holder denied",async()=>{
 const f=await launchFixture();const x=designFixture();
 try{
  process.env.WARBOOST_LAUNCH_TEST_OPERATOR_UUID=f.user.id;
  const a=await f.accept();assert.equal(a.status,200,JSON.stringify(a.data));
  const c=a.data.contract,p=(await f.db.query("select * from wb_launch_periods where contract_id=$1",[c.id])).rows[0];
  const d=x.invoice.document;await f.db.query("insert into wb_launch_invoices(period_id,number,document,sha256) values($1,$2,$3,$4)",
   [p.id,x.invoice.number,JSON.stringify(d),x.invoice.sha256]);
  await f.db.query("update wb_launch_periods set state='paid',proof=$2 where id=$1",[p.id,JSON.stringify(x.paymentProof)]);
  await f.db.query("insert into wb_launch_payment_ops(period_id,contract_id,user_id,customer_id,pm_id,decision,snapshot,phase,intent_id) values($1,$2,$3,'cus_fixture','pm_fixture','{}','{}','paid',$4)",
   [p.id,c.id,f.user.id,d.intent_id]);
  await f.db.query("insert into wb_launch_events(contract_id,kind,payload,source_key) values($1,'order',$2,$3)",
   [c.id,JSON.stringify(x.paymentProof),p.id]);
  const immutableBefore=await f.db.query("select * from wb_launch_invoices"),counterBefore=await f.db.query("select * from wb_launch_invoice_counter");
  let r=await f.request("launch_status",{},f.user,"GET");
  assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.operator_tools_available,true);
  assert.equal(r.data.renewals_enabled,false);assert.equal(r.data.entitlement.active,true);
  assert(r.data.periods[0].period_end);assert.equal(r.data.contracts[0].renewal_enabled,false);
  r=await f.request("launch_invoice_pdf",{contract_id:c.id,period_id:p.id},f.user,"GET");
  assert.equal(r.status,200,JSON.stringify(r.data));assert(Buffer.isBuffer(r.bytes));
  const repeated=await Promise.all([f.request("launch_invoice_pdf",{contract_id:c.id,period_id:p.id},f.user,"GET"),
   f.request("launch_invoice_pdf",{contract_id:c.id,period_id:p.id},f.user,"GET")]);
  assert(repeated.every(x=>x.status===200&&x.bytes.equals(r.bytes)));
  const stolen=await f.request("launch_invoice_pdf",{contract_id:c.id,period_id:p.id},f.other,"GET");assert(stolen.status>=400);
  assert.deepEqual((await f.db.query("select * from wb_launch_invoices")).rows,immutableBefore.rows);
  assert.deepEqual((await f.db.query("select * from wb_launch_invoice_counter")).rows,counterBefore.rows);
  process.env.WARBOOST_LAUNCH_TEST_OPERATOR_UUID=f.other.id;
  r=await f.request("launch_status",{},f.user,"GET");assert.equal(r.data.operator_tools_available,false);
  for(const action of ["launch_accept","launch_simulate_period","launch_capture_mail","launch_send_mail","launch_pay","launch_reconcile"])
   assert.equal((await f.request(action,{contract_id:c.id,confirmed:true},f.user)).status,403);
  assert.equal(Number((await f.db.query("select count(*) n from warboost_test_contract_outbox where state='accepted'")).rows[0].n),5);
  assert(!f.network.some(x=>x.host==="api.stripe.com"));
  process.env.WARBOOST_COMMERCIAL_MODE="live";
  assert.equal((await f.request("launch_status",{},f.user,"GET")).status,403);
 }finally{process.env.WARBOOST_COMMERCIAL_MODE="test";delete process.env.WARBOOST_LAUNCH_TEST_OPERATOR_UUID;await f.close()}
});
test("accepted V3 sources, applied migrations and legacy archive renderer remain unchanged; Vercel packages brand as string",async()=>{
 const base="6f57ba5ddf94246573e65c4df1b57c5fbfde4ff3";
 for(const p of ["conditions-commerciales.html","mentions-commerciales.html","confidentialite-commerciale.html",
  "lib/launch-documents.js","supabase/migration_v2_5_40_launch_candidate.sql","supabase/migration_v2_5_41_launch_location_audit.sql"]){
  assert.equal(await readFile(p,"utf8"),execFileSync("git",["show",`${base}:${p}`],{encoding:"utf8"}),p);
 }
 const original=execFileSync("git",["show",`${base}:lib/test-contract-pdf.js`],{encoding:"utf8"});
 assert.equal(await readFile("lib/test-contract-pdf.js","utf8"),original.replace("function fontReader(b)","export function fontReader(b)"));
 const cfg=JSON.parse(await readFile("vercel.json"));assert.equal(typeof cfg.functions["api/pro.js"].includeFiles,"string");
 assert(cfg.functions["api/pro.js"].includeFiles.includes("assets/warboost-document-mark.jpg"));
 assert.equal(cfg.git.deploymentEnabled["warboost-free-account-preview-20261117"],false);
 assert.equal(process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED,"false");
 assert.equal(process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED,"false");
 assert.equal(process.env.WARBOOST_LAUNCH_MAIL_MODE,"capture");
 const future=await readFile(`${out}/documents-futurs-a-approuver.html`,"utf8");
 const copy=future.match(/<main id="future-client-copy">([\s\S]*?)<\/main>/)[1];
 assert(!/\{\{|V40|V41|capture uniquement|flag|SIMULATION/.test(copy));
 assert(future.includes("NON APPROUVÉ"));assert(future.includes("CM2C"));
 assert(!copy.includes("aucune nouvelle justification générale"));
});
