import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID,createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {launchFixture} from "./fixtures/launch-candidate-app.mjs";
const key=role=>Buffer.from('{"alg":"HS256"}').toString("base64url")+"."+
 Buffer.from(JSON.stringify({ref:"zaioadmbhqzeihkvdjsd",role})).toString("base64url")+".fixture_not_valid";
// Never inspect/copy live credentials. No actual outgoing HTTP is allowed.
process.env={VERCEL:"1",VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117",
 WARBOOST_APP_URL:"https://checkout-test.warboost.fr",WARBOOST_COMMERCIAL_MODE:"test",
 SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",SUPABASE_ANON_KEY:key("anon"),SUPABASE_SERVICE_ROLE_KEY:key("service_role"),
 STRIPE_SECRET_KEY:"sk_test_launch_fixture_not_a_credential",STRIPE_PRICE_PRO_MONTHLY:"price_fixture",STRIPE_PRODUCT_PRO:"prod_fixture",
 STRIPE_WEBHOOK_SECRET:"whsec_launch_fixture_not_a_credential",
 WARBOOST_LAUNCH_WORKER_TOKEN:"fixture_worker_token_not_a_credential_1234"};
const {evaluateLaunchTax,CIBS_FOOTER}=await import("../lib/launch-tax-policy.js");
const {runControlledPeriod}=await import("../lib/launch-invoice-protocol.js");
const {collectLaunchLocation}=await import("../lib/launch-location.js");
const {createLaunchService}=await import("../lib/launch-candidate.js");
const {launchDocument}=await import("../lib/launch-documents.js");
const {acceptedContractPdf}=await import("../lib/test-contract-pdf.js");
const {renderLaunchMail}=await import("../lib/launch-mail-render.js");
const now=Date.now(),year=new Date(now).getUTCFullYear();
const context=(country="FR",extra={})=>({country,now,
 profile:{year,franchise_fr:true,single_establishment_fr:true,destination_option:false,ledger_complete:true,
 ledger_reviewed_at:new Date(now).toISOString(),fr_previous:0,fr_current:0,eu_previous:0,eu_current:0},
 evidence:{country,issuer_country:country,billing_country:country,network_country:country,
 verified_by:"stripe-card+vercel-edge",territory_verified:true,valid_until:new Date(now+86400000).toISOString()},
 ...extra});
