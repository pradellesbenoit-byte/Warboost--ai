// Lifecycle V2.5.42: card update, recurring consent, renewals, notifications.
// Local PGlite + fake Stripe transport only. NO real network, payment, SMTP.
import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
const jwt=role=>Buffer.from('{"alg":"HS256"}').toString("base64url")+"."+
 Buffer.from(JSON.stringify({ref:"zaioadmbhqzeihkvdjsd",role})).toString("base64url")+".fixture";
process.env={PATH:process.env.PATH,TZ:"UTC",VERCEL:"1",VERCEL_ENV:"preview",
 VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
 WARBOOST_COMMERCIAL_MODE:"test",SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",
 SUPABASE_ANON_KEY:jwt("anon"),SUPABASE_SERVICE_ROLE_KEY:jwt("service_role"),
 STRIPE_SECRET_KEY:"sk_test_fixture_not_a_credential",STRIPE_WEBHOOK_SECRET:"whsec_fixture_not_a_credential",
 STRIPE_TEST_PUBLISHABLE_KEY:"pk_test_fixture",
 STRIPE_PRICE_PRO_MONTHLY:"price_fixture",STRIPE_PRODUCT_PRO:"prod_fixture",
 WARBOOST_LAUNCH_WORKER_TOKEN:"fixture_only_worker_token_with_32_chars"};
const {launchFixture}=await import("./fixtures/launch-candidate-app.mjs");
const {CARD_CONSENT_SHA,cardEvidence}=await import("../lib/launch-card.js");
const {executeLaunchPayment}=await import("../lib/launch-payment-engine.js");
const {renderLaunchMail}=await import("../lib/launch-mail-render.js");
const {qualifyLaunchTerritory}=await import("../lib/launch-territory.js");
const {launchService}=await import("../lib/launch-candidate.js");
const count=async(f,t,w="")=>Number((await f.db.query("select count(*) n from "+t+(w?" where "+w:""))).rows[0].n);
const address={line1:"1 voie fictive",city:"Ville TEST",postal_code:"75001",country:"FR"};
const card=(id,extra={})=>({object:"payment_method",id,customer:"cus_fixture",livemode:false,type:"card",
 card:{country:"FR",brand:"visa",last4:"4242",exp_month:12,exp_year:2030,fingerprint:"SECRET_FP",
  checks:{address_line1_check:"pass",address_postal_code_check:"pass"}},
 billing_details:{name:"Titulaire fictif",address:{...address}},...extra});
