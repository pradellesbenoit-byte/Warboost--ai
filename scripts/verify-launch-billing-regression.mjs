// Only new address/preflight/territory regressions. GET-only fake Stripe,
// PGlite and fake Auth; no remote DB, SMTP socket, payment or secret access.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const jwt=role=>Buffer.from('{"alg":"HS256"}').toString("base64url")+"."+
 Buffer.from(JSON.stringify({ref:"zaioadmbhqzeihkvdjsd",role})).toString("base64url")+".fixture";
process.env={PATH:process.env.PATH,TZ:"UTC",VERCEL:"1",VERCEL_ENV:"preview",
 VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
 WARBOOST_COMMERCIAL_MODE:"test",SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",
 SUPABASE_ANON_KEY:jwt("anon"),SUPABASE_SERVICE_ROLE_KEY:jwt("service_role"),
 STRIPE_SECRET_KEY:"sk_test_fixture_not_a_credential",STRIPE_WEBHOOK_SECRET:"whsec_fixture_not_a_credential",STRIPE_PRICE_PRO_MONTHLY:"price_fixture",
 STRIPE_PRODUCT_PRO:"prod_fixture",WARBOOST_LAUNCH_STRIPE_TEST_ENABLED:"false",
 WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED:"false",WARBOOST_LAUNCH_MAIL_MODE:"capture"};