const count=async(f,t,w="")=>Number((await f.db.query(`select count(*) n from ${t} ${w}`)).rows[0].n);
test("FR/UE global N and N-1 thresholds, territoriality, option and fresh full ledger; no default worldwide opening",()=>{
 const fr=context(),de=context("DE");assert.equal(evaluateLaunchTax(fr).eligible,true);
 assert.equal(evaluateLaunchTax(de).eligible,true);assert.equal(evaluateLaunchTax(de).footer,CIBS_FOOTER);
 for(const change of [{eu_previous:1000001},{eu_current:999502},{single_establishment_fr:false},{destination_option:true}]){
  assert.equal(evaluateLaunchTax({...de,profile:{...de.profile,...change}}).eligible,false);
 }
 assert.equal(evaluateLaunchTax({...de,profile:{...de.profile,eu_current:999501}}).eligible,true);
 assert.equal(evaluateLaunchTax({...de,profile:{...de.profile,eu_current:999501},reserved:{fr:499,eu:499}}).eligible,false);
 for(const change of [{fr_previous:3750001},{fr_current:4124502},{ledger_complete:false},{year:year-1}]){
  assert.equal(evaluateLaunchTax({...fr,profile:{...fr.profile,...change}}).eligible,false);
 }
 for(const c of ["GB","AU","CA","US","ZZ"])assert.equal(evaluateLaunchTax(context(c)).eligible,false);
 for(const evidence of [null,{...de.evidence,network_country:"US"},{...de.evidence,territory_verified:false},
  {...de.evidence,valid_until:new Date(now-1).toISOString()}])assert.equal(evaluateLaunchTax({...de,evidence}).eligible,false);
});
test("server location collector rejects ownership, conflicts and unreviewed territory without accepting client evidence",async()=>{
 const address={country:"FR",postal_code:"81600"},digest=createHash("sha256").update(JSON.stringify(address)).digest("hex");
 const u={id:randomUUID()},store=[];
 const c={id:"cus_fixture",livemode:false,metadata:{warboost_user_id:u.id},invoice_settings:{default_payment_method:"pm_fixture"}};
 const pm={id:"pm_fixture",livemode:false,customer:c.id,type:"card",card:{country:"FR"},billing_details:{address}};
 const options={row:async()=>({stripe_customer_id:c.id}),provider:async p=>p.startsWith("customers")?c:pm,
  rpc:async(n,p)=>n==="wb_launch_context"?{evidence:{country:"FR",territory_verified:true,territory_address_digest:digest}}:store.push(p)};
 const req={headers:{"x-vercel-ip-country":"FR"}};
 assert.equal((await collectLaunchLocation(req,u,"FR",options)).territory_verified,true);
 pm.card.country="US";await assert.rejects(collectLaunchLocation(req,u,"FR",options),{code:"LOCATION_EVIDENCE_CONFLICT"});
 pm.card.country="FR";c.metadata.warboost_user_id=randomUUID();
 await assert.rejects(collectLaunchLocation(req,u,"FR",options),{code:"LOCATION_CUSTOMER_OWNER_MISMATCH"});
 assert.equal(store.length,1);
});
function protocolFixture({action=false,network=false}={}){
 const calls=[],records=[];let draft;
 const p={simulation:true,
  prepareInvoice:async x=>{calls.push("draft");return draft={...x,id:"in_fixture",status:"draft",amount_due:499,
   currency:"eur",livemode:false,automatic_tax:{enabled:false},hosted_invoice_url:null}},
  readDraft:async()=>{calls.push("read");return draft},
  createIntent:async x=>{calls.push("intent");return {...x,id:"pi_fixture",livemode:false}},
  confirm:async()=>{calls.push("confirm");return {status:action?"requires_action":"requires_capture"}},
  capture:async()=>{calls.push("capture");if(network)throw Error("network");
   return {status:"succeeded",amount_received:499,currency:"eur",livemode:false}},
  invoiceForPayment:async x=>{calls.push("invoice");return {...x,id:"in_fixture",status:"paid",amount_paid:499,
   payment_intent:"pi_fixture",livemode:false}}};
 return {calls,records,provider:p,options:{period:{id:randomUUID(),user_id:"fixture",contract_id:randomUUID()},userId:"fixture",
  loadContext:async()=>context(),reserve:async()=>({state:"reserved",acquired:true}),record:async(s,p)=>records.push({s,p}),provider:p}};
}
test("initial and renewal use same manual confirm/capture protocol, CIBS draft before charge and no hosted payment escape",async()=>{
 for(const _ of ["initial","renewal"]){
  const f=protocolFixture();const r=await runControlledPeriod(f.options);assert.equal(r.state,"simulated_paid");
  assert.deepEqual(f.calls,["draft","intent","confirm","read","capture","invoice"]);
 }
 const f=protocolFixture();f.provider.simulation=false;await assert.rejects(runControlledPeriod(f.options),{code:"PROVIDER_PRECHARGE_GUARANTEE_NOT_PROVEN"});
});
test("country/threshold changes and SCA block capture; ambiguous network result is not retried",async()=>{
 const f=protocolFixture();let i=0;f.options.loadContext=async()=>++i===3?context("DE",{evidence:null}):context();
 await assert.rejects(runControlledPeriod(f.options),{code:"LOCATION_EVIDENCE_MISSING_OR_EXPIRED"});
 assert(!f.calls.includes("capture"));
 const a=protocolFixture({action:true});assert.equal((await runControlledPeriod(a.options)).state,"authentication_required");
 assert(!a.calls.includes("capture"));
 const n=protocolFixture({network:true});await assert.rejects(runControlledPeriod(n.options));assert.equal(n.records.at(-1).s,"review_required");
 n.options.reserve=async()=>({state:"review_required",acquired:false});
 await runControlledPeriod(n.options);assert.equal(n.calls.filter(x=>x==="capture").length,1);
});
test("actual authenticated handler: documents, explicit acceptance, immutable archive/PDF, replay and historical emails untouched",async()=>{
 const f=await launchFixture();try{
  const a=await f.accept();assert.equal(a.status,200);const id=a.data.contract.id;
  for(const s of ["CM2C","micro-BIC","4,99","scans","CIBS"])assert(a.terms.content.includes(s));
  const replay=await f.request("launch_accept",a.body);assert.equal(replay.data.contract.id,id);
  const pdf=await f.request("launch_pdf",{contract_id:id},f.user,"GET");
  assert.equal(pdf.bytes.subarray(0,5).toString(),"%PDF-");assert.equal(await count(f,"wb_launch_contracts"),1);
  assert.equal(await count(f,"wb_launch_outbox"),1);
  assert.equal(await count(f,"warboost_test_contract_outbox","where state='accepted'"),5);
  await assert.rejects(f.db.query("update wb_launch_versions set content='tampered'"));
 }finally{await f.close()}
});
test("actual handler rejects anonymous/other account/unmarked users, changed hash and injected recipient/evidence",async()=>{
 const f=await launchFixture();try{
  const a=await f.accept(),id=a.data.contract.id;
  assert.equal((await f.request("launch_status",{},null,"GET")).status,401);
  assert.equal((await f.request("launch_status",{},f.unmarked,"GET")).status,403);
  assert((await f.request("launch_pdf",{contract_id:id},f.other,"GET")).status>=400);
  assert((await f.request("launch_accept",{...a.body,request_id:randomUUID(),sha256:"0".repeat(64)})).status>=400);
  assert((await f.request("launch_preflight",{country:"FR",evidence:context().evidence})).status>=400);
  assert((await f.request("launch_preflight",{country:"FR",to:"arbitrary@warboost.test"})).status>=400);
  await f.db.exec("set role authenticated");
  await assert.rejects(f.db.query("select * from wb_launch_contracts"));
  await assert.rejects(f.db.query("select wb_launch_action($1,'status','{}')",[f.user.id]));
 }finally{await f.close()}
});
test("new migration missing is explicit; no false candidate activation",async()=>{
 const f=await launchFixture({migration:false});try{
  const r=await f.request("launch_status",{},f.user,"GET");assert.equal(r.data.schema_ready,false);
  assert.equal(r.data.blocker,"LAUNCH_MIGRATION_V40_REQUIRED");
 }finally{await f.close()}
});
test("source and outbox are atomic; same version cannot be silently replaced",async()=>{
 const f=await launchFixture();try{
  const a=await f.accept(),t=a.terms;
  const changed={...t,content:t.content+"\nChanged"};
  changed.sha256=createHash("sha256").update(changed.content).digest("hex");
  const svc=createLaunchService({rpc:f.rpc,document:async()=>changed});
  await assert.rejects(svc.accept(f.user,{...a.body,request_id:randomUUID(),sha256:changed.sha256}));
  await f.db.exec(`create function reject_launch_mail() returns trigger language plpgsql as $$
   begin raise exception 'FIXTURE_OUTBOX_FAILURE';end $$;
   create trigger reject_launch_mail before insert on wb_launch_outbox for each row execute function reject_launch_mail();`);
  const failed=await f.accept();assert(failed.status>=400);
  assert.equal(await count(f,"wb_launch_contracts"),1);assert.equal(await count(f,"wb_launch_events"),1);
 }finally{await f.close()}
});
test("SQL reservation protects aggregate threshold across two contracts and no duplicate period capture",async()=>{
 const f=await launchFixture();try{
  await f.eligible(f.user,"DE",{eu_current:999501});const a=await f.accept();const id=a.data.contract.id;
  await assert.rejects(f.db.query("update wb_launch_contracts set country='DE' where id=$1",[id]));
  // Both contracts are accepted with DE, using the actual route rather than mutation.
  const b=await f.request("launch_accept",{...a.body,request_id:randomUUID(),country:"DE"});
  const c=await f.request("launch_accept",{...a.body,request_id:randomUUID(),country:"DE"});
  const due=async id=>(await f.request("launch_periods",{contract_id:id},f.user,"GET")).data.periods[0].id;
  const bi=b.data.contract.id,ci=c.data.contract.id;
  const r=await Promise.all([f.request("launch_simulate_period",{contract_id:bi,period_id:await due(bi),confirmed:true}),
   f.request("launch_simulate_period",{contract_id:ci,period_id:await due(ci),confirmed:true})]);
  assert.equal(r.filter(x=>x.data?.state==="simulated_paid").length,1);
  assert.equal(await count(f,"wb_launch_periods","where state='simulated_paid'"),1);
  const winner=r[0].data?.state==="simulated_paid"?bi:ci;
  const paid=(await f.db.query("select id from wb_launch_periods where contract_id=$1 and state='simulated_paid'",[winner])).rows[0].id;
  const replay=await f.request("launch_simulate_period",{contract_id:winner,period_id:paid,confirmed:true});
  assert.notEqual(replay.data?.state,"reserved");
 }finally{await f.close()}
});
test("durable automatic worker drains queued document once, accepts no SMTP or received success, no replay on ambiguity",async()=>{
 const f=await launchFixture();try{
  const a=await f.accept(),id=a.data.contract.id;
  const r=await Promise.all([f.request("launch_capture_mail",{contract_id:id,confirmed:true}),
   f.request("launch_capture_mail",{contract_id:id,confirmed:true})]);
  assert.equal(await count(f,"wb_launch_outbox","where state='simulated'"),1);
  assert(r.every(x=>x.data.email_sent===false&&x.data.email_received===false));
  const b=await f.accept(),bid=b.data.contract.id;
  await f.rpc("wb_launch_action",{p_user:f.user.id,p_action:"claim_mail",p_input:{contract_id:bid}});
  const stuck=await f.request("launch_capture_mail",{contract_id:bid,confirmed:true});
  assert.equal(stuck.data.review_required,true);
  assert.equal(await count(f,"wb_launch_outbox","where state='processing'"),1);
 }finally{await f.close()}
});
test("existing HTTP worker endpoint is token-gated and isolated; confirmed recipient change blocks delivery",async()=>{
 const f=await launchFixture();try{
  const a=await f.accept(),id=a.data.contract.id;
  assert.equal((await f.request("launch_worker",{},f.user)).status,403);
  const r=await f.request("launch_worker",{}, {id:process.env.WARBOOST_LAUNCH_WORKER_TOKEN});
  assert.equal(r.status,200);assert.equal(r.data.email_sent,false);
  const b=await f.accept(),bid=b.data.contract.id;
  await f.db.query("update auth.users set email='changed@warboost.test' where id=$1",[f.user.id]);
  const blocked=await f.request("launch_capture_mail",{contract_id:bid,confirmed:true});
  assert.equal(blocked.data.review_required,true);
  const old=process.env.VERCEL_ENV;process.env.VERCEL_ENV="production";
  try{assert.equal((await f.request("launch_worker",{}, {id:process.env.WARBOOST_LAUNCH_WORKER_TOKEN})).status,403)}
  finally{process.env.VERCEL_ENV=old}
  const mode=process.env.WARBOOST_COMMERCIAL_MODE;process.env.WARBOOST_COMMERCIAL_MODE="live";
  try{assert.equal((await f.request("launch_worker",{}, {id:process.env.WARBOOST_LAUNCH_WORKER_TOKEN})).status,403)}
  finally{process.env.WARBOOST_COMMERCIAL_MODE=mode}
  assert.equal(await count(f,"wb_launch_outbox","where state='simulated'"),1);
 }finally{await f.close()}
});
test("withdrawal/cancellation are distinct, timestamped/idempotent with receipt; stop prevents a pending period",async()=>{
 const f=await launchFixture();try{
  const a=await f.accept(),id=a.data.contract.id;
  assert((await f.request("launch_withdraw",{contract_id:id})).status>=400);
  for(let i=0;i<2;i++)assert.equal((await f.request("launch_withdraw",{contract_id:id,confirmed:true})).status,200);
  assert.equal((await f.request("launch_cancel",{contract_id:id,confirmed:true})).data.refund_executed,false);
  const receipt=await f.request("launch_receipt",{contract_id:id},f.user,"GET");
  assert.deepEqual(receipt.data.events.map(e=>e.kind).sort(),["cancellation","document","withdrawal"]);
  assert(receipt.data.events.every(e=>Number.isFinite(Date.parse(e.created_at))));
  assert.equal(await count(f,"wb_launch_periods","where state='due'"),0);
  assert.equal(await count(f,"warboost_test_contract_outbox","where state='accepted'"),5);
 }finally{await f.close()}
});
test("read-only refund reconciliation feeds fifth event only for exact owned complete supplier proof",async()=>{
 const f=await launchFixture();try{
  await f.eligible();const a=await f.accept(),id=a.data.contract.id;
  const period=(await f.request("launch_periods",{contract_id:id},f.user,"GET")).data.periods[0].id;
  assert.equal((await f.request("launch_simulate_period",{contract_id:id,period_id:period,confirmed:true})).data.state,"simulated_paid");
  assert.equal((await f.request("launch_verify_refund",{contract_id:id})).data.state,"NO_REAL_PROVIDER_BINDING");
  await f.db.query("update wb_launch_periods set proof=$1 where id=$2",[JSON.stringify({intent_id:"pi_fixture",invoice_id:"in_fixture"}),period]);
  const ts=Math.ceil(Date.now()/1000)+1;
  const refund={id:"re_fixture",payment_intent:"pi_fixture",status:"succeeded",amount:499,currency:"eur",created:ts};
  f.provider.set("invoices/in_fixture",{id:"in_fixture",customer:"cus_fixture",payment_intent:"pi_fixture",livemode:false,
   status:"paid",amount_paid:499,currency:"eur",created:ts});
  f.provider.set("customers/cus_fixture",{id:"cus_fixture",livemode:false,metadata:{warboost_user_id:f.user.id}});
  const pi={id:"pi_fixture",customer:"cus_fixture",status:"succeeded",livemode:false,amount_received:499,currency:"eur",
   metadata:{warboost_user_id:f.user.id,contract_id:id},latest_charge:{payment_intent:"pi_fixture",livemode:false,paid:true,
    captured:true,currency:"eur",amount:499,amount_refunded:499,refunds:{has_more:false,data:[refund]}}};
  f.provider.set("payment_intents/pi_fixture",pi);
  refund.amount=200;assert((await f.request("launch_verify_refund",{contract_id:id})).status>=400);
  refund.amount=499;
  for(let i=0;i<2;i++)assert.equal((await f.request("launch_verify_refund",{contract_id:id})).data.verified,true);
  await f.request("launch_withdraw",{contract_id:id,confirmed:true});await f.request("launch_cancel",{contract_id:id,confirmed:true});
  assert.equal(await count(f,"wb_launch_events"),5);
  const r=await f.request("launch_capture_mail",{contract_id:id,confirmed:true});assert.equal(r.data.results.length,5);
  assert(f.network.filter(x=>x.host==="api.stripe.com").every(x=>x.method==="GET"));
 }finally{await f.close()}
});
test("actual renewal period reuses global guard and rejects stale location before a new intent",async()=>{
 const f=await launchFixture();try{
  await f.eligible();const a=await f.accept(),id=a.data.contract.id;
  const first=(await f.request("launch_periods",{contract_id:id},f.user,"GET")).data.periods[0].id;
  assert.equal((await f.request("launch_simulate_period",{contract_id:id,period_id:first,confirmed:true})).data.state,"simulated_paid");
  const next=(await f.db.query("select id from wb_launch_periods where contract_id=$1 and state='due'",[id])).rows[0].id;
  await f.db.query("update wb_launch_periods set due_at=now() where id=$1",[next]);
  await f.db.query(`update wb_launch_location set evidence=jsonb_set(evidence,'{valid_until}',to_jsonb((now()-interval '1 day')::text)) where user_id=$1`,[f.user.id]);
  assert((await f.request("launch_simulate_period",{contract_id:id,period_id:next,confirmed:true})).status>=400);
  assert.equal(await count(f,"wb_launch_periods","where state='simulated_paid'"),1);
  await f.eligible();
  assert.equal((await f.request("launch_simulate_period",{contract_id:id,period_id:next,confirmed:true})).data.state,"simulated_paid");
  assert.equal(await count(f,"wb_launch_events","where kind='order'"),2); // no lost renewal notification
 }finally{await f.close()}
});
test("existing PDF default preserved; commercial sources versioned and deployment config remains string with 12 API functions",async()=>{
 const t=await launchDocument();
 const c={terms_content:t.content,terms_sha256:t.sha256,terms_version:t.version,locale:"fr",accepted_at:new Date().toISOString()};
 assert.deepEqual(await acceptedContractPdf({contract:c}),await acceptedContractPdf({contract:c},
  {heading:"NON CONTRACTUEL / TEST\nWarBoost — document accepté"}));
 const message=await renderLaunchMail({...c,user_email:"holder@warboost.test"},
  {kind:"withdrawal",created_at:new Date().toISOString()},randomUUID());
 assert.match(message,/^From: WarBoost </);
 assert.equal((message.match(/Content-Type: application\/pdf/g)||[]).length,2);
 assert.match(message,/filename="recu-warboost-candidat.pdf"/);
 assert.equal((message.match(/JVBERi0/g)||[]).length,2);
 const config=JSON.parse(await readFile("vercel.json","utf8"));assert.equal(typeof config.functions["api/pro.js"].includeFiles,"string");
 assert.equal(config.git.deploymentEnabled["warboost-free-account-preview-20261117"],false);
 const {globSync}=await import("glob");const files=globSync(config.functions["api/pro.js"].includeFiles,{nodir:true});
 for(const file of t.pages)assert(files.includes(file));
 assert.equal(globSync("api/*.js").filter(x=>!x.split("/").at(-1).startsWith("_")).length,12);
 assert((await readFile("lib/stripe-test.js","utf8")).includes("const precharge_country_guard=false"));
});
