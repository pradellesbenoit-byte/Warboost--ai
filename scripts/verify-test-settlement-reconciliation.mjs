import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {observeTestSettlement,reconcileCanceledTestContracts} from "../lib/test-contract-reconciliation.js";
import {createTestContractService} from "../lib/test-contracts.js";
import {createWithdrawalProcessor,testMailCapability} from "../lib/test-contract-operations.js";
import {AUTHORIZED_TEST_OPERATION as scope} from "../lib/test-contract-scope.js";
import {subscriptionActive} from "../lib/commercial-pro.js";
import {entitlementForUser} from "../lib/pro-access.js";
import {getTestOperationCopy} from "../lib/test-contract-operation-copy.js";
import {CONTRACT_LOCALES} from "../lib/test-contracts.js";

const user={id:randomUUID(),email:scope.email,app_metadata:{warboost_contract_test:true}};
const other={...user,id:randomUUID()},savedEnv=process.env,oldFetch=globalThis.fetch;
process.env={PATH:savedEnv.PATH,WARBOOST_COMMERCIAL_MODE:"test",
  SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"synthetic",
  WARBOOST_APP_URL:"https://checkout-test.warboost.fr",STRIPE_PRICE_PRO_MONTHLY:"price_fixture",
  STRIPE_PRODUCT_PRO:"prod_fixture",WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED:"true",
  WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID:user.id};
