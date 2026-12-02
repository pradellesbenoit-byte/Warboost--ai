import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFile,readdir} from "node:fs/promises";
import {createTestContractService,SYNTHETIC_TERMS,SYNTHETIC_TERMS_SHA,requireTestContracts,verifyTestOrder} from "../lib/test-contracts.js";
import {evaluateTestPrecharge} from "../lib/test-precharge.js";
import {prepareFrenchTestInvoice} from "../lib/test-invoice-preparation.js";
import handler from "../api/pro.js";
const A={id:randomUUID(),app_metadata:{warboost_contract_test:true}},B={id:randomUUID()};
const contract=randomUUID(),event=randomUUID(),token=randomUUID();
const savedEnv=process.env,originalFetch=globalThis.fetch;
process.env={PATH:savedEnv.PATH,WARBOOST_COMMERCIAL_MODE:"test",WARBOOST_TEST_CONTRACTS_ENABLED:"true",
  SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"synthetic",
  SUPABASE_ANON_KEY:"synthetic",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
  STRIPE_PRICE_PRO_MONTHLY:"price_fixture",STRIPE_PRODUCT_PRO:"prod_fixture"};
const price={id:"price_fixture",object:"price",product:"prod_fixture",active:true,livemode:false,
  unit_amount:499,currency:"eur",tax_behavior:"inclusive",type:"recurring",billing_scheme:"per_unit",
  recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
const product={id:"prod_fixture",active:true,livemode:false,tax_code:"txcd_10105001"};
const account={stripe_customer_id:"cus_fixture"};
const subscription={stripe_subscription_id:"sub_fixture",livemode:false};
const invoice=()=>({id:"in_fixture",object:"invoice",livemode:false,status:"paid",
  customer:"cus_fixture",subscription:"sub_fixture",currency:"eur",total:499,amount_paid:499,
  created:Math.floor(Date.now()/1000)+1,lines:{has_more:false,data:[{amount:499,quantity:1,price}]}});
const requests=[];
globalThis.fetch=async(url,options={})=>{
  requests.push(String(url));
  assert.equal(String(url),"https://zaioadmbhqzeihkvdjsd.supabase.co/auth/v1/user","no unintended network");
  const user=options.headers.authorization==="Bearer marked"?A:B;
  return new Response(JSON.stringify(user),{status:200,headers:{"content-type":"application/json"}});
};
let calls=[],providerCalls=[],recorded=false;
const service=createTestContractService({
  db:async(path,options)=>{
    calls.push({path,options});
    if(path.startsWith("warboost_test_terms")){
      if(options?.method==="POST")return null;
      return [{...SYNTHETIC_TERMS,sha256:SYNTHETIC_TERMS_SHA}];
    }
    if(path.startsWith("warboost_test_contracts"))return path.includes(B.id)?[]:[{id:contract}];
    return [];
  },
  row:async table=>table==="warboost_billing_accounts"?account:subscription,
  rpc:async(_name,input)=>{
    const {p_action:action}=input;calls.push({action});
    if(action==="list")return {contracts:[]};
    if(action==="document")return {contract:{id:contract},events:[]};
    if(action==="accept")return {contract_id:contract,accepted_at:new Date().toISOString()};
    if(action==="order")return {order:{id:event,kind:"order"},delivery_confirmed:false};
    if(action==="withdraw_preview")return {confirmation_token:token};
    if(action==="withdraw"){const duplicate=recorded;recorded=true;return {recorded:true,duplicate,refunded:false,email_sent:false,receipt:{id:event}}}
    if(action==="ack")return {user_acknowledged:true,email_sent:false,legal_medium_qualification:"not_certified"};
    throw new Error("Unexpected mock action");
  },
  provider:async path=>{
    providerCalls.push(path);
    if(path.startsWith("subscriptions/"))return {id:"sub_fixture",livemode:false,customer:"cus_fixture",latest_invoice:"in_fixture"};
    return invoice();
  }
});
test.after(()=>{process.env=savedEnv;globalThis.fetch=originalFetch});
test("strict isolation: wrong DB, wrong site, disabled flag and LIVE all denied",()=>{
  requireTestContracts();
  for(const [key,value] of [["SUPABASE_URL","https://production.invalid"],["WARBOOST_APP_URL","https://warboost.fr"],
    ["WARBOOST_TEST_CONTRACTS_ENABLED","false"],["WARBOOST_COMMERCIAL_MODE","live"]]){
    const saved=process.env[key];process.env[key]=value;assert.throws(requireTestContracts);process.env[key]=saved;
  }
});
test("synthetic protocol explicitly non-contractual; initialization inserts only this immutable version",async()=>{
  const result=await service.syntheticOffer(A);
  assert.equal(result.offer.non_contractual,true);assert.match(result.offer.content,/NON CONTRACTUEL \/ TEST/);
  assert.equal(result.capabilities.email,false);assert.equal(result.capabilities.renewal_control,false);
  const insert=calls.find(c=>c.options?.method==="POST");
  assert.equal(JSON.parse(insert.options.body).sha256,SYNTHETIC_TERMS_SHA);
});
test("accept only exact synthetic text and explicit confirmation",async()=>{
  const body={request_id:randomUUID(),version:SYNTHETIC_TERMS.version,locale:"fr",sha256:SYNTHETIC_TERMS_SHA,confirmed:true};
  assert.equal((await service.accept(A,body)).contract_id,contract);
  await assert.rejects(service.accept(A,{...body,confirmed:false}));
  await assert.rejects(service.accept(A,{...body,version:"commercial-draft"}));
  await assert.rejects(service.accept(A,{...body,sha256:"0".repeat(64)}));
});
test("other account cannot read, bind an order or withdraw another contract, before Stripe",async()=>{
  const before=providerCalls.length;
  for(const action of ["document","syncOrder","previewWithdrawal","withdraw"]){
    await assert.rejects(service[action](B,{contract_id:contract,confirmation_token:token,confirmed:true}),{code:"CONTRACT_NOT_FOUND"});
  }
  assert.equal(providerCalls.length,before);
});
test("server finds actual linked subscription/invoice without browser invoice input",async()=>{
  const result=await service.syncOrder(A,{contract_id:contract,invoice_id:"in_attacker"});
  assert.equal(result.order.kind,"order");
  assert.ok(providerCalls.includes("invoices/in_fixture?expand[]=lines.data.price"));
  assert.ok(!providerCalls.some(p=>p.includes("attacker")));
});
for(const [name,patch] of Object.entries({
  LIVE:{livemode:true},unpaid:{status:"draft",amount_paid:0},wrong_total:{total:500},wrong_customer:{customer:"cus_other"},
  wrong_subscription:{subscription:"sub_other"},wrong_currency:{currency:"usd"},partial_lines:{lines:{has_more:true,data:[]}}
})){
  test("order rejects "+name,()=>assert.throws(()=>verifyTestOrder({...invoice(),...patch},subscription,account)));
}
test("order 499 EUR TEST inclusive accepted, never a manual unpaid draft",()=>{
  assert.equal(verifyTestOrder(invoice(),subscription,account).total,499);
});
test("withdrawal requires explicit token and never claims refund/email/cancellation",async()=>{
  await assert.rejects(service.withdraw(A,{contract_id:contract,confirmed:true}));
  const first=await service.withdraw(A,{contract_id:contract,confirmation_token:token,confirmed:true});
  const retry=await service.withdraw(A,{contract_id:contract,confirmation_token:token,confirmed:true});
  assert.equal(first.refunded,false);assert.equal(first.email_sent,false);assert.equal(retry.receipt.id,first.receipt.id);
});
test("acknowledgment is explicit, belongs to contract, no email or legal certification",async()=>{
  await assert.rejects(service.acknowledge(A,{contract_id:contract,event_id:event}));
  const ack=await service.acknowledge(A,{contract_id:contract,event_id:event,received:true});
  assert.equal(ack.legal_medium_qualification,"not_certified");assert.equal(ack.email_sent,false);
});
test("missing country proof prevents invoice provider request",async()=>{
  const before=providerCalls.length;
  await assert.rejects(service.invoiceParameters(A,{contract_id:contract,phase:"initial"}),{code:"TEST_COUNTRY_EVIDENCE_REQUIRED"});
  assert.equal(providerCalls.length,before);
  assert.throws(()=>evaluateTestPrecharge({userId:A.id,phase:"renewal"}));
});
test("French parameters only 499 inclusive, FR franchise and December 2026; never a 0% rate",()=>{
  const params={mode:"test",price,product,country:"FR",taxRegime:"FR_FRANCHISE_CONFIRMED",invoiceDate:"2026-12-02"};
  const result=prepareFrenchTestInvoice(params).candidate_draft_parameters;
  assert.match(result.footer,/293 B/);assert.equal(result.auto_advance,false);assert.deepEqual(result.default_tax_rates,[]);
  for(const patch of [{country:"US"},{mode:"live"},{invoiceDate:"2027-01-01"},{price:{...price,unit_amount:500}}])
    assert.throws(()=>prepareFrenchTestInvoice({...params,...patch}));
});
async function http(auth,action,body={}){
  let result,code=200;const headers={};
  await handler({method:"POST",query:{},body:{action,...body},headers:auth?{authorization:`Bearer ${auth}`}:{contact:"unused"}},
    {setHeader(k,v){headers[k]=v},status(n){code=n;return this},json(j){result=j;return this}});
  return {code,result,headers};
}
test("real API routing refuses anonymous and non-dedicated accounts before touching ledger",async()=>{
  assert.equal((await http(null,"contract_test_initialize")).code,401);
  const other=await http("unmarked","contract_test_initialize");
  assert.equal(other.code,403);assert.equal(other.result.error,"TEST_SYNTHETIC_ACCOUNT_REQUIRED");
  assert.match(other.headers["Cache-Control"],/no-store/);
});
test("no new API or commercial branch changes; provider flow remains preserved",async()=>{
  const config=JSON.parse(await readFile("vercel.json","utf8"));
  assert.equal(config.git.deploymentEnabled["warboost-free-account-preview-20261117"],false);
  assert.equal(config.git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
  const routes=(await readdir("api")).filter(f=>f.endsWith(".js")&&!f.startsWith("_"));
  assert.ok(routes.length<=12);assert.equal(routes.length,12);
  const source=await readFile("lib/stripe-test.js","utf8");assert.match(source,/const precharge_country_guard=false/);
  const browser=await readFile("lib/test-contract-ui.js","utf8");
  assert.doesNotMatch(browser,/innerHTML|localStorage|service_role|sk_test_/);
  assert.match(browser,/visibilitychange/);assert.match(browser,/acceptanceRequestId/);
});
