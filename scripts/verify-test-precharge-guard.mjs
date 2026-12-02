// LOCAL/SIMULATED ONLY. billingFixture intercepts all HTTP; no Stripe TEST call.
import assert from "node:assert/strict";
import test from "node:test";
import {billingFixture,userA,userB} from "./billing-test-fixture.mjs";
import {evaluateTestPrecharge} from "../lib/test-precharge.js";
import {prepareTestSubscriptionInvoice} from "../lib/test-subscription-invoice.js";
import {assertTestDebitReady,testDebitReadiness} from "../lib/test-debit-readiness.js";
import {commercialConfig,PRO_PLAN,TEST_SUBSCRIPTION_CONSENT_VERSION} from "../lib/stripe-test.js";
import {billingCountryOptions,BILLING_COUNTRY_COPY} from "../lib/billing-country-labels.js";
import {prepareTestSubscriptionPayment} from "../lib/stripe-test-payment-flow.js";
import proHandler from "../api/pro.js";
import {createTestContractService} from "../lib/test-contracts.js";

const now=Date.parse("2026-12-02T12:00:00Z");
const policy={id:"policy-test",mode:"test",status:"reviewed_test",review_sha256:"a".repeat(64),
  country:"FR",tax_regime:"FR_FRANCHISE_CONFIRMED",price_id:"price_pro_test"};
const evidence=()=>({id:"evidence-test",policy_id:policy.id,user_id:userA,phase:"initial",mode:"test",
  revoked:false,valid_until:"2026-12-03T12:00:00Z",verified_at:"2026-12-02T11:00:00Z",
  subject_reference:"synthetic-contract",country:"FR",tax_regime:policy.tax_regime,
  total:499,currency:"eur",price_id:policy.price_id,sources:[
    {kind:"verified_billing_address",country:"FR",independent_origin:"address-provider",reference_sha256:"b".repeat(64)},
    {kind:"payment_issuer_country",country:"FR",independent_origin:"issuer-provider",reference_sha256:"c".repeat(64)}
  ]});
const evaluate=(ev=evidence(),overrides={})=>evaluateTestPrecharge({evidence:ev,policy,userId:userA,phase:"initial",now,...overrides});

