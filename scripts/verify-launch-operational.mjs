// NO real network, bank operation or SMTP. New adapters and consolidated V40 only.
import test from "node:test";
import assert from "node:assert/strict";
import {createHash,createHmac} from "node:crypto";
import {readFile} from "node:fs/promises";
import {spawnSync} from "node:child_process";
const jwt=role=>Buffer.from('{"alg":"HS256"}').toString("base64url")+"."+
 Buffer.from(JSON.stringify({ref:"zaioadmbhqzeihkvdjsd",role})).toString("base64url")+".fixture";
process.env={PATH:process.env.PATH,TZ:"UTC",VERCEL:"1",VERCEL_ENV:"preview",
 VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
 WARBOOST_COMMERCIAL_MODE:"test",SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",
 SUPABASE_ANON_KEY:jwt("anon"),SUPABASE_SERVICE_ROLE_KEY:jwt("service_role"),
 STRIPE_SECRET_KEY:"sk_test_fixture_not_a_credential",STRIPE_WEBHOOK_SECRET:"whsec_fixture_not_a_credential",
 STRIPE_PRICE_PRO_MONTHLY:"price_fixture",STRIPE_PRODUCT_PRO:"prod_fixture",
 WARBOOST_LAUNCH_WORKER_TOKEN:"fixture_only_worker_token_with_32_chars"};