const {launchFixture}=await import("./fixtures/launch-candidate-app.mjs");
const {resolveLaunchBilling,billingAddressDigest}=await import("../lib/launch-billing-address.js");
const {qualifyLaunchTerritory,validLaunchTerritory}=await import("../lib/launch-territory.js");
const {launchInvoiceBuyer}=await import("../lib/launch-invoice.js");
const {collectLaunchLocation}=await import("../lib/launch-location.js");
const {createLaunchRuntime}=await import("../lib/launch-runtime.js");
const {requireLaunchCandidate}=await import("../lib/launch-candidate.js");
const {createLaunchCandidateUi}=await import("../lib/launch-candidate-ui.js");
const {locationDecision}=await import("../lib/launch-tax-policy.js");
const address={line1:"1 voie fictive",city:"Paris",postal_code:"75001",country:"FR"};
function objects(owner="fixture-owner"){
 const customer={id:"cus_fixture",object:"customer",livemode:false,
  metadata:{warboost_user_id:owner},invoice_settings:{default_payment_method:"pm_fixture"},
  name:"Titulaire TEST",address:{...address}};
 const pm={id:"pm_fixture",object:"payment_method",livemode:false,customer:customer.id,
  type:"card",card:{country:"FR",checks:{address_line1_check:"pass",address_postal_code_check:"pass"}},
  billing_details:{name:null,address:{country:"FR"}}};
 return {customer,pm};
}
async function fixture({locationAudit=true}={}){
 let owner;const {customer,pm}=objects(),calls=[];
 const f=await launchFixture({locationAudit,stripeTransport:async x=>{
  calls.push(x);assert.equal(x.method,"GET","No Stripe mutation permitted even in this regression fixture");
  if(x.path==="customers/cus_fixture")return structuredClone(customer);
  if(x.path==="payment_methods/pm_fixture")return structuredClone(pm);
  throw Error("UNEXPECTED_PROVIDER_READ");
 }});
 owner=f.user.id;customer.metadata.warboost_user_id=owner;
 await f.eligible();
 return {...f,customer,pm,calls};
}
const req={headers:{"x-vercel-ip-country":"FR"}};
const hasCode=code=>e=>e.code===code;
test("verified Customer fills missing PM data; consistent declarations merge, fingerprint is stable and no AVS is invented",()=>{
 const {customer,pm}=objects();
 const r=resolveLaunchBilling(customer,pm,"fixture-owner");
 assert.equal(r.buyer.name,"Titulaire TEST");assert.equal(r.sources.line1,"customer");
 assert.deepEqual(launchInvoiceBuyer(pm,customer,"fixture-owner"),r.buyer);
 assert.equal(r.digest,billingAddressDigest({...r.buyer.address,city:"  PARIS  "}));
 assert.equal(pm.billing_details.address.line1,undefined);
 delete pm.card.checks;assert.deepEqual(resolveLaunchBilling(customer,pm,"fixture-owner").avs,{});
});
test("all overlapping contradictory declarations, missing fields, detached card, wrong owner or LIVE are rejected",()=>{
 for(const [field,value]of [["country","DE"],["line1","9 autre voie"],["postal_code","13001"],["city","Lyon"],["state","Autre"],["line2","Autre"]]){
  const {customer,pm}=objects();if(["state","line2"].includes(field))customer.address[field]="Initial";
  pm.billing_details.address[field]=value;
  assert.throws(()=>resolveLaunchBilling(customer,pm,"fixture-owner"),hasCode("LAUNCH_BILLING_DETAILS_CONFLICT"));
 }
 {const {customer,pm}=objects();pm.billing_details.name="Autre titulaire";
  assert.throws(()=>resolveLaunchBilling(customer,pm,"fixture-owner"),hasCode("LAUNCH_BILLING_DETAILS_CONFLICT"))}
 for(const field of ["line1","city","postal_code"]){const {customer,pm}=objects();delete customer.address[field];
  assert.throws(()=>resolveLaunchBilling(customer,pm,"fixture-owner"),hasCode("LAUNCH_INVOICE_BUYER_INCOMPLETE"))}
 for(const change of [(c,p)=>p.customer="cus_other",(c,p)=>p.livemode=true,(c,p)=>c.livemode=true,
  (c,p)=>c.metadata.warboost_user_id="other",(c,p)=>{delete c.id;delete p.customer},
  (c,p)=>{delete p.id;c.invoice_settings={}}]){
  const {customer,pm}=objects();change(customer,pm);assert.throws(()=>resolveLaunchBilling(customer,pm,"fixture-owner"));
 }
});
test("documented sandbox territory classification refuses exceptions, legacy true flags, missing and expired qualifications",()=>{
 const now=Date.now(),q=qualifyLaunchTerritory(address,now);
 const e={country:"FR",billing_country:"FR",issuer_country:"FR",network_country:"FR",
  verified_by:"stripe-card+vercel-edge",territory_verified:true,territory:q,audit_id:"11111111-1111-4111-8111-111111111111",
  territory_address_digest:q.address_digest,valid_until:q.valid_until};
 assert.equal(locationDecision(e,"FR",now).ok,true);assert.equal(q.physical_location_verified,false);
 for(const postal_code of ["97100","97400","98000","99000","00000","7500","959999"]){
  assert.equal(qualifyLaunchTerritory({...address,postal_code}).zone,null);
 }
 assert(qualifyLaunchTerritory({...address,postal_code:"20000"}).zone);
 assert(qualifyLaunchTerritory({...address,country:"DE",postal_code:"10115",city:"Berlin"}).zone);
 for(const postal_code of ["27498","78266"])
  assert.equal(qualifyLaunchTerritory({...address,country:"DE",postal_code,city:"TEST"}).zone,null);
 assert.equal(qualifyLaunchTerritory({...address,country:"ES",postal_code:"28001"}).zone,null);
 assert.equal(locationDecision({...e,territory:undefined},"FR",now).ok,false);
 assert.equal(locationDecision(e,"FR",now+16*60000).ok,false);
 assert.equal(validLaunchTerritory({...e,territory:{...q,rule:"arbitrary"}},"FR"),false);
});
test("real preflight refreshes Customer/PM/network evidence, audits once per observation, leaves fiscal profile and flags untouched",async()=>{
 const f=await fixture();try{
  const before=(await f.db.query("select profile from wb_launch_policy")).rows[0].profile;
  const prior=Number((await f.db.query("select count(*) n from wb_launch_audit where kind='location_observed'")).rows[0].n);
  const r=await f.request("launch_preflight",{country:"FR",refresh_location:true});
  assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.eligible,true);
  assert.equal(r.data.simulation,false);assert.equal(r.data.location_refreshed,true);
  assert.equal(r.data.financial_execution,false);
  assert.equal(r.data.payments_enabled,false);
  const proof=(await f.db.query("select evidence from wb_launch_location")).rows[0].evidence;
  assert.equal(proof.territory_verified,true);assert.equal(proof.scope,"stripe_sandbox");
  assert.equal(proof.territory_address_digest,billingAddressDigest(launchInvoiceBuyer(f.pm,f.customer,f.user.id).address));
  assert(!JSON.stringify(proof).includes(address.line1));assert(!JSON.stringify(proof).includes("127.0.0.1"));
  await Promise.all([f.rpc("wb_launch_store_evidence",{p_user:f.user.id,p_evidence:proof}),
   f.rpc("wb_launch_store_evidence",{p_user:f.user.id,p_evidence:proof})]);
  assert.equal(Number((await f.db.query("select count(*) n from wb_launch_audit where kind='location_observed'")).rows[0].n),prior+1);
  assert.deepEqual((await f.db.query("select profile from wb_launch_policy")).rows[0].profile,before);
  assert.equal(process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED,"false");
  assert.equal(process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED,"false");
  assert.equal(process.env.WARBOOST_LAUNCH_MAIL_MODE,"capture");
  assert(f.calls.length>=2&&f.calls.every(c=>c.method==="GET"));
 }finally{await f.close()}
});
test("V40 alone cannot silently claim audited qualification; missing additive patch fails closed",async()=>{
 const f=await fixture({locationAudit:false});try{
  const r=await f.request("launch_preflight",{country:"FR",refresh_location:true});
  assert.equal(r.data.error,"LAUNCH_LOCATION_AUDIT_REQUIRED");
  const cached=await f.request("launch_preflight",{country:"FR"});
  assert.equal(cached.data.eligible,false);assert.equal(cached.data.reason,"VAT_TERRITORY_REVIEW_REQUIRED");
 }finally{await f.close()}
});
test("issuer and network remain independent; contradictory countries fail and unavailable territory never claims eligibility",async()=>{
 const f=await fixture();try{
  f.pm.card.country="DE";
  let r=await f.request("launch_preflight",{country:"FR",refresh_location:true});
  assert.equal(r.data.error,"LOCATION_EVIDENCE_CONFLICT");
  f.pm.card.country="FR";
  await assert.rejects(collectLaunchLocation({headers:{"x-vercel-ip-country":"DE"}},f.user,"FR"),hasCode("LOCATION_EVIDENCE_CONFLICT"));
  f.customer.address.postal_code="97400";
  r=await f.request("launch_preflight",{country:"FR",refresh_location:true});
  assert.equal(r.status,200);assert.equal(r.data.eligible,false);assert.equal(r.data.reason,"VAT_TERRITORY_REVIEW_REQUIRED");
 }finally{await f.close()}
});
test("stale global baseline is not refreshed by successful bank/address collection",async()=>{
 const f=await fixture();try{
  const date=new Date(Date.now()-86400001).toISOString();
  await f.db.query("update wb_launch_policy set profile=jsonb_set(profile,'{ledger_reviewed_at}',$1::jsonb)",[JSON.stringify(date)]);
  const r=await f.request("launch_preflight",{country:"FR",refresh_location:true});
  assert.equal(r.data.reason,"GLOBAL_TURNOVER_BASELINE_REQUIRED");
  assert.equal((await f.db.query("select profile->>'ledger_reviewed_at' d from wb_launch_policy")).rows[0].d,date);
 }finally{await f.close()}
});
test("Customer declaration never supplies AVS: incomplete PM or failed AVS blocks renewal; fresh matching bank AVS can requalify",async()=>{
 const f=await fixture();try{
  await collectLaunchLocation(req,f.user,"FR");
  await f.db.exec(`update wb_launch_policy set profile=profile||'{"renewal_location_policy":"bank-and-avs-address"}'::jsonb`);
  const binding=()=>({pm:f.pm,customer:f.customer,customer_id:f.customer.id,pm_id:f.pm.id});
  const runtime=createLaunchRuntime({isolate:requireLaunchCandidate,rpc:f.rpc,db:()=>{},stripeFactory:()=>{}});
  await assert.rejects(runtime.renewalEvidence(f.user,{country:"FR"},binding(),{binding}),hasCode("LAUNCH_RENEWAL_LOCATION_UNVERIFIED"));
  f.pm.billing_details.address={...address};f.pm.card.checks.address_postal_code_check="unavailable";
  await assert.rejects(runtime.renewalEvidence(f.user,{country:"FR"},binding(),{binding}),hasCode("LAUNCH_RENEWAL_LOCATION_UNVERIFIED"));
  f.pm.card.checks.address_postal_code_check="pass";
  const e=await runtime.renewalEvidence(f.user,{country:"FR"},binding(),{binding});
  assert.equal(e.verified_by,"stripe-bank+avs-address");assert(validLaunchTerritory(e,"FR"));
  f.customer.address.line1="2 voie fictive";
  await assert.rejects(runtime.renewalEvidence(f.user,{country:"FR"},binding(),{binding}),hasCode("LAUNCH_BILLING_DETAILS_CONFLICT"));
 }finally{await f.close()}
});
test("actual preflight rejects another holder and LIVE, payments stay disabled, additive SQL keeps thirteen RLS tables and audit immutable",async()=>{
 const f=await fixture();try{
  let r=await f.request("launch_preflight",{country:"FR",refresh_location:true},f.other);
  assert.equal(r.status,409);assert.equal(r.data.error,"LOCATION_CUSTOMER_OWNER_MISMATCH");
  r=await f.request("launch_pay",{confirmed:true});assert.equal(r.status,403);
  process.env.WARBOOST_COMMERCIAL_MODE="live";
  r=await f.request("launch_preflight",{country:"FR",refresh_location:true});assert.equal(r.status,403);
  process.env.WARBOOST_COMMERCIAL_MODE="test";
  await collectLaunchLocation(req,f.user,"FR");
  assert.equal(Number((await f.db.query("select count(*) n from pg_tables where schemaname='public' and tablename like 'wb_launch_%' and rowsecurity")).rows[0].n),13);
  await assert.rejects(f.db.exec("delete from wb_launch_audit where kind='location_observed'"));
  await f.db.exec("set role authenticated");
  await assert.rejects(f.rpc("wb_launch_store_evidence",{p_user:f.user.id,p_evidence:{territory_verified:true}}));
  await f.db.exec("reset role");
  assert.equal(Number((await f.db.query("select count(*) n from warboost_test_contract_outbox where state='accepted'")).rows[0].n),5);
 }finally{process.env.WARBOOST_COMMERCIAL_MODE="test";await f.db.exec("reset role");await f.close()}
});
test("billing changes between initial snapshot and fresh precharge binding stop before any financial call",async()=>{
 const f=await fixture();try{
  const accepted=await f.accept(),c=accepted.data.contract;
  const result=await f.request("launch_periods",{contract_id:c.id},f.user,"GET");
  const period=result.data.periods[0];assert(period);
  let reads=0,writes=0;
  const provider={binding:async()=>{
   const customer=structuredClone(f.customer);if(++reads>1)customer.address.line1="2 voie fictive";
   return {customer_id:customer.id,pm_id:f.pm.id,pm:f.pm,customer};
  },create:async()=>{writes++;throw Error("BANK_CALL_FORBIDDEN")}};
  process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED="true";
  process.env.WARBOOST_LAUNCH_TEST_OPERATOR_UUID=f.user.id;
  const runtime=createLaunchRuntime({isolate:requireLaunchCandidate,rpc:f.rpc,
   db:async()=>[period],stripeFactory:()=>provider});
  await assert.rejects(runtime.pay(f.user,{contract_id:c.id,period_id:period.id,confirmed:true,
   recurring_consent:true},req),hasCode("LAUNCH_BILLING_CHANGED_REVIEW_REQUIRED"));
  assert.equal(writes,0);
 }finally{process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED="false";
  delete process.env.WARBOOST_LAUNCH_TEST_OPERATOR_UUID;await f.close()}
});
test("real candidate button requests fresh evidence, disables controls while loading, displays precise localized refusals without technical data",async()=>{
 const f=await fixture();try{
  class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this._text=""}
   set textContent(v){this._text=String(v)}get textContent(){return this._text+this.children.map(n=>n.textContent||"").join("")}
   append(...n){this.children.push(...n)}replaceChildren(){this.children=[];this._text=""}setAttribute(k,v){this[k]=v}}
  const doc={createElement:t=>new Node(t,doc),createTextNode:t=>{const n=new Node("#text",doc);n.textContent=t;return n},
   defaultView:{confirm:()=>{throw Error("No financial confirmation allowed")}}};
  const host=new Node("section",doc),all=n=>[n,...n.children.flatMap(all)];
  const button=prefix=>all(host).find(n=>n.tag==="button"&&n.textContent.startsWith(prefix));
  let locale="fr",refreshes=0;
  const ui=createLaunchCandidateUi({host,getSession:()=>({user:f.user}),getLocale:()=>locale,request:async(a,p,m)=>{
   if(a==="launch_preflight"){assert.equal(p.refresh_location,true);refreshes++;
    assert.equal(host["aria-busy"],"true");assert(all(host).filter(n=>["button","input","select"].includes(n.tag)).every(n=>n.disabled))}
   const r=await f.request(a,p,f.user,m==="GET"?"GET":"POST");
   if(r.status!==200)throw Object.assign(Error("safe"),{code:r.data.error});
   return r.data;
  }});
  ui.sync();await button("Ouvrir").onclick();await button("Vérifier l’éligibilité").onclick();
  assert.match(host.textContent,/Vérification TEST réussie/);assert.equal(refreshes,1);
  f.pm.billing_details.address.postal_code="13001";
  await button("Vérifier l’éligibilité").onclick();
  assert.match(host.textContent,/coordonnées du client Stripe et de la carte se contredisent/);
  assert(!host.textContent.includes("LAUNCH_BILLING_DETAILS_CONFLICT"));assert(!host.textContent.includes(f.user.id));
  locale="en";ui.clear();ui.sync();await button("Open").onclick();await button("Check eligibility").onclick();
  assert.match(host.textContent,/billing details conflict/);
  assert(button("Check").className.includes("is-primary"));
 }finally{await f.close()}
});
test("documents, typed errors, scoped mobile styles, original V40 and Vercel packaging remain consistent",async()=>{
 const {LAUNCH_VERSION}=await import("../lib/launch-documents.js");
 for(const page of ["conditions-commerciales.html","mentions-commerciales.html","confidentialite-commerciale.html"]){
  const text=await readFile(page,"utf8");assert(text.includes(LAUNCH_VERSION));
  assert(!/ne (?:produit|réalise) que des captures simulées/.test(text));
 }
 const privacy=await readFile("confidentialite-commerciale.html","utf8");
 assert.match(privacy,/dix ans à partir de la clôture/);assert.match(privacy,/décision motivée/);
 const app=await readFile("app.js","utf8");assert.match(app,/failure\.error:"LAUNCH_REQUEST_FAILED"/);
 const ui=await readFile("lib/launch-candidate-ui.js","utf8");
 assert.match(ui,/\.wb-launch-candidate input\[type=checkbox\]/);assert.match(ui,/max-width:430px/);
 const original=await readFile("supabase/migration_v2_5_40_launch_candidate.sql");
 assert.equal(createHash("sha256").update(original).digest("hex"),"7a2c3a019c8c36a0d9c0d8b23c6b9fc8042293c28fbd74829d016274c6eb1f35");
 const cfg=JSON.parse(await readFile("vercel.json","utf8"));
 assert.equal(typeof cfg.functions["api/pro.js"].includeFiles,"string");
});