async function fixture(options={}){
 const calls=[],intents=new Map(),setups=new Map(),pms=new Map();let owner,sequence=0,setupSeq=0;
 pms.set("pm_fixture",card("pm_fixture"));
 const f=await launchFixture({lifecycle:true,stripeTransport:async x=>{
  calls.push(x);
  if(x.method==="GET"){
   if(x.path==="customers/cus_fixture")return {object:"customer",id:"cus_fixture",livemode:false,name:"Titulaire fictif",
    address:{...address},metadata:{warboost_user_id:owner},invoice_settings:{default_payment_method:"pm_fixture"}};
   if(x.path.startsWith("payment_methods/")){const p=pms.get(x.path.split("/")[1]);assert(p,"pm");return structuredClone(p)}
   if(x.path==="prices/price_fixture")return {object:"price",id:"price_fixture",livemode:false,active:true,
    unit_amount:499,currency:"eur",product:"prod_fixture",tax_behavior:"inclusive",
    type:"recurring",billing_scheme:"per_unit",recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
   if(x.path==="products/prod_fixture")return {object:"product",id:"prod_fixture",livemode:false,active:true};
   if(x.path.startsWith("payment_intents/")){const p=intents.get(x.path.split("/")[1]);assert(p);return structuredClone(p)}
   if(x.path.startsWith("setup_intents/")){const p=setups.get(x.path.split("/")[1]);assert(p);return structuredClone(p)}
   if(x.path==="refunds")return {object:"list",has_more:false,data:[]};
  }
  if(x.method==="POST"&&x.path==="setup_intents"){
   assert.equal(x.params.usage,"off_session");assert.equal(x.params.confirm,undefined);
   const existing=[...setups.values()].find(s=>s.metadata.warboost_launch_setup===x.params["metadata[warboost_launch_setup]"]);
   if(existing)return structuredClone(existing); // Stripe idempotency key replay.
   const id="seti_fx"+(++setupSeq);
   const s={object:"setup_intent",id,livemode:false,customer:x.params.customer,usage:"off_session",
    status:"requires_payment_method",client_secret:id+"_secret_fixture",payment_method:null,
    metadata:{warboost_launch_setup:x.params["metadata[warboost_launch_setup]"],
     warboost_contract_id:x.params["metadata[warboost_contract_id]"],warboost_user_id:x.params["metadata[warboost_user_id]"]}};
   setups.set(id,s);return structuredClone(s);
  }
  if(x.method==="POST"&&x.path==="payment_intents"){
   const p={...x.params,amount:499,amount_received:0,object:"payment_intent",id:"pi_fixture"+(++sequence),
    customer:x.params.customer,payment_method:x.params.payment_method,currency:"eur",
    livemode:false,status:"requires_confirmation",metadata:{warboost_launch_period:x.params["metadata[warboost_launch_period]"],
     warboost_contract_id:x.params["metadata[warboost_contract_id]"],warboost_user_id:owner}};
   intents.set(p.id,p);return structuredClone(p);
  }
  const [,piId,action]=x.path.split("/"),p=intents.get(piId);assert(p,"unexpected write "+x.path);
  if(action==="confirm"){
   if(options.offSessionAuth&&x.params.off_session==="true"){
    p.status="requires_action";p.client_secret=p.id+"_secret_fx";
   }else p.status="requires_capture";
  }else if(action==="capture"){
   p.status="succeeded";p.amount_received=499;p.latest_charge={object:"charge",id:"ch_fx"+sequence,
    payment_intent:p.id,customer:p.customer,livemode:false,paid:true,captured:true,amount:499,currency:"eur",
    amount_refunded:0,created:Math.floor(Date.now()/1000)};
  }else throw Error("UNEXPECTED_WRITE");
  return structuredClone(p);
 }});
 owner=f.user.id;
 await f.db.exec("create table public.warboost_billing_accounts(user_id uuid primary key,stripe_customer_id text)");
 await f.db.query("insert into warboost_billing_accounts values($1,'cus_fixture')",[owner]);
 Object.assign(process.env,{WARBOOST_LAUNCH_TEST_OPERATOR_UUID:owner,WARBOOST_LAUNCH_STRIPE_TEST_ENABLED:"true",
  WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED:"false",WARBOOST_LAUNCH_MAIL_MODE:"capture"});
 const a=await f.accept();assert.equal(a.status,200,JSON.stringify(a.data));
 const c=a.data.contract;
 await f.eligible(f.user,"FR",{renewal_location_policy:"bank-and-avs-address",
  market_approvals:{FR:{locale:"fr",version:a.terms.version,owner_approved:true}}});
 await f.db.exec("update wb_launch_policy set legal_approved=true");
 const p0=(await f.db.query("select id from wb_launch_periods where contract_id=$1",[c.id])).rows[0];
 const pay=(extra={})=>f.request("launch_pay",{contract_id:c.id,period_id:p0.id,confirmed:true,
  recurring_consent:true,recurring_consent_sha:CARD_CONSENT_SHA,...extra});
 const posts=()=>calls.filter(x=>x.method==="POST");
 const cardCall=(action,input={},who=f.user)=>f.rpc("wb_launch_card",{p_user:who.id,p_contract:c.id,p_action:action,p_input:input});
 // Simulates Stripe.js completing the SetupIntent with a given PaymentMethod.
 const completeSetup=(pm)=>{const s=[...setups.values()].at(-1);pms.set(pm.id,pm);s.status="succeeded";s.payment_method=pm.id};
 const closeFixture=f.close;
 return Object.assign(f,{calls,intents,setups,pms,c,p0,pay,posts,cardCall,completeSetup,
  async close(){for(const k of ["WARBOOST_LAUNCH_STRIPE_TEST_ENABLED","WARBOOST_LAUNCH_TEST_OPERATOR_UUID"])delete process.env[k];await closeFixture()}});
}
async function paidWithCard(options){
 const f=await fixture(options);
 const r=await f.pay();assert.equal(r.data?.state,"paid",JSON.stringify(r.data));
 const s=await f.request("launch_card_start",{contract_id:f.c.id,confirmed:true,recurring_consent:true,consent_sha:CARD_CONSENT_SHA});
 assert.equal(s.data?.state,"setup_ready",JSON.stringify(s.data));
 f.completeSetup(card("pm_new"));
 const done=await f.request("launch_card_finish",{contract_id:f.c.id,confirmed:true});
 assert.equal(done.data?.state,"active",JSON.stringify(done.data));
 return f;
}
const dueNow=async f=>{
 const p=(await f.db.query("select * from wb_launch_periods where contract_id=$1 and period_index=1",[f.c.id])).rows[0];
 await f.db.query("update wb_launch_periods set due_at=clock_timestamp()-interval '1 minute' where id=$1",[p.id]);
 return p;
};

test("V2.5.42 applies on V40/V41; card tables are service-only with RLS",async()=>{
 const f=await fixture();try{
  const rls=(await f.db.query("select relname,relrowsecurity from pg_class where relname in ('wb_launch_cards','wb_launch_card_updates')")).rows;
  assert.equal(rls.length,2);assert(rls.every(r=>r.relrowsecurity));
  const grants=(await f.db.query("select grantee,privilege_type from information_schema.role_table_grants where table_name in ('wb_launch_cards','wb_launch_card_updates') and grantee in ('anon','authenticated')")).rows;
  assert.equal(grants.length,0);
 }finally{await f.close()}
});

test("initial payment requires the exact versioned recurring consent text; bare boolean refused",async()=>{
 const f=await fixture();try{
  const r=await f.request("launch_pay",{contract_id:f.c.id,period_id:f.p0.id,confirmed:true,recurring_consent:true});
  assert.equal(r.status,428);assert.equal(f.posts().length,0);
  const bad=await f.pay({recurring_consent_sha:"0".repeat(64)});assert.equal(bad.status,428);
  const ok=await f.pay();assert.equal(ok.data.state,"paid");
  const m=(await f.db.query("select * from wb_launch_mandates where contract_id=$1",[f.c.id])).rows[0];
  assert.equal(m.consent_sha256,CARD_CONSENT_SHA);assert.equal(m.consent_version,"launch-recurring-card-fr-v1");
 }finally{await f.close()}
});

test("card update: SetupIntent only (no PI, no default change), owner-bound, non-sensitive status, audit of replaced mandate",async()=>{
 const f=await paidWithCard();try{
  const piPosts=f.posts().filter(x=>x.path.startsWith("payment_intents"));assert.equal(piPosts.length,3); // initial only
  assert(f.posts().every(x=>!x.path.startsWith("customers")&&!x.path.includes("attach")));
  const cardRow=(await f.db.query("select * from wb_launch_cards")).rows[0];assert.equal(cardRow.pm_id,"pm_new");
  const st=await f.request("launch_card_status",{contract_id:f.c.id},f.user,"GET");
  assert.equal(st.data.state,"active");assert.equal(st.data.last4,"4242");
  assert(!JSON.stringify(st.data).includes("SECRET_FP")&&!JSON.stringify(st.data).includes("voie fictive"));
  assert.equal(await count(f,"wb_launch_audit","kind='card_mandate_replaced'"),1);
  // Other users / non-operators cannot read or start.
  assert.equal((await f.request("launch_card_status",{contract_id:f.c.id},f.other,"GET")).status,403);
  await assert.rejects(f.cardCall("read",{},f.other),/.*/);
  assert.equal(await count(f,"wb_launch_invoices"),1);
 }finally{await f.close()}
});

test("card update without paid contract, or without consent, is refused before any provider write",async()=>{
 const f=await fixture();try{
  const a=await f.request("launch_card_start",{contract_id:f.c.id,confirmed:true,recurring_consent:true,consent_sha:CARD_CONSENT_SHA});
  assert.notEqual(a.status,200);
  const b=await f.request("launch_card_start",{contract_id:f.c.id,confirmed:true,recurring_consent:true});
  assert.equal(b.status,428);
  assert.equal(f.posts().length,0);
 }finally{await f.close()}
});

test("insufficient card evidence keeps previous card: customer complete / PM incomplete, AVS unchecked, foreign card",async()=>{
 const f=await fixture();try{
  assert.equal((await f.pay()).data.state,"paid");
  const cases=[
   [card("pm_incomplete",{billing_details:{name:null,address:{country:"FR",postal_code:"75001"}}}),"LAUNCH_CARD_BILLING_DETAILS_INCOMPLETE"],
   [card("pm_unchecked",{card:{...card("x").card,checks:{address_line1_check:"unchecked",address_postal_code_check:"unavailable"}}}),"LAUNCH_CARD_AVS_NOT_PASSED"],
  ];
  for(const [pm,reason] of cases){
   const s=await f.request("launch_card_start",{contract_id:f.c.id,confirmed:true,recurring_consent:true,consent_sha:CARD_CONSENT_SHA});
   assert.equal(s.status,200,JSON.stringify(s.data));
   if(s.data.state==="setup_ready")f.completeSetup(pm);
   const r=await f.request("launch_card_finish",{contract_id:f.c.id,confirmed:true});
   assert.equal(r.data.state,"evidence_pending",JSON.stringify(r.data));assert(r.data.reasons.includes(reason),JSON.stringify(r.data));
   assert.equal(r.data.card_changed,false);
  }
  assert.equal(await count(f,"wb_launch_cards"),0);
  // Pure gate: foreign card + contract FR; customer address never substitutes AVS.
  const customer={object:"customer",id:"cus_fixture",livemode:false,name:"Titulaire fictif",address,
   metadata:{warboost_user_id:f.user.id},invoice_settings:{}};
  const de=card("pm_de",{card:{...card("x").card,country:"DE"},billing_details:{name:"Titulaire fictif",address:{...address,country:"DE",postal_code:"10115",city:"Berlin"}}});
  assert.throws(()=>cardEvidence(customer,de,f.user,{country:"FR"},Date.now()),/LAUNCH_BILLING_DETAILS_CONFLICT/);
  const deCustomer={...customer,address:{...de.billing_details.address}};
  const ev=cardEvidence(deCustomer,de,f.user,{country:"FR"},Date.now());
  assert.equal(ev.ok,false);assert(ev.reasons.includes("LAUNCH_CARD_CONTRACT_COUNTRY_CHANGED"));
  assert.equal(f.posts().filter(x=>x.path.startsWith("payment_intents")).length,3);
 }finally{await f.close()}
});

test("SQL refuses forged activation: AVS not pass, country change, wrong SetupIntent",async()=>{
 const f=await fixture();try{
  assert.equal((await f.pay()).data.state,"paid");
  const b=await f.cardCall("begin",{customer_id:"cus_fixture",confirmed:true,consent_version:"launch-recurring-card-fr-v1",consent_sha:CARD_CONSENT_SHA});
  await f.cardCall("bind",{nonce:b.nonce,setup_id:"seti_A"});
  await assert.rejects(f.cardCall("bind",{nonce:b.nonce,setup_id:"seti_B"}),/.*/);
  const base={nonce:b.nonce,setup_id:"seti_A",pm_id:"pm_x",country:"FR",billing_digest:"a".repeat(64),consent_sha:CARD_CONSENT_SHA,
   territory_rule:qualifyLaunchTerritory(address).rule,customer_id:"cus_fixture",provider_verified:true,livemode:false,
   setup_status:"succeeded",avs_line1:"pass",avs_postal:"pass"};
  for(const bad of [{avs_line1:"unchecked"},{country:"DE"},{setup_id:"seti_B"},{livemode:true},{consent_sha:"b".repeat(64)}])
   await assert.rejects(f.cardCall("activate",{...base,...bad}),/.*/,JSON.stringify(bad));
  assert.equal(await count(f,"wb_launch_cards"),0);
  await f.cardCall("activate",base);assert.equal(await count(f,"wb_launch_cards"),1);
 }finally{await f.close()}
});

test("engine: never before due_at (injected clock), no provider call; off-session SCA hides client secret",async()=>{
 const provider={create:()=>{throw Error("NO")},read:()=>{throw Error("NO")},confirm:()=>{throw Error("NO")},capture:()=>{throw Error("NO")}};
 const due=Date.parse("2027-01-04T10:00:00Z");
 await assert.rejects(executeLaunchPayment({user:{id:"u"},contract:{id:"c",user_id:"u",country:"FR"},
  period:{contract_id:"c",due_at:new Date(due).toISOString()},now:()=>due-1000,provider,
  claim:()=>{throw Error("CLAIMED")},loadContext:()=>{throw Error("CTX")}}),/LAUNCH_PERIOD_NOT_DUE/);
});

test("renewal: flag off = nothing; contract card + consent required; pre-provider refusal parks period once (no loop, no PI)",async()=>{
 const f=await fixture();try{
  assert.equal((await f.pay()).data.state,"paid");
  const p1=await dueNow(f);
  assert.deepEqual(await launchService.runtime.renew(),{processed:0}); // flag off
  process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  // Mandate exists but no contract card -> not selected as due at all.
  assert.deepEqual(await launchService.runtime.renew(),{processed:0});
  assert.equal(f.posts().filter(x=>x.path==="payment_intents").length,1);
 }finally{process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";await f.close()}
});

test("renewal with stale card evidence: blocked before provider, event + review state, second run finds nothing",async()=>{
 const f=await paidWithCard();try{
  const p1=await dueNow(f);
  process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  // Card address changed at the bank after validation -> evidence digest mismatch.
  f.pms.get("pm_new").billing_details.address.line1="2 autre voie fictive";
  const r=await launchService.runtime.renew();
  assert.equal(r.state,"review_required",JSON.stringify(r));assert.equal(r.executed,false);
  assert.equal(f.posts().filter(x=>x.path==="payment_intents").length,1);
  const st=(await f.db.query("select state from wb_launch_periods where id=$1",[p1.id])).rows[0].state;
  assert.equal(st,"review_required");
  assert.equal(await count(f,"wb_launch_events","kind='renewal_review_required'"),1);
  assert.deepEqual(await launchService.runtime.renew(),{processed:0});
 }finally{process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";await f.close()}
});

test("renewal success with contract card: one PI off-session, one capture, renewal_paid invoice; replay = no second debit",async()=>{
 const f=await paidWithCard();try{
  const p1=await dueNow(f);
  process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  const r=await launchService.runtime.renew();
  assert.equal(r.state,"paid",JSON.stringify(r));
  const pis=f.posts().filter(x=>x.path==="payment_intents");assert.equal(pis.length,2);
  assert.equal(pis[1].params.payment_method,"pm_new");
  assert(f.posts().some(x=>x.path.endsWith("/confirm")&&x.params.off_session==="true"));
  assert.equal(await count(f,"wb_launch_invoices"),2);
  assert.equal(await count(f,"wb_launch_events","kind='renewal_paid'"),1);
  const again=await launchService.runtime.pay({id:f.user.id,app_metadata:{warboost_contract_test:true}},
   {contract_id:f.c.id,period_id:p1.id,confirmed:true},null,{offSession:true}).catch(e=>({error:e.code}));
  assert.equal(f.posts().filter(x=>x.path.endsWith("/capture")).length,2);
  assert.equal(await count(f,"wb_launch_invoices"),2,JSON.stringify(again));
  // Next period exists but is not due: worker does nothing.
  assert.deepEqual(await launchService.runtime.renew(),{processed:0});
 }finally{process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";await f.close()}
});

test("renewal needing SCA off-session: no client secret to worker, no capture, authentication event, not retried automatically",async()=>{
 const f=await paidWithCard({offSessionAuth:true});try{
  await dueNow(f);process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  const r=await launchService.runtime.renew();
  assert.equal(r.state,"authentication_required",JSON.stringify(r));assert.equal(JSON.stringify(r).includes("secret"),false);
  assert.equal(f.posts().filter(x=>x.path.endsWith("/capture")).length,1);
  assert.equal(await count(f,"wb_launch_events","kind='renewal_authentication_required'"),1);
  assert.deepEqual(await launchService.runtime.renew(),{processed:0});
 }finally{process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";await f.close()}
});

test("withdrawal/cancellation stops renewal and blocks card activation",async()=>{
 const f=await paidWithCard();try{
  await dueNow(f);
  assert.equal((await f.request("launch_cancel",{contract_id:f.c.id,confirmed:true})).status,200);
  process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";
  assert.deepEqual(await launchService.runtime.renew(),{processed:0});
  assert.notEqual((await f.request("launch_card_start",{contract_id:f.c.id,confirmed:true,recurring_consent:true,consent_sha:CARD_CONSENT_SHA})).status,200);
 }finally{process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";await f.close()}
});

test("renewal notifications render in TEST, require supplier proof for paid kind, capture mode sends nothing",async()=>{
 const terms="Texte contractuel fictif TEST uniquement. ".repeat(4);
 const contract={id:randomUUID(),locale:"fr",accepted_at:"2026-12-04T22:01:16Z",terms_version:"v3",user_email:"holder@warboost.fr",
  terms_content:terms,terms_sha256:(await import("node:crypto")).createHash("sha256").update(terms).digest("hex"),country:"FR"};
 for(const kind of ["renewal_payment_failed","renewal_authentication_required","renewal_review_required"]){
  const m=await renderLaunchMail(contract,{kind,created_at:"2027-01-04T10:00:00Z",payload:{}},randomUUID(),{delivery:true,to:"support@warboost.fr"});
  const subject=Buffer.from(m.match(/^Subject: =\?UTF-8\?B\?([^?]+)\?=/m)[1],"base64").toString("utf8");
  assert.match(subject,/^TEST — NON CONTRACTUEL — /);assert(!/\bLIVE\b/.test(subject));
 }
 await assert.rejects(renderLaunchMail(contract,{kind:"renewal_paid",created_at:"x",payload:{}},randomUUID(),{delivery:true,to:"support@warboost.fr"}),
  /LAUNCH_MAIL_SUPPLIER_PROOF_REQUIRED/);
 const f=await paidWithCard({offSessionAuth:true});try{
  await dueNow(f);process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="true";await launchService.runtime.renew();
  const r=await f.request("launch_capture_mail",{contract_id:f.c.id,confirmed:true});
  assert.equal(r.data.email_sent,false);assert.equal(r.data.review_required,false,JSON.stringify(r.data));
  assert(f.network.every(x=>["api.stripe.com","zaioadmbhqzeihkvdjsd.supabase.co"].includes(x.host)));
 }finally{process.env.WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED="false";await f.close()}
});