globalThis.fetch=async()=>{throw Error("NO_EXTERNAL_NETWORK")};
test.after(()=>{process.env=savedEnv;globalThis.fetch=oldFetch});
const price={id:"price_fixture",product:"prod_fixture",livemode:false,active:true,unit_amount:499,
  currency:"eur",type:"recurring",billing_scheme:"per_unit",tax_behavior:"inclusive",
  recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
function linked(){
  return {customer:{id:scope.customer_id,object:"customer",livemode:false,metadata:{warboost_user_id:user.id}},
    subscription:{id:scope.subscription_id,object:"subscription",customer:scope.customer_id,
      livemode:false,status:"canceled",metadata:{warboost_user_id:user.id}},
    invoice:{id:scope.invoice_id,object:"invoice",livemode:false,customer:scope.customer_id,
      subscription:scope.subscription_id,charge:"ch_fixture",payment_intent:"pi_fixture",
      currency:"eur",total:499,amount_paid:499,status:"paid",created:1796205660,
      lines:{has_more:false,data:[{quantity:1,amount:499,price}]}},
    document:{contract:{id:scope.contract_id,user_id:user.id,accepted_at:"2026-12-02T10:00:00Z"},
      events:[{id:scope.order_id,kind:"order",payload:{invoice_id:scope.invoice_id,
        subscription_id:scope.subscription_id,customer_id:scope.customer_id}},
      {id:scope.withdrawal_id,kind:"withdrawal",payload:{refund_status:"pending_manual_test_review"}}]}};
}
function providerFixture({chargePatch={},paymentPatch={},refundPatch={},none=false,listPatch={},network=false}={}){
  const calls=[],l=linked();
  const provider=async(path,options={})=>{
    calls.push({path,options});assert.equal(options.method||"GET","GET");
    if(network)throw Error("TIMEOUT");
    if(path.startsWith("customers/"))return l.customer;
    if(path.startsWith("subscriptions/"))return l.subscription;
    if(path.startsWith("invoices/"))return l.invoice;
    if(path.startsWith("charges/"))return {id:"ch_fixture",object:"charge",livemode:false,
      customer:scope.customer_id,invoice:scope.invoice_id,payment_intent:"pi_fixture",amount:499,
      amount_refunded:none?0:499,refunded:!none,currency:"eur",paid:true,captured:true,...chargePatch};
    if(path.startsWith("payment_intents/"))return {id:"pi_fixture",object:"payment_intent",livemode:false,
      customer:scope.customer_id,invoice:scope.invoice_id,latest_charge:"ch_fixture",amount:499,
      amount_received:499,currency:"eur",status:"succeeded",...paymentPatch};
    if(path.startsWith("refunds?"))return {object:"list",has_more:false,data:none?[]:[
      {id:"re_fixture",object:"refund",charge:"ch_fixture",payment_intent:"pi_fixture",
        currency:"eur",amount:499,status:"succeeded",metadata:{},...refundPatch}],...listPatch};
    throw Error("UNEXPECTED_PATH");
  };
  return {provider,calls};
}
const schema=`
create role anon; create role authenticated; create role service_role;
create table warboost_test_contracts(id uuid primary key,user_id uuid not null);
create table warboost_test_contract_events(id uuid primary key,contract_id uuid not null references warboost_test_contracts(id),kind text not null,payload jsonb not null);
create function warboost_test_immutable() returns trigger language plpgsql as $$
begin raise exception 'TEST_CONTRACT_IMMUTABLE'; end $$;
create table warboost_billing_accounts(user_id uuid primary key,stripe_customer_id text);
create table warboost_subscriptions(user_id uuid primary key,stripe_subscription_id text,livemode boolean,
  status text,cancel_at_period_end boolean,current_period_end timestamptz,updated_at timestamptz default now());
create table warboost_pro_grants(user_id uuid primary key,grant_type text,revoked_at timestamptz,starts_at timestamptz,expires_at timestamptz);
`;
async function fixture(){
  const db=new PGlite();await db.exec(schema);
  for(const name of ["v2_5_35_test_contract_operations","v2_5_36_test_settlement_observations","v2_5_37_test_smtp_outbox"])
    await db.exec(await readFile(`supabase/migration_${name}.sql`,"utf8"));
  const l=linked();
  await db.query("insert into warboost_test_contracts values($1,$2)",[scope.contract_id,user.id]);
  for(const e of l.document.events)await db.query("insert into warboost_test_contract_events values($1,$2,$3,$4)",
    [e.id,scope.contract_id,e.kind,e.payload]);
  await db.query("insert into warboost_billing_accounts values($1,$2)",[user.id,scope.customer_id]);
  await db.query("insert into warboost_subscriptions(user_id,stripe_subscription_id,livemode,status,cancel_at_period_end,current_period_end) values($1,$2,false,'active',false,'2027-01-02')",
    [user.id,scope.subscription_id]);
  const rpc=async(name,p)=>{
    if(name==="warboost_test_contract_action"){
      assert.equal(p.p_user_id,user.id);return l.document;
    }
    const result=name==="warboost_test_reconcile_settlement"?
      await db.query("select warboost_test_reconcile_settlement($1,$2,$3) as result",[p.p_user_id,p.p_contract_id,p.p_proof]):
      await db.query(`select ${name==="warboost_test_mail_action"?"warboost_test_mail_action":"warboost_test_contract_operation"}($1,$2,$3,$4) as result`,[p.p_user_id,p.p_contract_id,p.p_action,p.p_input]);
    return result.rows[0].result;
  };
  const provider=providerFixture();
  const service=createTestContractService({rpc,provider:provider.provider,
    db:async path=>path.includes(`user_id=eq.${user.id}`)?[{id:scope.contract_id}]:[],
    row:async(table)=>table==="warboost_billing_accounts"?{stripe_customer_id:scope.customer_id}:
      {stripe_subscription_id:scope.subscription_id,livemode:false}});
  return {db,rpc,service,provider};
}
test("manual full TEST refund without operation metadata is verified using only provider GETs",async()=>{
  const f=providerFixture(),proof=await observeTestSettlement(linked(),f.provider);
  assert.equal(proof.refunded,true);assert.equal(proof.cancellation_verified,true);
  assert.equal(proof.operation_marker,null);assert.equal(proof.refund_id,"re_fixture");
  assert.ok(f.calls.every(c=>!c.options.method||c.options.method==="GET"));
});
test("no refund and cancellation alone are separate facts",async()=>{
  const l=linked(),f=providerFixture({none:true});
  let proof=await observeTestSettlement(l,f.provider);
  assert.equal(proof.refunded,false);assert.equal(proof.cancellation_verified,true);
  l.subscription.status="active";proof=await observeTestSettlement(l,f.provider);
  assert.equal(proof.refunded,false);assert.equal(proof.cancellation_verified,false);
});
for(const [name,options] of Object.entries({
  liveCharge:{chargePatch:{livemode:true}},wrongChargeOwner:{chargePatch:{customer:"cus_other"}},
  wrongChargeInvoice:{chargePatch:{invoice:"in_other"}},wrongPayment:{chargePatch:{payment_intent:"pi_other"}},
  amount:{chargePatch:{amount:500}},currency:{paymentPatch:{currency:"usd"}},
  livePayment:{paymentPatch:{livemode:true}},paymentOwner:{paymentPatch:{customer:"cus_other"}},
  paymentInvoice:{paymentPatch:{invoice:"in_other"}},paymentCharge:{paymentPatch:{latest_charge:"ch_other"}},
  notPaid:{paymentPatch:{status:"processing"}},partial:{refundPatch:{amount:100}},
  pending:{refundPatch:{status:"pending"}},failed:{refundPatch:{status:"failed"}},
  liveRefund:{refundPatch:{livemode:true}},refundCharge:{refundPatch:{charge:"ch_other"}},
  refundPayment:{refundPatch:{payment_intent:"pi_other"}},refundCurrency:{refundPatch:{currency:"usd"}},
  inconsistentTotal:{chargePatch:{amount_refunded:0}},inconsistentFlag:{chargePatch:{refunded:false}},
  missingRefund:{none:true,chargePatch:{amount_refunded:499}},
  incompleteList:{listPatch:{has_more:true,data:[]}},network:{network:true}
})){
  test(`reject ${name} without writing or sending a financial request`,async()=>{
    const f=providerFixture(options);await assert.rejects(observeTestSettlement(linked(),f.provider));
    assert.ok(f.calls.every(c=>!c.options.method||c.options.method==="GET"));
  });
}
test("real SQL reconciliation: repeat/concurrent reads are idempotent, immutable, external and block later execution",async()=>{
  const f=await fixture();
  try{
    const responses=await Promise.all([f.service.operations(user,{contract_id:scope.contract_id}),
      f.service.syncOrder(user,{contract_id:scope.contract_id}),
      f.service.operations(user,{contract_id:scope.contract_id})]);
    for(const r of responses){
      const op=(r.operations||r).operation;
      assert.equal(op.state,"completed");assert.equal(op.refund_source,"external");
      assert.equal(op.refunded,true);assert.equal(op.cancellation_verified,true);
    }
    assert.equal((await f.db.query("select count(*)::int as n from warboost_test_settlement_observations")).rows[0].n,1);
    assert.equal((await f.db.query("select count(*)::int as n from warboost_test_contract_events")).rows[0].n,2);
    assert.equal((await f.db.query("select status from warboost_subscriptions")).rows[0].status,"canceled");
    const reserved=await f.rpc("warboost_test_contract_operation",{p_user_id:user.id,p_contract_id:scope.contract_id,p_action:"reserve",p_input:{withdrawal_id:scope.withdrawal_id}});
    assert.equal(reserved.state,"completed");
    const processor=createWithdrawalProcessor({rpc:f.rpc,provider:f.provider.provider,
      document:async()=>linked().document,loadLinked:async()=>linked()});
    assert.equal((await processor(user,{contract_id:scope.contract_id,confirmed:true})).refunded,true);
    await assert.rejects(f.db.exec("delete from warboost_test_settlement_observations"),/IMMUTABLE/);
    for(const role of ["anon","authenticated"]){
      await f.db.exec(`set role ${role}`);
      await assert.rejects(f.db.exec("select * from warboost_test_settlement_observations"),/permission denied/);
      await assert.rejects(f.db.query("select warboost_test_reconcile_settlement($1,$2,'{}')",[user.id,scope.contract_id]),/permission denied/);
      await f.db.exec("reset role");
    }
  }finally{await f.db.close()}
});
test("SQL denies wrong owner, busy worker and regressing proof; records WarBoost marker separately",async()=>{
  const f=await fixture();try{
    const proof=await observeTestSettlement(linked(),f.provider.provider);
    const reconcile=(p=proof,id=user.id)=>f.rpc("warboost_test_reconcile_settlement",{p_user_id:id,p_contract_id:scope.contract_id,p_proof:p});
    await assert.rejects(f.service.operations(other,{contract_id:scope.contract_id}),{code:"CONTRACT_NOT_FOUND"});
    assert.equal(f.provider.calls.length,3);
    await assert.rejects(reconcile(proof,other.id),/CONTRACT_NOT_FOUND/);
    const lease=await f.rpc("warboost_test_contract_operation",{p_user_id:user.id,p_contract_id:scope.contract_id,p_action:"reserve",p_input:{withdrawal_id:scope.withdrawal_id}});
    await assert.rejects(reconcile(),/WORKER_BUSY/);
    await f.db.exec("update warboost_test_contract_operations set lease_until=now()-interval '1 second'");
    const result=await reconcile({...proof,operation_marker:lease.id});
    assert.equal(result.refund_source,"warboost");
    await assert.rejects(reconcile({...proof,refund_id:"re_other"}),/CONFLICT/);
    await assert.rejects(reconcile({...proof,refunded:false,refund_id:null,refund_status:null}),/CONFLICT/);
    assert.equal((await f.db.query("select count(*)::int as n from warboost_test_settlement_observations")).rows[0].n,1);
  }finally{await f.db.close()}
});
test("paid entitlement ends after verified cancellation but an independent beta grant survives",async()=>{
  const f=await fixture();try{
    await f.service.operations(user,{contract_id:scope.contract_id});
    const s=(await f.db.query("select * from warboost_subscriptions")).rows[0];
    Object.assign(s,{plan:"pro",stripe_price_id:"price_fixture",stripe_product_id:"prod_fixture"});
    assert.equal(subscriptionActive(s),false);
    let grant=null;
    globalThis.fetch=async url=>new Response(JSON.stringify(String(url).includes("warboost_pro_grants")?(grant?[grant]:[]):[s]),{headers:{"content-type":"application/json"}});
    assert.equal((await entitlementForUser(user,{beta:{allowed:false}})).active,false);
    grant={grant_type:"beta",starts_at:"2020-01-01T00:00:00Z",revoked_at:null,expires_at:null};
    const entitlement=await entitlementForUser(user,{beta:{allowed:false}});
    assert.equal(entitlement.active,true);assert.equal(entitlement.source,"beta");
  }finally{globalThis.fetch=async()=>{throw Error("NO_EXTERNAL_NETWORK")};await f.db.close()}
});
test("mail stays blocked, locales describe actual refund amount and access without changing accepted terms",async()=>{
  assert.equal(testMailCapability().enabled,false);assert.equal(testMailCapability().email_sent,false);
  for(const locale of CONTRACT_LOCALES){
    const copy=getTestOperationCopy(locale);
    assert.match(copy.settlementRefund,/4[,.]99/);assert.ok(copy.settlementAccess.includes("PRO"));
  }
});
test("existing webhook hook is TEST/canceled only, deduplicates contracts and propagates errors for retry",async()=>{
  let reads=0,checks=0,calls=0;
  const deps={assertIsolation:()=>{checks++},
    db:async path=>{reads++;assert.ok(path.includes(scope.subscription_id));return [{contract_id:scope.contract_id},{contract_id:scope.contract_id}]},
    reconcile:async(u,p)=>{calls++;assert.equal(u.id,user.id);assert.equal(p.contract_id,scope.contract_id);return {schema_ready:true}}};
  for(const [mode,status] of [["live","canceled"],["test","active"]])
    await reconcileCanceledTestContracts({mode,userId:user.id,subscription:{...linked().subscription,status}},deps);
  assert.equal(reads,0);assert.equal(checks,0);
  await reconcileCanceledTestContracts({mode:"test",userId:user.id,subscription:linked().subscription},deps);
  assert.equal(reads,1);assert.equal(calls,1);assert.equal(checks,1);
  await assert.rejects(reconcileCanceledTestContracts({mode:"test",userId:user.id,subscription:linked().subscription},
    {...deps,reconcile:async()=>{throw Error("RETRY_REQUIRED")}}),/RETRY_REQUIRED/);
  await assert.rejects(reconcileCanceledTestContracts({mode:"test",userId:user.id,subscription:linked().subscription},
    {...deps,reconcile:async()=>({schema_ready:false})}),{code:"TEST_SETTLEMENT_SCHEMA_REQUIRED"});
});