test("offline evidence evaluation never authorizes a debit or controls renewals",()=>{
  const evaluated=evaluate();
  assert.equal(evaluated.evaluation_only,true);
  assert.equal(evaluated.debit_authorized,false);
  assert.equal(evaluated.charge_executed,false);
  assert.equal(evaluated.live_authorized,false);
  const renewal=evaluate({...evidence(),phase:"renewal"},{phase:"renewal"});
  assert.equal(renewal.renewal_collection_controlled,false);
  assert.equal(renewal.debit_authorized,false);
});
test("missing, unapproved, stale, changed and contradictory evidence is rejected",()=>{
  for(const change of [
    {country:null},{country:"DE"},{country:"US"},{user_id:userB},{phase:"renewal"},
    {mode:"live"},{revoked:true},{id:""},{price_id:"price_changed"},{total:500},
    {currency:"usd"},{tax_regime:"ASSUMED"},{policy_id:"changed-policy"},
    {valid_until:"2026-12-02T12:00:00Z"},{verified_at:"2026-12-03T12:00:00Z"},
    {verified_at:"invalid"},{sources:[]},{sources:[{kind:"ip_address",country:"FR"}]},
    {sources:evidence().sources.map(s=>({...s,country:"DE"}))},
    {sources:evidence().sources.map(s=>({...s,independent_origin:" SAME "})).map((s,i)=>({...s,independent_origin:i?"same":s.independent_origin}))},
    {sources:evidence().sources.map(s=>({...s,reference_sha256:"d".repeat(64)}))}
  ])assert.throws(()=>evaluate({...evidence(),...change}),undefined,JSON.stringify(change));
  assert.throws(()=>evaluate(evidence(),{now:NaN}));
  assert.throws(()=>evaluate(evidence(),{policy:{...policy,status:"unreviewed"}}));
});
test("French invoice preparation is only a candidate, including at renewal",()=>{
  const price={id:policy.price_id,product:"prod_pro_test",active:true,livemode:false,
    unit_amount:499,currency:"eur",tax_behavior:"inclusive",type:"recurring",
    recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
  const product={id:"prod_pro_test",active:true,livemode:false,tax_code:"txcd_10105001"};
  const result=prepareTestSubscriptionInvoice({price,product,evidence:{...evidence(),phase:"renewal"},
    policy,userId:userA,phase:"renewal",now});
  assert.equal(result.status,"TEST_SUBSCRIPTION_PARAMETERS_NOT_SENT");
  assert.equal(result.invoice_update.auto_advance,false);
  assert.equal(result.debit_authorized,false);
  assert.equal(result.renewal_collection_controlled,false);
  assert.deepEqual(result.invoice_update.default_tax_rates,[]);
  assert.ok(result.requires_before_use.includes("RENEWAL_FINALIZATION_HOLD_AND_RECHECK"));
});
test("no environment flag or caller-supplied proof can enable the missing capabilities",()=>{
  assert.throws(()=>assertTestDebitReady({evidence:evidence(),policy,renewal_hold:true,
    precharge_country_guard:true}),{code:"TEST_PRECHARGE_VALIDATION_UNAVAILABLE"});
  assert.equal(testDebitReadiness().initial_debit_authorized,false);
  assert.equal(testDebitReadiness().renewal_collection_controlled,false);
  assert.ok(Object.isFrozen(testDebitReadiness()));
});
test("changed or revoked evidence on re-read stops invoice candidates before provider access",async()=>{
  const contract="10000000-0000-4000-8000-000000000099";
  const first={...evidence(),subject_reference:contract,
    verified_at:new Date(Date.now()-60000).toISOString(),
    valid_until:new Date(Date.now()+60000).toISOString()};
  for(const change of [
    {subject_reference:"other-contract"},{id:"other-evidence"},{revoked:true},
    {country:"US"},{sources:[]},{price_id:"price_changed"}
  ]){
    let evidenceReads=0,providerCalls=0;
    const service=createTestContractService({
      db:async path=>{
        if(path.startsWith("warboost_test_contracts"))return [{id:contract}];
        if(path.startsWith("warboost_test_charge_policies"))return [policy];
        if(path.startsWith("warboost_test_charge_evidence")){
          evidenceReads++;return [evidenceReads===1?first:{...first,...change}];
        }
        throw Error("Unexpected local evidence read");
      },
      rpc:async()=>({contract:{id:contract}}),
      provider:async()=>{providerCalls++;throw Error("Provider must not be reached")}
    });
    await assert.rejects(service.invoiceParameters({id:userA},{contract_id:contract,phase:"initial"}));
    assert.equal(evidenceReads,2);assert.equal(providerCalls,0);
  }
});
test("authenticated preparation, retries and recovery refuse before any new debit mutation",async()=>{
  const fixture=await billingFixture();
  const consent={confirm_test_only:true,test_subscription_consent:true,
    test_subscription_consent_version:TEST_SUBSCRIPTION_CONSENT_VERSION};
  const post=async body=>{
    let result;
    const req={method:"POST",query:{},headers:{authorization:`Bearer ${userA}`,
      "x-warboost-beta-consent":"2026-09-05-safe-launch-v2"},body};
    const res={setHeader(){},status(status){this.code=status;return this},
      json(data){result={status:this.code||200,data};return this}};
    await proHandler(req,res);return result;
  };
  try{
    // Four arbitrary synthetic countries, not an assertion about remote config.
    process.env.WARBOOST_TEST_APPROVED_BILLING_COUNTRIES="FR,DE,ES,IT";
    process.env.WARBOOST_TEST_TAX_READY_COUNTRIES="FR,DE,ES,IT";
    const countries=commercialConfig().test_payment_element_countries;
    assert.deepEqual(countries,["DE","ES","FR","IT"]);
    assert.equal(PRO_PLAN.amount,499);assert.equal(PRO_PLAN.currency,"eur");
    assert.equal(commercialConfig().activation_requirements.live.precharge_country_guard,false);
    for(const locale of Object.keys(BILLING_COUNTRY_COPY)){
      assert.deepEqual(billingCountryOptions(countries,locale).map(x=>x.value).sort(),countries);
    }
    assert.notEqual(billingCountryOptions(["DE"],"fr")[0].label,"DE");
    for(const country of countries){
      const start=await post({action:"test_setup_intent",billing_country:country,...consent});
      assert.equal(start.status,200);
      const setupId=start.data.setup_intent_id;
      fixture.completeSetup(setupId,{country});
      for(const state of ["setup_pending","subscription_creating","payment_pending"]){
        await fixture.pg.query("update warboost_test_payment_attempts set state=$1 where user_id=$2",[state,userA]);
        const before=fixture.calls.length;
        const result=await post({action:"prepare_test_subscription",billing_country:country,
          setup_intent_id:setupId,...consent,precharge_country_guard:true,country_evidence:evidence()});
        assert.equal(result.status,503);
        assert.equal(result.data.error,"TEST_PRECHARGE_VALIDATION_UNAVAILABLE");
        assert.doesNotMatch(JSON.stringify(result.data),/client_secret|_secret_fixture/);
        assert.ok(fixture.calls.slice(before).every(c=>c.host!=="api.stripe.com"||!["POST","DELETE"].includes(c.opts.method)));
        assert.ok(fixture.calls.slice(before).every(c=>!c.path.includes("warboost_claim_test_subscription")));
      }
      for(const supplied of ["",null,"US",country==="FR"?"DE":"FR"]){
        const rejected=await post({action:"prepare_test_subscription",billing_country:supplied,
          setup_intent_id:setupId,...consent});
        assert.equal(rejected.data.error,"TEST_BILLING_COUNTRY_MISMATCH");
      }
      // Country changed at Stripe after setup: must not release a payment secret.
      fixture.completeSetup(setupId,{country:"US"});
      const changed=await post({action:"prepare_test_subscription",billing_country:country,
        setup_intent_id:setupId,...consent});
      assert.equal(changed.data.error,"TEST_BILLING_COUNTRY_MISMATCH");
      // The recovery entry point reached by setup is also closed.
      await fixture.pg.query(`update warboost_test_payment_attempts set state='subscription_creating',
        lease_until=now()-interval '1 hour' where user_id=$1`,[userA]);
      const retry=await post({action:"test_setup_intent",billing_country:country,...consent});
      assert.equal(retry.status,503);
      await fixture.pg.query("delete from warboost_test_payment_attempts where user_id=$1",[userA]);
    }
    await assert.rejects(prepareTestSubscriptionPayment({id:userB},{
      setupIntentId:"seti_other",billingCountry:"FR",consent}),{code:"TEST_PAYMENT_ATTEMPT_INVALID"});
    for(const action of ["checkout","checkout_test_beta"]){
      const retired=await post({action,billing_country:"FR",...consent});
      assert.equal(retired.status,410);
    }
    assert.equal(fixture.subscriptions.size,0);
    assert.equal(fixture.paymentIntents.size,0);
    assert.equal(fixture.invoices.size,0);
    assert.equal(fixture.sessions.size,0);
    assert.ok(fixture.calls.every(c=>c.host==="fixture.invalid"||c.host==="api.stripe.com"));
    assert.ok(fixture.calls.filter(c=>c.host==="api.stripe.com").every(c=>
      !String(c.opts.headers?.authorization||"").includes("_live_")));
    // A change to the configured country list changes display immediately.
    process.env.WARBOOST_TEST_APPROVED_BILLING_COUNTRIES="FR,BE";
    assert.deepEqual(commercialConfig().test_payment_element_countries,["FR"]);
    assert.equal(commercialConfig().test_debit_readiness.initial_debit_authorized,false);
  }finally{await fixture.close()}
});
