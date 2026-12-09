// Real isolated PostgreSQL (PGlite), real /api/pro handler, mocked HTTP only.
// No real environment values, production DB, Stripe request, email or payment.
import {test,before,after} from "node:test";
import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {createHash,randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {createTestContractService,CONTRACT_LOCALES,validateTestTerms,verifyTestOrder} from "../lib/test-contracts.js";
import {evaluateTestPrecharge} from "../lib/test-precharge.js";
import {prepareTestSubscriptionInvoice} from "../lib/test-subscription-invoice.js";
import {createPortalForUser,subscriptionActive,createCheckoutForUser} from "../lib/commercial-pro.js";
import {commercialConfig} from "../lib/stripe-test.js";
import handler from "../api/pro.js";

const A="10000000-0000-4000-8000-000000000001",B="10000000-0000-4000-8000-000000000002";
const h=s=>createHash("sha256").update(s).digest("hex"),oldEnv={...process.env},oldFetch=globalThis.fetch;
let pg,service,contract,order,withdrawal,challenge,failNetwork=false,providerMode=false;
const calls=[];
const doc=locale=>({version:"synthetic-test-v1",locale,approved_test:true,
  content:`SYNTHETIC TEST ONLY; NOT A COMMERCIAL OFFER. ${locale}. `.repeat(6)});
const price={id:"price_synthetic",object:"price",active:true,livemode:false,product:"prod_synthetic",
  unit_amount:499,currency:"eur",tax_behavior:"inclusive",type:"recurring",billing_scheme:"per_unit",
  recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
const product={id:"prod_synthetic",object:"product",active:true,livemode:false,tax_code:"txcd_10105001"};
function invoice(){
  return {id:"in_synthetic",object:"invoice",livemode:false,status:"paid",customer:"cus_synthetic",
    subscription:"sub_synthetic",currency:"eur",total:499,amount_paid:499,created:Math.floor(Date.now()/1000)+1,
    lines:{has_more:false,data:[{quantity:1,amount:499,price}]}};
}
const account={user_id:A,stripe_customer_id:"cus_synthetic"};
const sub={user_id:A,stripe_subscription_id:"sub_synthetic",livemode:false};
const fixtureEvidence=()=>({
  policy:{id:"policy",mode:"test",status:"reviewed_test",country:"FR",tax_regime:"FR_FRANCHISE_CONFIRMED",price_id:price.id,review_sha256:h("synthetic-review")},
  evidence:{id:"evidence",user_id:A,mode:"test",phase:"initial",policy_id:"policy",revoked:false,
    verified_at:"2026-12-01T10:00:00Z",valid_until:"2026-12-01T11:00:00Z",
    subject_reference:"contract",country:"FR",tax_regime:"FR_FRANCHISE_CONFIRMED",total:499,currency:"eur",price_id:price.id,
    sources:[{kind:"verified_billing_address",country:"FR",independent_origin:"synthetic-address-provider",reference_sha256:h("address")},
      {kind:"payment_issuer_country",country:"FR",independent_origin:"synthetic-issuer-provider",reference_sha256:h("issuer")}]},
  userId:A,phase:"initial",now:Date.parse("2026-12-01T10:30:00Z")
});
async function rpc(name,args){
  const keys=Object.keys(args);
  return (await pg.query(`select public.${name}(${keys.map((k,i)=>`${k} => $${i+1}`).join(",")}) result`,Object.values(args))).rows[0].result;
}
async function db(path){
  const u=new URL("https://fixture.invalid/"+path),table=u.pathname.slice(1);
  assert.match(table,/^warboost_[a-z_]+$/);
  const params=[],where=[];
  for(const [k,v] of u.searchParams){
    if(["select","limit","order"].includes(k))continue;
    assert.match(k,/^[a-z_]+$/);assert.ok(v.startsWith("eq."));
    params.push(v.slice(3));where.push(`${k}=$${params.length}`);
  }
  const limit=Number(u.searchParams.get("limit")||100);
  assert.ok(Number.isSafeInteger(limit)&&limit>0&&limit<=100);
  return (await pg.query(`select * from ${table}${where.length?" where "+where.join(" and "):""} limit ${limit}`,params)).rows;
}
async function http(action,{id=A,method="POST",body={},query={}}={}){
  const url=new URL("https://warboost.test/api/pro");
  for(const [key,value] of Object.entries({...query,...(method==="GET"?{action}:{})}))url.searchParams.set(key,String(value));
  const headers=id?{authorization:`Bearer ${id}`}:{};
  const options={method,headers};
  if(method==="POST"){
    headers["content-type"]="application/json";
    options.body=JSON.stringify({action,...body});
  }
  const response=await handler.fetch(new Request(url,options));
  return {code:response.status,data:await response.json(),headers:response.headers};
}
before(async()=>{
  // Replace the complete process environment to ensure no real secret can be used.
  process.env={PATH:oldEnv.PATH,WARBOOST_COMMERCIAL_MODE:"test",WARBOOST_TEST_CONTRACTS_ENABLED:"true",
    WARBOOST_TEST_MANAGED_PAYMENTS_ENABLED:"true",WARBOOST_TEST_BILLING_PREFLIGHT_ENABLED:"true",
    WARBOOST_TEST_APPROVED_BILLING_COUNTRIES:"FR",
    SUPABASE_URL:"https://fixture.invalid",SUPABASE_ANON_KEY:"synthetic",SUPABASE_SERVICE_ROLE_KEY:"synthetic",
    STRIPE_SECRET_KEY:"sk_test_synthetic_not_a_key",STRIPE_WEBHOOK_SECRET:"synthetic",
    STRIPE_PRICE_PRO_MONTHLY:price.id,STRIPE_PRODUCT_PRO:product.id,WARBOOST_APP_URL:"https://warboost.example"};
  pg=new PGlite();
  await pg.exec(`create schema auth;create role anon;create role authenticated;create role service_role bypassrls;
    create table auth.users(id uuid primary key);
    create table warboost_billing_accounts(user_id uuid primary key,stripe_customer_id text);
    create table warboost_subscriptions(user_id uuid primary key,stripe_subscription_id text,livemode boolean);`);
  await pg.query("insert into auth.users values($1),($2)",[A,B]);
  await pg.query("insert into warboost_billing_accounts values($1,'cus_synthetic')",[A]);
  await pg.query("insert into warboost_subscriptions values($1,'sub_synthetic',false)",[A]);
  await pg.exec(await readFile("supabase/migration_v2_5_34_test_contracts.sql","utf8"));
  for(const locale of CONTRACT_LOCALES){
    const t=doc(locale);
    await pg.query("insert into warboost_test_terms(version,locale,content,sha256,approved_test) values($1,$2,$3,$4,true)",[t.version,locale,t.content,h(t.content)]);
  }
  service=createTestContractService({db,rpc,row:async(table,col,id)=>(await db(`${table}?${col}=eq.${id}`))[0],
    provider:async()=>invoice()});
  globalThis.fetch=async(url,options={})=>{
    const u=new URL(url);calls.push({path:u.pathname,method:options.method||"GET"});
    if(failNetwork)throw Error("synthetic network unavailable");
    if(u.origin==="https://fixture.invalid"){
      if(u.pathname==="/auth/v1/user"){
        const id=options.headers.authorization.replace("Bearer ","");
        return Response.json([A,B].includes(id)?{id}:{},{status:[A,B].includes(id)?200:401});
      }
      try{
        if(u.pathname.startsWith("/rest/v1/rpc/")){
          return Response.json(await rpc(u.pathname.split("/").at(-1),JSON.parse(options.body)));
        }
        return Response.json(await db(u.pathname.replace("/rest/v1/","")+u.search));
      }catch(e){return Response.json({code:e.code||"XX000"},{status:503});}
    }
    assert.equal(u.origin,"https://api.stripe.com","NO EXTERNAL NETWORK");
    assert.equal(options.method||"GET",u.pathname==="/v1/billing_portal/sessions"?"POST":"GET","no financial mutation");
    if(u.pathname.startsWith("/v1/invoices/"))return Response.json({...invoice(),livemode:providerMode});
    if(u.pathname.startsWith("/v1/prices/"))return Response.json(price);
    if(u.pathname.startsWith("/v1/products/"))return Response.json(product);
    if(u.pathname==="/v1/billing_portal/sessions")return Response.json({livemode:providerMode,url:"https://billing.stripe.com/p/session_synthetic"});
    throw Error("UNEXPECTED_PROVIDER_REQUEST");
  };
});
after(async()=>{globalThis.fetch=oldFetch;process.env=oldEnv;await pg?.close();});

test("migration denies browser tables/RPCs; terms/contracts/events append-only",async()=>{
  for(const role of ["anon","authenticated"]){
    const r=(await pg.query(`select has_function_privilege('${role}','warboost_test_contract_action(uuid,text,jsonb)','EXECUTE') rpc,
      has_table_privilege('${role}','warboost_test_contracts','SELECT') reads,
      has_table_privilege('${role}','warboost_test_contract_events','INSERT') writes`)).rows[0];
    assert.deepEqual(r,{rpc:false,reads:false,writes:false});
  }
  await assert.rejects(pg.exec("update warboost_test_terms set content='tamper'"),/TEST_CONTRACT_IMMUTABLE|check constraint/);
  await assert.rejects(pg.exec("delete from warboost_test_terms"),/TEST_CONTRACT_IMMUTABLE/);
});
for(const locale of CONTRACT_LOCALES)test(`${locale}: reviewed immutable terms accepted through actual /api/pro; no payment or delivery claim`,async()=>{
  const t=doc(locale);
  const res=await http("contract_test_accept",{body:{confirmed:true,request_id:randomUUID(),version:t.version,locale,sha256:h(t.content)}});
  assert.equal(res.code,200,JSON.stringify(res));assert.equal(res.data.order_confirmed,false);assert.equal(res.data.delivery_confirmed,false);
  if(locale==="fr")contract=res.data.contract_id;
});
test("actual handler rejects anonymous/expired sessions and flag-off/LIVE",async()=>{
  assert.equal((await http("contract_test",{method:"GET",id:null})).code,401);
  assert.equal((await http("contract_test",{method:"GET",id:"expired"})).code,401);
  process.env.WARBOOST_TEST_CONTRACTS_ENABLED="false";
  assert.equal((await http("contract_test",{method:"GET"})).code,403);
  process.env.WARBOOST_TEST_CONTRACTS_ENABLED="true";process.env.WARBOOST_COMMERCIAL_MODE="live";
  assert.equal((await http("contract_test",{method:"GET"})).code,403);
  assert.equal(commercialConfig().activation_requirements.live.unsupported_country_block_confirmed,false);
  assert.equal(commercialConfig().activation_requirements.live.portal_address_updates_disabled,false);
  assert.equal(commercialConfig().live_payments_enabled,false);
  process.env.WARBOOST_COMMERCIAL_MODE="test";
});
test("acceptance hash/version, explicit confirmation and idempotency cannot be substituted",async()=>{
  const t=doc("fr"),request_id=randomUUID(),input={confirmed:true,request_id,version:t.version,locale:"fr",sha256:h(t.content)};
  const a=await service.accept({id:A},input),b=await service.accept({id:A},input);
  assert.equal(a.contract_id,b.contract_id);assert.equal(b.duplicate,true);
  await assert.rejects(service.accept({id:A},{...input,confirmed:false}),{code:"CONTRACT_ACCEPTANCE_REQUIRED"});
  await assert.rejects(service.accept({id:A},{...input,sha256:h("tamper")}),{code:"CONTRACT_TERMS_CHANGED"});
  await assert.rejects(service.accept({id:A},{...input,locale:"ja",sha256:h(doc("ja").content)}),/IDEMPOTENCY_CONTENT_CONFLICT/);
  assert.throws(()=>validateTestTerms({...t,sha256:h(t.content),approved_test:false},"fr"),{code:"TEST_TERMS_NOT_REVIEWED"});
});
test("missing draft locale/unknown locale never falls back to French",async()=>{
  assert.equal((await http("contract_test",{method:"GET",query:{locale:"xx"}})).code,400);
  const list=await http("contract_test",{method:"GET",query:{locale:"ja"}});
  assert.equal(list.code,200);assert.equal(list.data.offer.locale,"ja");
});
test("cross-account document and order rejected before Stripe read",async()=>{
  const n=calls.length;
  await assert.rejects(service.document({id:B},{contract_id:contract}),/CONTRACT_NOT_FOUND/);
  await assert.rejects(service.confirmOrder({id:B},{contract_id:contract,invoice_id:"in_synthetic"}),/CONTRACT_NOT_FOUND/);
  assert.equal(calls.length,n);
});
test("actual handler binds order from linked TEST invoice; draft or wrong amount/customer/price rejected",async()=>{
  const n=calls.length;
  for(const patch of [{status:"draft",amount_paid:0},{livemode:true},{total:599},{customer:"cus_other"},{currency:"usd"},
    {subscription:"sub_other"},{lines:{has_more:true,data:invoice().lines.data}},
    {lines:{has_more:false,data:[{quantity:1,amount:499,price:{...price,tax_behavior:"exclusive"}}]}}]){
    assert.throws(()=>verifyTestOrder({...invoice(),...patch},sub,account),{code:"TEST_ORDER_NOT_VERIFIED"});
  }
  assert.equal(calls.length,n);
  const out=await http("contract_test_confirm_order",{body:{contract_id:contract,invoice_id:"in_synthetic"}});
  assert.equal(out.code,200,JSON.stringify(out));order=out.data.order;
  assert.equal(out.data.delivery_confirmed,false);
  const again=await http("contract_test_confirm_order",{body:{contract_id:contract,invoice_id:"in_synthetic"}});
  assert.equal(again.data.order.id,order.id);
  providerMode=true;
  assert.equal((await http("contract_test_confirm_order",{body:{contract_id:contract,invoice_id:"in_synthetic"}})).code,503);
  providerMode=false;
});
test("order cannot be backfilled before acceptance or reused by another contract",async()=>{
  const other=(await service.accept({id:A},{confirmed:true,request_id:randomUUID(),version:doc("fr").version,locale:"fr",sha256:h(doc("fr").content)})).contract_id;
  await assert.rejects(rpc("warboost_test_contract_action",{p_user_id:A,p_action:"order",p_input:{
    contract_id:other,invoice_id:"in_old",subscription_id:"sub_synthetic",customer_id:"cus_synthetic",livemode:false,total:499,currency:"eur",provider_created:1}}),/ORDER_PREDATES_ACCEPTANCE/);
  await assert.rejects(service.confirmOrder({id:A},{contract_id:other,invoice_id:"in_synthetic"}),/duplicate key/);
});
test("two-step withdrawal requires correct unexpired challenge, confirmation and owning account",async()=>{
  const preview=await http("contract_test_withdraw_preview",{body:{contract_id:contract}});
  assert.equal(preview.code,200);challenge=preview.data.confirmation_token;
  assert.equal(preview.data.free,true);assert.ok(Date.parse(preview.data.expires_at));
  assert.equal((await http("contract_test_withdraw",{body:{contract_id:contract,confirmation_token:challenge}})).code,428);
  await assert.rejects(service.withdraw({id:B},{contract_id:contract,confirmation_token:challenge,confirmed:true}),/CONTRACT_NOT_FOUND/);
  await assert.rejects(service.withdraw({id:A},{contract_id:contract,confirmation_token:randomUUID(),confirmed:true}),/WITHDRAWAL_CONFIRMATION_INVALID/);
});
test("concurrent confirmed withdrawals produce one server-timestamped receipt; no refund/send/cancellation fabricated",async()=>{
  const input={contract_id:contract,confirmation_token:challenge,confirmed:true};
  const results=await Promise.all([service.withdraw({id:A},input),service.withdraw({id:A},input)]);
  withdrawal=results[0].receipt;
  assert.equal(results[1].receipt.id,withdrawal.id);assert.ok(Date.parse(withdrawal.created_at));
  assert.equal(results[0].refunded,false);assert.equal(results[0].email_sent,false);
  assert.equal(withdrawal.payload.cancellation_status,"not_executed");
  assert.equal(withdrawal.payload.refund_status,"pending_manual_test_review");
  assert.equal((await pg.query("select count(*)::int n from warboost_test_contract_events where kind='withdrawal'")).rows[0].n,1);
  await assert.rejects(pg.exec("update warboost_test_contract_events set payload='{}'"),/TEST_CONTRACT_IMMUTABLE/);
});
test("expired confirmation cannot create a withdrawal and retry after receipt expiry cannot duplicate it",async()=>{
  const second=(await service.accept({id:A},{confirmed:true,request_id:randomUUID(),version:doc("fr").version,locale:"fr",sha256:h(doc("fr").content)})).contract_id;
  await rpc("warboost_test_contract_action",{p_user_id:A,p_action:"order",p_input:{
    contract_id:second,invoice_id:"in_second",subscription_id:"sub_synthetic",customer_id:"cus_synthetic",
    livemode:false,total:499,currency:"eur",provider_created:Math.floor(Date.now()/1000)+1}});
  const preview=await service.previewWithdrawal({id:A},{contract_id:second});
  await pg.query("update warboost_test_withdrawal_challenges set expires_at=now()-interval '1 minute' where contract_id=$1",[second]);
  await assert.rejects(service.withdraw({id:A},{contract_id:second,confirmed:true,confirmation_token:preview.confirmation_token}),/WITHDRAWAL_CONFIRMATION_EXPIRED/);
  await pg.query("update warboost_test_withdrawal_challenges set expires_at=now()-interval '1 minute' where contract_id=$1",[contract]);
  const again=await service.withdraw({id:A},{contract_id:contract,confirmed:true,confirmation_token:challenge});
  assert.equal(again.receipt.id,withdrawal.id);
});
test("possible extended right beyond 14 days is recorded for legal review, not automatically denied",async()=>{
  // Historical fixtures inserted before append-only protections would normally
  // be imported administratively; a separate contract simulates that history.
  const c=randomUUID(),t=doc("fr");
  await pg.query(`insert into warboost_test_contracts(id,user_id,request_id,terms_version,locale,terms_sha256,terms_content,accepted_at)
    values($1,$2,$3,$4,'fr',$5,$6,now()-interval '20 days')`,[c,A,randomUUID(),t.version,h(t.content),t.content]);
  await pg.query(`insert into warboost_test_contract_events(contract_id,kind,payload,created_at)
    values($1,'order',$2,now()-interval '20 days')`,[c,{invoice_id:"in_historical",provider_created:Math.floor(Date.now()/1000)-20*86400}]);
  const preview=await service.previewWithdrawal({id:A},{contract_id:c});
  assert.equal(preview.requires_legal_review,true);
  const result=await service.withdraw({id:A},{contract_id:c,confirmed:true,confirmation_token:preview.confirmation_token});
  assert.equal(result.recorded,true);assert.equal(result.receipt.payload.requires_legal_review,true);assert.equal(result.refunded,false);
});
test("download preserves terms snapshot, has attachment/no-store, never records delivery automatically; explicit receipt isolated",async()=>{
  const before=(await pg.query("select count(*)::int n from warboost_test_contract_events where kind='ack'")).rows[0].n;
  const res=await http("contract_test_document",{method:"GET",query:{contract_id:contract}});
  assert.equal(res.code,200);assert.match(res.headers.get("content-disposition"),/attachment/);assert.match(res.headers.get("cache-control"),/no-store/);
  assert.equal(res.data.contract.terms_content,doc("fr").content);
  assert.equal((await pg.query("select count(*)::int n from warboost_test_contract_events where kind='ack'")).rows[0].n,before);
  const input={contract_id:contract,event_id:withdrawal.id,received:true};
  const ack=await http("contract_test_ack",{body:input});
  assert.equal(ack.code,200);assert.equal(ack.data.user_acknowledged,true);assert.equal(ack.data.email_sent,false);
  assert.equal(ack.data.legal_medium_qualification,"not_certified");
  await assert.rejects(service.acknowledge({id:B},input),/CONTRACT_NOT_FOUND/);
  await service.acknowledge({id:A},input);
  assert.equal((await pg.query("select count(*)::int n from warboost_test_contract_events where kind='ack'")).rows[0].n,1);
});
test("DB/network failures never report recorded/refunded success",async()=>{
  failNetwork=true;
  try{assert.notEqual((await http("contract_test",{method:"GET"})).code,200);}finally{failNetwork=false;}
  const broken=createTestContractService({rpc:async()=>{throw Error("synthetic database unavailable");}});
  await assert.rejects(broken.withdraw({id:A},{contract_id:contract,confirmation_token:challenge,confirmed:true}),/unavailable/);
});
test("precharge rejects missing proof before any provider call",async()=>{
  const n=calls.filter(x=>x.path.startsWith("/v1/")).length;
  const res=await http("contract_test_invoice_parameters",{body:{contract_id:contract,phase:"initial",country:"FR"}});
  assert.equal(res.code,403);assert.equal(res.data.error,"TEST_COUNTRY_EVIDENCE_REQUIRED");
  assert.equal(calls.filter(x=>x.path.startsWith("/v1/")).length,n);
});
test("legacy hosted TEST checkout cannot charge on a declared country; no customer/session/consent write",async()=>{
  const n=calls.filter(x=>x.path.startsWith("/v1/")).length;
  await assert.rejects(createCheckoutForUser({id:A},{mode:"test",billingCountry:"US"}),{code:"BILLING_COUNTRY_NOT_APPROVED"});
  assert.equal(calls.filter(x=>x.path.startsWith("/v1/")).length,n);
  assert.equal(commercialConfig().test_checkout_enabled,true);
});
for(const [name,patch] of [
  ["declared country",f=>f.evidence.sources[0].kind="self_declared"],
  ["IP",f=>f.evidence.sources[0].kind="ip"],
  ["post-payment webhook",f=>f.evidence.sources[0].kind="paid_webhook"],
  ["contradiction",f=>f.evidence.sources[1].country="DE"],
  ["same origin",f=>f.evidence.sources[1].independent_origin=f.evidence.sources[0].independent_origin],
  ["expired evidence",f=>f.evidence.valid_until="2026-12-01T10:20:00Z"],
  ["different account",f=>f.userId=B],
  ["renewal without fresh proof",f=>f.phase="renewal"],
  ["foreign regime",f=>f.evidence.tax_regime="FOREIGN_VAT"],
  ["unapproved policy",f=>f.policy.status="draft"],
  ["unaccepted total",f=>f.evidence.total=599],
  ["LIVE",f=>f.evidence.mode="live"]
])test(`precharge denies ${name}`,()=>{const f=fixtureEvidence();patch(f);assert.throws(()=>evaluateTestPrecharge(f));});
test("French invoice parameters exact 499, no fake zero rate; initial/renewal evidence separated, no external request",()=>{
  const f=fixtureEvidence(),n=calls.length;
  const out=prepareTestSubscriptionInvoice({...f,price,product});
  assert.equal(out.total,499);assert.equal(out.invoice_update.automatic_tax.enabled,false);
  assert.equal(out.invoice_update.footer,"TVA non applicable, article 293 B du CGI");
  assert.deepEqual(out.invoice_update.default_tax_rates,[]);
  assert.equal(out.status,"TEST_SUBSCRIPTION_PARAMETERS_NOT_SENT");assert.equal(out.live_authorized,false);
  f.phase="renewal";f.evidence.phase="renewal";assert.equal(evaluateTestPrecharge(f).phase,"renewal");
  f.now=Date.parse("2027-01-01T00:00:00Z");f.evidence.valid_until="2027-01-02T00:00:00Z";
  assert.throws(()=>prepareTestSubscriptionInvoice({...f,price,product}),{code:"INVOICE_LEGAL_REFERENCE_DATE_UNVALIDATED"});
  assert.equal(calls.length,n);
});
test("actual invoice preparation handler uses stored proof, linked contract and verified TEST product; cannot unlock charge",async()=>{
  const f=fixtureEvidence(),policyId=randomUUID();
  await pg.query(`insert into warboost_test_charge_policies(id,mode,status,country,tax_regime,price_id,review_sha256)
    values($1,'test','reviewed_test','FR','FR_FRANCHISE_CONFIRMED',$2,$3)`,[policyId,price.id,f.policy.review_sha256]);
  await pg.query(`insert into warboost_test_charge_evidence(user_id,policy_id,mode,phase,subject_reference,country,tax_regime,total,currency,price_id,sources,valid_until)
    values($1,$2,'test','initial',$3,'FR','FR_FRANCHISE_CONFIRMED',499,'eur',$4,$5,now()+interval '15 minutes')`,
    [A,policyId,contract,price.id,f.evidence.sources]);
  const res=await http("contract_test_invoice_parameters",{body:{contract_id:contract,phase:"initial",country:"DE",total:1}});
  assert.equal(res.code,200,JSON.stringify(res));
  assert.equal(res.data.total,499);assert.equal(res.data.status,"TEST_SUBSCRIPTION_PARAMETERS_NOT_SENT");
  assert.equal(res.data.invoice_update.auto_advance,false);
  const n=calls.filter(x=>x.path.startsWith("/v1/")).length;
  assert.equal(commercialConfig().test_checkout_enabled,true);
  assert.equal(calls.filter(x=>x.path.startsWith("/v1/")).length,n,
    "local invoice-parameter preparation does not initiate a separate charge");
});
test("existing portal stays account scoped, wrong mode rejected; cancellation flag retains access until expiry",async()=>{
  assert.match((await createPortalForUser({id:A},{mode:"test"})).url,/billing.stripe.com/);
  await assert.rejects(createPortalForUser({id:B},{mode:"test"}),{code:"BILLING_CUSTOMER_MISSING"});
  providerMode=true;
  await assert.rejects(createPortalForUser({id:A},{mode:"test"}),{code:"STRIPE_TEST_OBJECT_REQUIRED"});
  providerMode=false;
  assert.equal(subscriptionActive({livemode:false,stripe_price_id:price.id,stripe_product_id:product.id,
    plan:"pro",status:"active",cancel_at_period_end:true,current_period_end:new Date(Date.now()+100000).toISOString()}),true);
});
test("exactly 12 API entrypoints, deployment/LIVE guard preserved; no public draft or new UI button",async()=>{
  assert.equal((await readdir("api")).filter(f=>f.endsWith(".js")&&!f.startsWith("_")).length,12);
  const config=JSON.parse(await readFile("vercel.json","utf8"));
  assert.equal(config.git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
  assert.equal(commercialConfig().activation_requirements.live.unsupported_country_block_confirmed,false);
  assert.equal(commercialConfig().live_payments_enabled,false);
  assert.doesNotMatch(await readFile("index.html","utf8"),/contract_test_withdraw|warboost_test_terms/);
});
test("explicit account deletion cascade remains possible; no gameplay table touched",async()=>{
  const t=doc("fr");
  await service.accept({id:B},{confirmed:true,request_id:randomUUID(),version:t.version,locale:"fr",sha256:h(t.content)});
  await pg.query("delete from auth.users where id=$1",[B]);
  assert.equal((await pg.query("select count(*)::int n from warboost_test_contracts where user_id=$1",[B])).rows[0].n,0);
  const sql=await readFile("supabase/migration_v2_5_34_test_contracts.sql","utf8");
  assert.doesNotMatch(sql,/alter table (?:public\.)?(?:wb1_|warboost_subscriptions|warboost_billing_accounts)/i);
});