const {launchFixture}=await import("./fixtures/launch-candidate-app.mjs");
const {createLaunchRuntime}=await import("../lib/launch-runtime.js");
const {requireLaunchCandidate}=await import("../lib/launch-candidate.js");
const {createLaunchDelivery,launchMailConfig}=await import("../lib/launch-delivery.js");
const {launchEntitlement}=await import("../lib/launch-entitlement.js");
const {canonical}=await import("../lib/launch-invoice.js");
const {qualifyLaunchTerritory}=await import("../lib/launch-territory.js");
const count=async(f,t)=>Number((await f.db.query("select count(*) n from "+t)).rows[0].n);
async function fixture(options={}){
 const calls=[],intents=new Map();let owner,sequence=0,confirmCount=0,lost=false;
 const pm={object:"payment_method",id:"pm_fixture",customer:"cus_fixture",livemode:false,type:"card",
  card:{country:"FR",checks:{address_line1_check:"pass",address_postal_code_check:"pass"}},
  billing_details:{name:"Titulaire fictif",address:{line1:"1 voie fictive",city:"Ville TEST",postal_code:"75001",country:"FR"}}};
 const f=await launchFixture({legacyRows:options.legacyRows,stripeTransport:async x=>{
  assert.equal(x.headers["Stripe-Version"],"2025-02-24.acacia");calls.push(x);
  if(x.method==="GET"){
   if(x.path==="customers/cus_fixture")return {object:"customer",id:"cus_fixture",livemode:false,
    metadata:{warboost_user_id:owner},invoice_settings:{default_payment_method:pm.id}};
   if(x.path==="payment_methods/"+pm.id)return structuredClone(pm);
   if(x.path==="prices/price_fixture")return {object:"price",id:"price_fixture",livemode:false,active:true,
    unit_amount:options.badPrice?500:499,currency:"eur",product:"prod_fixture",tax_behavior:"inclusive",
    type:"recurring",billing_scheme:"per_unit",recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
   if(x.path==="products/prod_fixture")return {object:"product",id:"prod_fixture",livemode:false,active:true};
   if(x.path.startsWith("charges/")){
    const ch=[...intents.values()].map(p=>p.latest_charge).find(ch=>ch?.id===x.path.split("/")[1]);assert(ch);return structuredClone(ch);
   }
   if(x.path.startsWith("payment_intents/")){const p=intents.get(x.path.split("/")[1]);assert(p);return structuredClone(p)}
   if(x.path==="refunds")return {object:"list",has_more:false,data:options.refunds||[]};
  }
  if(x.method==="POST"&&x.path==="payment_intents"){
   assert.equal(x.params.confirmation_method,"manual");assert.equal(x.params.capture_method,"manual");
   const p={...x.params,amount:499,amount_received:0,object:"payment_intent",id:"pi_fixture"+(++sequence),
    livemode:false,status:"requires_confirmation",metadata:{warboost_launch_period:x.params["metadata[warboost_launch_period]"],
     warboost_contract_id:x.params["metadata[warboost_contract_id]"],warboost_user_id:owner}};
   intents.set(p.id,p);if(options.lostCreate&&!lost){lost=true;throw Error("FIXTURE_LOST_CREATE_RESPONSE")}
   return structuredClone(p);
  }
  const [,piId,action]=x.path.split("/"),p=intents.get(piId);assert(p);
  if(action==="confirm"){
   confirmCount++;
   if(options.sca&&confirmCount===1){p.status="requires_action";p.client_secret="fixture_client_secret_not_a_credential"}
   else if(options.offSessionAuth&&x.params.off_session==="true"){
    p.status="requires_payment_method";p.last_payment_error={[options.authErrorField||"decline_code"]:"authentication_required"};throw Error("FIXTURE_402");
   }else p.status="requires_capture";
  }else if(action==="capture"){
   p.status="succeeded";p.amount_received=499;p.latest_charge={object:"charge",id:"ch_fixture"+sequence,
    payment_intent:p.id,customer:p.customer,livemode:false,paid:true,captured:true,amount:499,currency:"eur",
    amount_refunded:0,created:Math.floor(Date.now()/1000)};
   if(options.lostCapture&&!lost){lost=true;throw Error("FIXTURE_LOST_CAPTURE_RESPONSE")}
  }else throw Error("UNEXPECTED_WRITE");
  return structuredClone(p);
 }});
 owner=f.user.id;process.env.WARBOOST_LAUNCH_TEST_OPERATOR_UUID=owner;
 process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED="true";
 process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";process.env.WARBOOST_LAUNCH_MAIL_MODE="capture";
 const a=await f.accept();assert.equal(a.status,200);
 const c=a.data.contract,terms=a.terms;
 await f.eligible(f.user,"FR",{renewal_location_policy:"bank-and-avs-address",
  market_approvals:{FR:{locale:"fr",version:terms.version,owner_approved:true}}});
 await f.db.exec("update wb_launch_policy set legal_approved=true");
 await f.rpc("wb_launch_store_evidence",{p_user:owner,p_evidence:{country:"FR",billing_country:"FR",issuer_country:"FR",
  network_country:"FR",verified_by:"stripe-card+vercel-edge",territory_verified:true,
  territory:qualifyLaunchTerritory(pm.billing_details.address),
  audit_id:crypto.randomUUID(),
  territory_address_digest:qualifyLaunchTerritory(pm.billing_details.address).address_digest,
  valid_until:new Date(Date.now()+60000).toISOString()}});
 const p=(await f.db.query("select id from wb_launch_periods where contract_id=$1",[c.id])).rows[0];
 const {CARD_CONSENT_SHA}=await import("../lib/launch-card.js");
 const input={contract_id:c.id,period_id:p.id,confirmed:true,recurring_consent:true,recurring_consent_sha:CARD_CONSENT_SHA};
 const closeFixture=f.close;
 return Object.assign(f,{calls,intents,pm,c,p,input,terms,
  pay:extra=>f.request("launch_pay",{...input,...extra}),inspect:()=>f.request("launch_reconcile",input),
  async close(){delete process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED;await closeFixture()}});
}
// Preserve fixture close before decorating.
const make=fixture;
test("real TEST adapter: single manual PI, provider proof, own numbered PDF, rights and replay; no payable Stripe Invoice",async()=>{
 const f=await make();try{
  const r=await f.pay();assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.state,"paid");
  const posts=f.calls.filter(x=>x.method==="POST");
  assert.deepEqual(posts.map(x=>x.path.split("/").at(-1)),["payment_intents","confirm","capture"]);
  assert.equal(posts[0].params.setup_future_usage,"off_session");assert.equal(posts[0].params.receipt_email,undefined);
  const invoice=(await f.db.query("select * from wb_launch_invoices")).rows[0];
  assert.equal(invoice.document.intent_id,[...f.intents.keys()][0]);assert.match(invoice.number,/^WB-TEST-/);
  assert.equal(invoice.sha256,createHash("sha256").update(canonical(invoice.document)).digest("hex"));
  const pdf=await f.request("launch_invoice_pdf",f.input,f.user,"GET");assert.equal(pdf.status,200);
  assert.equal(Buffer.from(pdf.bytes).subarray(0,5).toString(),"%PDF-");
  const extracted=spawnSync("pdftotext",["-","-"],{input:Buffer.from(pdf.bytes),encoding:"utf8",timeout:5000});
  assert.equal(extracted.status,0);assert.match(extracted.stdout,/4,99\s+EUR/);
  assert.match(extracted.stdout,/Titulaire fictif/);
  const {CIBS_FOOTER}=await import("../lib/launch-tax-policy.js");
  assert(extracted.stdout.replace(/\s+/g," ").includes(CIBS_FOOTER.replace(/\s+/g," ")));
  assert(extracted.stdout.includes(invoice.number));
  assert.equal((await launchEntitlement(f.user)).active,true);
  assert.notEqual((await f.request("launch_invoice_pdf",f.input,f.other,"GET")).status,200);
  await f.pay();await f.inspect();assert.equal(f.calls.filter(x=>x.method==="POST").length,3);
  assert.equal(await count(f,"wb_launch_invoices"),1);
  assert.equal(Number((await f.db.query("select next_number from wb_launch_invoice_counter")).rows[0].next_number),2);
  assert.equal(await count(f,"warboost_test_contract_outbox"),5);
 }finally{await f.close()}
});
test("SCA returns next action, same intent after authentication, server re-confirmation and one capture",async()=>{
 const f=await make({sca:true});try{
  const a=await f.pay();assert.equal(a.data.state,"authentication_required");
  assert.equal(typeof a.data.client_secret,"string");assert.equal(await count(f,"wb_launch_invoices"),0);
  [...f.intents.values()][0].status="requires_confirmation"; // Stripe.js completed the challenge.
  const b=await f.pay();assert.equal(b.data.state,"paid",JSON.stringify(b.data));
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path==="payment_intents").length,1);
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path.endsWith("/confirm")).length,2);
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path.endsWith("/capture")).length,1);
 }finally{await f.close()}
});
test("lost create response persists ambiguity: no replacement intent; explicit verified binding resumes same payment",async()=>{
 const f=await make({lostCreate:true});try{
  assert.notEqual((await f.pay()).status,200);assert.notEqual((await f.pay()).status,200);
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path==="payment_intents").length,1);
  const r=await f.pay({bind_intent:[...f.intents.keys()][0]});assert.equal(r.data.state,"paid",JSON.stringify(r.data));
  assert.equal(f.intents.size,1);
 }finally{await f.close()}
});
test("capture accepted with lost response is reconciled; duplicate concurrent callers never capture another intent",async()=>{
 const f=await make({lostCapture:true});try{
  const rs=await Promise.all([f.pay(),f.pay()]);
  assert(rs.some(x=>x.data?.state==="paid"),JSON.stringify(rs));
  assert.equal(f.intents.size,1);assert.equal(await count(f,"wb_launch_invoices"),1);
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path.endsWith("/capture")).length,1);
 }finally{await f.close()}
});
test("durable settled invoice survives a lost database response without a second payment or numbering gap",async()=>{
 const f=await make();const base=globalThis.fetch;let lost=false;
 try{
  globalThis.fetch=async(url,opts={})=>{
   if(!lost&&String(url).endsWith("/rpc/wb_launch_runtime")&&JSON.parse(opts.body||"{}").p_action==="settle"){
    lost=true;await base(url,opts);throw Error("FIXTURE_LOST_DB_RESPONSE");
   }return base(url,opts);
  };
  await f.pay();const r=await f.inspect();assert.equal(r.data.state,"paid");
  assert.equal(await count(f,"wb_launch_invoices"),1);assert.equal(f.intents.size,1);
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path.endsWith("/capture")).length,1);
 }finally{await f.close()}
});
test("renewal uses persisted mandate and fresh bank/AVS evidence, never cron IP; explicit SCA return uses same PI",async()=>{
 for(const authErrorField of ["code","decline_code"]){
 const f=await make({offSessionAuth:true,authErrorField});try{
  assert.equal((await f.pay()).data.state,"paid");
  await f.db.exec("update wb_launch_periods set due_at=now() where period_index=1");
  process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  const runtime=createLaunchRuntime({isolate:requireLaunchCandidate});
  await runtime.renew();
  const next=(await f.db.query("select id,state from wb_launch_periods where period_index=1")).rows[0];
  assert.equal(next.state,"authentication_required");
  const id=[...f.intents.keys()][1];
  const r=await f.request("launch_pay",{...f.input,period_id:next.id});
  assert.equal(r.data.state,"paid",JSON.stringify(r.data));assert(f.intents.has(id));assert.equal(f.intents.size,2);
  const proof=(await f.db.query("select evidence from wb_launch_location")).rows[0].evidence;
  assert.equal(proof.verified_by,"stripe-card+vercel-edge"); // on-session return refreshed user's edge evidence.
  assert(f.calls.some(x=>x.method==="POST"&&x.params.off_session==="true"));
 }finally{await f.close()}
 }
});
test("invalid price, inconsistent location and unapproved market/owner stop before any bank write",async()=>{
 const options={badPrice:true},f=await make(options);try{
  assert.notEqual((await f.pay()).status,200);assert.equal(f.calls.filter(x=>x.method==="POST").length,0);
  options.badPrice=false;
  await f.db.exec("update wb_launch_policy set profile=jsonb_set(profile,'{market_approvals}','{}'::jsonb)");
  assert.notEqual((await f.pay()).status,200);assert.equal(f.calls.filter(x=>x.method==="POST").length,0);
  f.pm.card.country="US";assert.notEqual((await f.pay()).status,200);
  assert.equal(f.calls.filter(x=>x.method==="POST").length,0);
  delete process.env.WARBOOST_LAUNCH_STRIPE_TEST_ENABLED;
  assert.equal((await f.pay()).status,403);
  assert.equal((await f.request("launch_pay",f.input,f.other)).status,403);
  assert.equal((await launchEntitlement(f.other)).active,null);
 }finally{await f.close()}
});
test("country/AVS change before renewal blocks; no previous-IP fiction and no automatic initial payment",async()=>{
 const f=await make();try{
  assert.equal((await f.pay()).data.state,"paid");
  await f.db.exec("update wb_launch_periods set due_at=now() where period_index=1");
  process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  f.pm.card.checks.address_line1_check="unavailable";const before=f.calls.filter(x=>x.method==="POST").length;
  await assert.rejects(createLaunchRuntime({isolate:requireLaunchCandidate}).renew());
  assert.equal(f.calls.filter(x=>x.method==="POST").length,before);
  f.pm.card.checks.address_line1_check="pass";
  await f.db.query("update auth.users set raw_app_meta_data='{}' where id=$1",[f.user.id]);
  await assert.rejects(createLaunchRuntime({isolate:requireLaunchCandidate}).renew());
  assert.equal(f.calls.filter(x=>x.method==="POST").length,before);
 }finally{await f.close()}
});
test("operational SMTP journal: accepted is not received; concurrent calls and replay emit once",async()=>{
 const f=await make();let sent=0;try{
  const deliver=createLaunchDelivery({isolate:requireLaunchCandidate,
   config:()=>({mode:"ovh_capture",not_before:"2026-01-01T00:00:00Z",to:"capture@example.org",from:"support@warboost.fr"}),
   submit:async message=>{sent++;assert.match(message,/Content-Type: application\/pdf/);return {state:"accepted"}}});
  const rs=await Promise.all([deliver(f.user,f.c.id,{confirmed:true}),deliver(f.user,f.c.id,{confirmed:true})]);
  assert(rs.some(x=>x.smtp_accepted));assert.equal(sent,1);assert(rs.every(x=>x.email_received===false));
  await deliver(f.user,f.c.id,{confirmed:true});assert.equal(sent,1);
 }finally{await f.close()}
});
test("SMTP certain failure permits explicit retry; unknown acceptance is blocked permanently",async()=>{
 const f=await make();let attempts=0;try{
  const cfg=()=>({mode:"ovh_capture",not_before:"2026-01-01T00:00:00Z",to:"capture@example.org",from:"support@warboost.fr"});
  const send=createLaunchDelivery({isolate:requireLaunchCandidate,config:cfg,submit:async()=>({state:++attempts===1?"failed_certain":"indeterminate"})});
  assert.equal((await send(f.user,f.c.id,{confirmed:true})).state,"failed_certain");
  await send(f.user,f.c.id,{confirmed:true});assert.equal(attempts,1);
  assert.equal((await send(f.user,f.c.id,{confirmed:true,retry:true})).state,"indeterminate");
  await send(f.user,f.c.id,{confirmed:true,retry:true});assert.equal(attempts,2);
 }finally{await f.close()}
});
test("SMTP acceptance with failed journal recording leaves processing and cannot resend; epoch excludes backlog",async()=>{
 const f=await make();let submits=0,first=true;try{
  const send=createLaunchDelivery({isolate:requireLaunchCandidate,config:()=>({mode:"ovh_capture",
   not_before:"2026-01-01T00:00:00Z",to:"capture@example.org",from:"support@warboost.fr"}),
   rpc:async(name,args)=>{if(name==="wb_launch_delivery"&&args.p_action==="finish"&&first){first=false;throw Error("DB_LOST")}return f.rpc(name,args)},
   submit:async()=>{submits++;return {state:"accepted"}}});
  await assert.rejects(send(f.user,f.c.id,{confirmed:true}));await send(f.user,f.c.id,{confirmed:true,retry:true});
  assert.equal(submits,1);
  const newer=createLaunchDelivery({isolate:requireLaunchCandidate,config:()=>({mode:"ovh_capture",
   not_before:"2099-01-01T00:00:00Z"}),submit:async()=>{throw Error("UNEXPECTED_SEND")}});
  assert.equal((await newer(f.user,f.c.id,{confirmed:true})).state,"nothing_to_send");
  assert.equal(await count(f,"warboost_test_contract_outbox"),5);
 }finally{await f.close()}
});
test("SMTP owner transport rejects reserved addresses and never inherits TEST credentials",async()=>{
 const f=await make();try{
  process.env.WARBOOST_LAUNCH_MAIL_MODE="ovh_owner";
  process.env.WARBOOST_LAUNCH_MAIL_NOT_BEFORE="2026-12-04T00:00:00Z";
  process.env.WARBOOST_LAUNCH_TEST_ALLOWED_RECIPIENT=f.user.email;
  process.env.WARBOOST_TEST_SMTP_USER="support@warboost.fr";
  process.env.WARBOOST_TEST_SMTP_PASSWORD="fixture_only_not_a_password";
  assert.throws(()=>launchMailConfig(f.user,{user_email:f.user.email}));
  assert.throws(()=>launchMailConfig(f.other,{user_email:"capture@example.org"}));
  process.env.WARBOOST_LAUNCH_TEST_ALLOWED_RECIPIENT="capture@example.org";
  process.env.WARBOOST_LAUNCH_SMTP_USER="support@warboost.fr";
  process.env.WARBOOST_LAUNCH_SMTP_PASSWORD="fixture_dedicated_not_a_password";
  assert.equal(launchMailConfig(f.user,{user_email:"capture@example.org"}).to,"capture@example.org");
  process.env.WARBOOST_LAUNCH_MAIL_MODE="capture";
  assert.equal(launchMailConfig(f.user,{}).mode,"capture");
 }finally{await f.close()}
});
test("five authenticated events feed five operational templates; full external refund observation archives credit and revokes only candidate rights",async()=>{
 const options={},f=await make(options),messages=[];try{
  assert.equal((await f.pay()).data.state,"paid");
  await f.request("launch_withdraw",{contract_id:f.c.id,confirmed:true});
  await f.request("launch_cancel",{contract_id:f.c.id,confirmed:true});
  const pi=[...f.intents.values()][0],ch=pi.latest_charge;ch.amount_refunded=499;
  options.refunds=[{object:"refund",id:"re_fixture",livemode:false,charge:ch.id,payment_intent:pi.id,amount:499,currency:"eur",
   status:"succeeded",created:Math.floor(Date.now()/1000)}];
  const before=f.calls.filter(x=>x.method==="POST").length;
  const observed=await f.inspect();assert.equal(observed.data.state,"refunded",JSON.stringify(observed.data));
  assert.equal((await f.inspect()).data.state,"refunded");
  assert.equal(f.calls.filter(x=>x.method==="POST").length,before);
  assert.equal((await launchEntitlement(f.user)).active,null);
  assert.equal(await count(f,"wb_launch_credit_notes"),1);assert.equal(await count(f,"wb_launch_invoices"),1);
  assert.equal(await count(f,"wb_launch_events"),5);assert.equal(await count(f,"warboost_test_contract_outbox"),5);
  const deliver=createLaunchDelivery({isolate:requireLaunchCandidate,config:()=>({mode:"ovh_capture",
   not_before:"2026-01-01T00:00:00Z",to:"capture@example.org",from:"support@warboost.fr"}),
   submit:async message=>{messages.push(message);return {state:"accepted"}}});
  for(let i=0;i<5;i++)assert.equal((await deliver(f.user,f.c.id,{confirmed:true})).state,"accepted");
  assert.equal(messages.length,5);
  assert.equal((await deliver(f.user,f.c.id,{confirmed:true})).state,"nothing_to_send");
  const credit=await f.request("launch_invoice_pdf",{...f.input,credit:"true"},f.user,"GET");
  assert.equal(credit.status,200);assert.equal(Buffer.from(credit.bytes).subarray(0,5).toString(),"%PDF-");
 }finally{await f.close()}
});
test("partial or ambiguous refund never fabricates success, credit note or revocation",async()=>{
 const options={},f=await make(options);try{
  await f.pay();const pi=[...f.intents.values()][0];pi.latest_charge.amount_refunded=150;
  options.refunds=[{object:"refund",id:"re_partial",livemode:false,charge:pi.latest_charge.id,payment_intent:pi.id,
   amount:150,currency:"eur",status:"succeeded",created:Math.floor(Date.now()/1000)}];
  assert.notEqual((await f.inspect()).status,200);
  assert.equal(await count(f,"wb_launch_credit_notes"),0);
  assert.equal((await launchEntitlement(f.user)).active,true);
 }finally{await f.close()}
});
test("signed webhook binds a lost create response read-only; forged signature never does",async()=>{
 const f=await make({lostCreate:true});try{
  await f.pay();const pi=[...f.intents.values()][0],handler=(await import("../api/pro.js")).default;
  const event={id:"evt_fixture",livemode:false,type:"payment_intent.created",data:{object:pi}};
  const raw=Buffer.from(JSON.stringify(event)),ts=Math.floor(Date.now()/1000);
  const signature="t="+ts+",v1="+createHmac("sha256",process.env.STRIPE_WEBHOOK_SECRET).update(ts+".").update(raw).digest("hex");
  const invoke=async sig=>{
   const out={};const res={setHeader(){},status(n){out.status=n;return res},json(body){out.body=body;return out}};
   await handler({method:"POST",query:{action:"webhook",mode:"test"},rawBody:raw,headers:{"stripe-signature":sig}},res);return out;
  };
  assert.equal((await invoke("invalid")).status,400);
  const signed=await invoke(signature);assert.equal(signed.status,200,JSON.stringify(signed.body));
  const o=(await f.db.query("select intent_id from wb_launch_payment_ops")).rows[0];
  assert.equal(o.intent_id,pi.id);assert.equal(f.calls.filter(x=>x.method==="POST").length,1);
  assert.equal(await count(f,"wb_launch_invoices"),0);
 }finally{await f.close()}
});
test("V40 atomic claims and payment/SMTP RPCs remain service-only, all new tables retain RLS; LIVE never starts",async()=>{
 const f=await make();try{
  const rows=(await f.db.query("select relname,relrowsecurity from pg_class where relname like 'wb_launch_%' and relkind='r'")).rows;
  assert.equal(rows.length,13);assert(rows.every(x=>x.relrowsecurity));
  await f.db.exec("set role authenticated");
  await assert.rejects(f.db.query("select * from public.wb_launch_payment_ops"));
  await assert.rejects(f.rpc("wb_launch_runtime",{p_user:f.user.id,p_contract:f.c.id,p_action:"view",p_input:{period_id:f.p.id}}));
  await f.db.exec("reset role");
  process.env.WARBOOST_APP_URL="https://warboost.fr";
  assert.equal((await launchEntitlement(f.user)).active,false);
  process.env.WARBOOST_APP_URL="https://checkout-test.warboost.fr";
  process.env.WARBOOST_COMMERCIAL_MODE="live";
  assert.equal((await f.pay()).status,403);assert.equal(f.calls.filter(x=>x.method==="POST").length,0);
 }finally{await f.db.exec("reset role");process.env.WARBOOST_COMMERCIAL_MODE="test";await f.close()}
});
test("account UI calls the real routed TEST adapter, handles SCA then downloads owned PDF without rendering client secret",async()=>{
 const f=await make({sca:true});try{
  class Node{
   constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this._text=""}
   set textContent(s){this._text=String(s)}get textContent(){return this._text+this.children.map(n=>n.textContent||"").join("")}
   append(...nodes){this.children.push(...nodes)}replaceChildren(){this.children=[];this._text=""}
   setAttribute(k,v){this[k]=v}
  }
  const doc={createElement(t){return new Node(t,doc)},createTextNode(t){const n=new Node("#text",doc);n.textContent=t;return n},
   defaultView:{confirm:()=>true}};
  const host=new Node("section",doc);let downloads=0,authenticated=false;
  const {createLaunchCandidateUi}=await import("../lib/launch-candidate-ui.js");
  const ui=createLaunchCandidateUi({host,getSession:()=>({user:f.user}),getLocale:()=>"fr",
   authenticate:async secret=>{assert(secret);authenticated=true;[...f.intents.values()][0].status="requires_confirmation"},
   request:async(action,input,method="POST")=>{
    const r=await f.request(action,input||{},f.user,["GET","PDF"].includes(method)?"GET":"POST");
    if(r.status!==200)throw Error("FIXTURE_ROUTE_FAILED");if(method==="PDF")downloads++;return r.data;
   }});
  const all=n=>[n,...n.children.flatMap(all)],button=prefix=>all(host).find(n=>n.tag==="button"&&n.textContent.startsWith(prefix));
  ui.sync();await button("Ouvrir").onclick();
  await button("Autoriser le paiement").onclick();assert(authenticated);
  assert.match(host.textContent,/Paiement Stripe TEST confirmé/);
  assert(!host.textContent.includes("fixture_client_secret"));
  await button("Vérifier le paiement et télécharger").onclick();assert.equal(downloads,1);
  assert.equal(f.calls.filter(x=>x.method==="POST"&&x.path==="payment_intents").length,1);
 }finally{await f.close()}
});
test("fiscal rollover uses Europe/Paris rather than the UTC year at the year boundary",async()=>{
 const {evaluateLaunchTax}=await import("../lib/launch-tax-policy.js");
 const now=Date.parse("2026-12-31T23:30:00Z");
 const ctx={country:"FR",now,profile:{year:2027,franchise_fr:true,ledger_complete:true,
  ledger_reviewed_at:new Date(now).toISOString(),fr_previous:0,fr_current:0,eu_previous:0,eu_current:0},
  evidence:{country:"FR",issuer_country:"FR",billing_country:"FR",network_country:"FR",
   territory:qualifyLaunchTerritory({line1:"1 voie fictive",city:"Ville TEST",postal_code:"75001",country:"FR"},now),
   territory_address_digest:qualifyLaunchTerritory({line1:"1 voie fictive",city:"Ville TEST",postal_code:"75001",country:"FR"},now).address_digest,
   audit_id:crypto.randomUUID(),
   verified_by:"stripe-card+vercel-edge",territory_verified:true,valid_until:new Date(now+60000).toISOString()},
  reserved:{fr:0,eu:0}};
 assert.equal(evaluateLaunchTax(ctx).tax_year,2027);
 ctx.profile.year=2026;assert.equal(evaluateLaunchTax(ctx).eligible,false);
});
test("effective PRO preserves beta and historic subscriptions; candidate grant is additive and never reaches another account",async()=>{
 const legacyRows={},f=await make({legacyRows});try{
  await f.pay();const {entitlementForUser}=await import("../lib/pro-access.js");
  const beta={user_id:f.user.id,grant_type:"beta",starts_at:"2026-01-01T00:00:00Z",expires_at:null,revoked_at:null};
  legacyRows.warboost_pro_grants=[beta];
  let r=await entitlementForUser(f.user,{beta:{allowed:false}});assert.equal(r.tier,"BETA_FREE");assert.equal(r.source,"beta");
  const sub={user_id:f.user.id,status:"active",plan:"pro",livemode:false,
   stripe_price_id:"price_fixture",stripe_product_id:"prod_fixture",
   current_period_end:new Date(Date.now()+86400000).toISOString()};
  legacyRows.warboost_subscriptions=[sub];
  r=await entitlementForUser(f.user,{beta:{allowed:false}});assert.equal(r.source,"stripe");assert.equal(r.active,true);
  legacyRows.warboost_pro_grants=[];legacyRows.warboost_subscriptions=[];
  r=await entitlementForUser(f.user,{beta:{allowed:false}});assert.equal(r.source,"launch_test");assert.equal(r.billing_test,true);
  r=await entitlementForUser(f.other,{beta:{allowed:false}});assert.equal(r.tier,"FREE");assert.equal(r.active,false);
  assert.equal(beta.revoked_at,null);assert.equal(sub.status,"active");
 }finally{await f.close()}
});
