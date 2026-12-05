// Real Stripe v1 adapter; existing transport pins 2025-02-24.acacia.
// No Invoice, Subscription, product or price creation. No automatic confirmation.
import {providerRequest,testPriceId,testProductId} from "./stripe-test.js";
import {billingRow,billingRpc} from "./billing-store.js";
const id=x=>typeof x==="string"?x:x?.id;
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
export function createLaunchStripe({request=providerRequest,row=billingRow,rpc=billingRpc,authorize}={}){
 const check=(o,type)=>{if(o?.object!==type||o.livemode!==false)fail("LAUNCH_STRIPE_TEST_OBJECT_REQUIRED");return o};
 const api={
  async binding(user,{contractId=null}={}){
   const account=await row("warboost_billing_accounts","user_id",user.id);
   if(!/^cus_[A-Za-z0-9]+$/.test(account?.stripe_customer_id||""))fail("LAUNCH_EXISTING_CUSTOMER_REQUIRED");
   const customer=check(await request("customers/"+account.stripe_customer_id),"customer");
   if(customer.id!==account.stripe_customer_id||customer.metadata?.warboost_user_id!==user.id||customer.deleted)
    fail("LAUNCH_CUSTOMER_OWNER_MISMATCH");
   const selected=contractId?await rpc("wb_launch_card",{p_user:user.id,p_contract:contractId,p_action:"read",p_input:{}}):null;
   if(selected?.card&&selected.card.customer_id!==customer.id)fail("LAUNCH_CUSTOMER_OWNER_MISMATCH");
   const pmId=selected?.card?.pm_id||id(customer.invoice_settings?.default_payment_method);
   if(!/^pm_[A-Za-z0-9]+$/.test(pmId||""))fail("LAUNCH_SAVED_CARD_REQUIRED");
   const [pm,price,product]=await Promise.all([
    request("payment_methods/"+pmId),request("prices/"+testPriceId()),request("products/"+testProductId())]);
   check(pm,"payment_method");check(price,"price");check(product,"product");
   if(pm.id!==pmId||id(pm.customer)!==customer.id||pm.type!=="card")fail("LAUNCH_CARD_OWNER_MISMATCH");
   if(price.id!==testPriceId()||!price.active||price.type!=="recurring"||price.billing_scheme!=="per_unit"||
      price.recurring?.usage_type!=="licensed"||price.unit_amount!==499||price.currency!=="eur"||
     price.recurring?.interval!=="month"||price.recurring?.interval_count!==1||
     id(price.product)!==product.id||product.id!==testProductId()||!product.active)
    fail("LAUNCH_EXISTING_PRICE_MISMATCH");
   return {customer_id:customer.id,pm_id:pm.id,price_id:price.id,pm,customer,
    contract_card:selected?.card||null};
  },
  async read(intentId){
   if(!/^pi_[A-Za-z0-9]+$/.test(intentId||""))fail("LAUNCH_INTENT_REQUIRED");
   return check(await request("payment_intents/"+intentId+"?expand[]=latest_charge"),"payment_intent");
  },
  async refunds(chargeId){return request("refunds?charge="+encodeURIComponent(chargeId)+"&limit=100")},
  async create(op){
   await authorize({phase:"create",op});
   return check(await request("payment_intents",{method:"POST",idempotencyKey:"wb-launch-create-"+op.period_id,
    params:{amount:499,currency:"eur",customer:op.customer_id,payment_method:op.pm_id,
     confirmation_method:"manual",capture_method:"manual","payment_method_types[]":"card",
     setup_future_usage:"off_session","metadata[warboost_launch_period]":op.period_id,
     "metadata[warboost_contract_id]":op.contract_id,"metadata[warboost_user_id]":op.user_id}}),"payment_intent");
  },
  async confirm(op,offSession){
   await authorize({phase:"confirm",op});
   return check(await request("payment_intents/"+op.intent_id+"/confirm",{method:"POST",
    idempotencyKey:"wb-launch-confirm-"+op.period_id+"-"+op.confirm_round,
    params:{payment_method:op.pm_id,...(offSession?{off_session:"true"}:{}),return_url:"https://checkout-test.warboost.fr/"}}),"payment_intent");
  },
  async capture(op){
   await authorize({phase:"capture",op});
   return check(await request("payment_intents/"+op.intent_id+"/capture",{method:"POST",
    idempotencyKey:"wb-launch-capture-"+op.period_id,params:{amount_to_capture:499}}),"payment_intent");
  },
  async setupCreate(attempt,user){
   await authorize({phase:"setup"});
   return check(await request("setup_intents",{method:"POST",idempotencyKey:"wb-launch-setup-"+attempt.nonce,
    params:{customer:attempt.customer_id,usage:"off_session","payment_method_types[]":"card",
     "metadata[warboost_launch_setup]":attempt.nonce,"metadata[warboost_contract_id]":attempt.contract_id,
     "metadata[warboost_user_id]":user.id}}),"setup_intent");
  },
  async setupRead(setupId){
   if(!/^seti_[A-Za-z0-9]+$/.test(setupId||""))fail("LAUNCH_SETUP_REQUIRED");
   return check(await request("setup_intents/"+setupId),"setup_intent");
  },
  async methodRead(pmId){
   if(!/^pm_[A-Za-z0-9]+$/.test(pmId||""))fail("LAUNCH_CARD_REQUIRED");
   return check(await request("payment_methods/"+pmId),"payment_method");
  },
  async customerFor(user){
   const a=await row("warboost_billing_accounts","user_id",user.id);
   if(!/^cus_[A-Za-z0-9]+$/.test(a?.stripe_customer_id||""))fail("LAUNCH_EXISTING_CUSTOMER_REQUIRED");
   const c=check(await request("customers/"+a.stripe_customer_id),"customer");
   if(c.id!==a.stripe_customer_id||c.deleted||c.metadata?.warboost_user_id!==user.id)fail("LAUNCH_CUSTOMER_OWNER_MISMATCH");
   return c;
  }
 };
 return api;
}
export function verifyLaunchIntent(pi,op){
 if(pi?.object!=="payment_intent"||pi.livemode!==false||pi.id!==op.intent_id||
   pi.amount!==499||pi.currency!=="eur"||pi.capture_method!=="manual"||pi.confirmation_method!=="manual"||
   id(pi.customer)!==op.customer_id||(id(pi.payment_method)!==op.pm_id&&
    !(pi.status==="requires_payment_method"&&pi.payment_method===null))||
   pi.metadata?.warboost_launch_period!==op.period_id||pi.metadata?.warboost_contract_id!==op.contract_id||
   pi.metadata?.warboost_user_id!==op.user_id)fail("LAUNCH_INTENT_BINDING_MISMATCH");
 return pi;
}
export function launchPaymentProof(pi,op){
 verifyLaunchIntent(pi,op);const c=pi.latest_charge;
 if(pi.status!=="succeeded"||pi.amount_received!==499||c?.object!=="charge"||c.livemode!==false||
   id(c.payment_intent)!==pi.id||id(c.customer)!==op.customer_id||!c.paid||!c.captured||
   c.amount!==499||c.currency!=="eur"||c.amount_refunded!==0||
   !/^ch_[A-Za-z0-9]+$/.test(c.id||"")||!Number.isSafeInteger(c.created))
  fail("LAUNCH_SETTLEMENT_UNVERIFIED_OR_REFUNDED");
 return {source:"stripe_test",provider_verified:true,livemode:false,status:"succeeded",amount:499,currency:"eur",
   intent_id:pi.id,charge_id:c.id,paid_at:new Date().toISOString(),
   paid_at_source:"server_observation_of_captured_payment",charge_created_at:new Date(c.created*1000).toISOString(),
  flow:"single_manual_payment_intent",controlled_capture:op.capture_started===true};
}
