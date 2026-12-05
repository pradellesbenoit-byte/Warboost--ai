import {createHash} from "node:crypto";
import {env,billingRpc,billingDb} from "./billing-store.js";
import {createLaunchStripe,verifyLaunchIntent,launchPaymentProof} from "./launch-stripe.js";
import {executeLaunchPayment} from "./launch-payment-engine.js";
import {collectLaunchLocation,storeAuditedLaunchEvidence} from "./launch-location.js";
import {canonical,launchInvoiceIssuer,launchInvoiceBuyer,launchInvoicePdf} from "./launch-invoice.js";
import {billingAddressDigest} from "./launch-billing-address.js";
import {qualifyLaunchTerritory,validLaunchTerritory} from "./launch-territory.js";
import {CARD_CONSENT_VERSION,CARD_CONSENT_SHA} from "./launch-card.js";
const fail=(code,status=409)=>{throw Object.assign(Error(code),{code,status})};
const uuid=x=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x||"");
export function createLaunchRuntime({isolate,rpc=billingRpc,db=billingDb,stripeFactory=createLaunchStripe,
 collect=collectLaunchLocation,now=()=>Date.now()}){
 const owned=async(user,contractId)=>{
  isolate(user);if(!uuid(contractId))fail("LAUNCH_CONTRACT_REQUIRED",400);
  return rpc("wb_launch_action",{p_user:user.id,p_action:"document",p_input:{contract_id:contractId}});
 };
 const call=(u,c,action,input)=>rpc("wb_launch_runtime",{p_user:u.id,p_contract:c,p_action:action,p_input:input});
 const authorize=(u,renewal=false)=>{
  isolate(u);
  if(env("WARBOOST_LAUNCH_STRIPE_TEST_ENABLED")!=="true"||
    !uuid(env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID"))||env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID")!==u.id||
    renewal&&env("WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED")!=="true")fail("LAUNCH_TEST_OPERATION_NOT_AUTHORIZED",403);
 };
 async function settlement(user,c,periodId,op,pi,view){
  if(pi.status==="succeeded"&&pi.latest_charge?.amount_refunded>0){
   verifyLaunchIntent(pi,op);const ch=pi.latest_charge;
   const list=await stripeFactory({authorize:()=>fail("LAUNCH_READ_ONLY")}).refunds(ch.id),rs=list.data||[];
   if(ch.livemode!==false||ch.payment_intent!==pi.id||ch.customer!==op.customer_id||ch.amount!==499||ch.currency!=="eur"||
    ch.amount_refunded!==499||list.has_more!==false||rs.length!==1||rs[0].status!=="succeeded"||
    rs[0].amount!==499||rs[0].currency!=="eur"||rs[0].charge!==ch.id||rs[0].payment_intent!==pi.id||rs[0].livemode===true||
    !Number.isSafeInteger(rs[0].created)||!view.invoice)fail("LAUNCH_REFUND_PARTIAL_OR_AMBIGUOUS");
   const proof={provider_verified:true,source:"stripe_test",livemode:false,status:"succeeded",amount:499,
    currency:"eur",refund_id:rs[0].id,intent_id:pi.id,invoice_number:view.invoice.number};
   const document={...view.invoice.document,kind:"credit_note",original_number:view.invoice.number,
    issued_at:new Date().toISOString(),refunded_at:new Date(rs[0].created*1000).toISOString()};
   return call(user,c.id,"refund",{period_id:periodId,proof,document,
    sha256:createHash("sha256").update(canonical(document)).digest("hex")});
  }
  const proof=launchPaymentProof(pi,op);
  if(!proof.controlled_capture)fail("LAUNCH_EXTERNAL_CAPTURE_REQUIRES_REVIEW");
  const document={...op.snapshot,intent_id:pi.id,charge_id:proof.charge_id,paid_at:proof.paid_at,
   issued_at:new Date().toISOString(),period_start:view.period_start,period_end:view.period_end,
   terms_version:c.terms_version,terms_sha256:c.terms_sha256,footer:op.decision.footer};
  const invoice=await call(user,c.id,"settle",{period_id:periodId,proof,document,
   sha256:createHash("sha256").update(canonical(document)).digest("hex")});
  return {state:"paid",provider_verified:true,livemode:false,amount:499,currency:"eur",
   invoice_available:!!invoice?.number,invoice_number:invoice?.number,executed:false};
 }
 const service={
  available(user){try{authorize(user);return true}catch{return false}},
  async pay(user,input,req,{offSession=false}={}){
   authorize(user,offSession);
   const allowed=["action","contract_id","period_id","confirmed","recurring_consent","recurring_consent_sha","recover","bind_intent","retry"];
   if(Object.keys(input).some(k=>!allowed.includes(k))||input.confirmed!==true||!uuid(input.period_id))
    fail("LAUNCH_EXPLICIT_PAYMENT_REQUIRED",428);
   // Recurring consent is a specific versioned text, never a bare boolean.
   if(input.recurring_consent===true&&input.recurring_consent_sha!==CARD_CONSENT_SHA)
    fail("LAUNCH_RECURRING_CONSENT_REQUIRED",428);
   const c=await owned(user,input.contract_id);
   const actor=await rpc("wb_launch_recipient",{p_user:user.id});
   if(!actor?.confirmed||actor.test_authorized!==true||actor.email!==c.user_email)
    fail("LAUNCH_CURRENT_VERIFIED_OWNER_REQUIRED",403);
   const rows=await db("wb_launch_periods?contract_id=eq."+c.id+"&id=eq."+input.period_id+"&select=*");
   const period=rows?.[0];if(!period)fail("LAUNCH_PERIOD_NOT_FOUND",404);
   const provider=stripeFactory({authorize:()=>authorize(user,offSession)});
   const view=await call(user,c.id,"view",{period_id:period.id});
   // Read-only recovery of an already captured payment, even if newer fiscal
   // evidence expires. Never re-charge to compensate a failed DB response.
   if(view.op?.intent_id){
    const pi=verifyLaunchIntent(await provider.read(view.op.intent_id),view.op);
    if(pi.status==="succeeded")return settlement(user,c,period.id,view.op,pi,view);
   }
   // Renewals use only the card explicitly bound to THIS contract (V2.5.42),
   // never the account default that another flow may have changed.
   const renewal=period.period_index>0,bindOpts=renewal?{contractId:c.id}:{};
   const binding=await provider.binding(user,bindOpts);
   if(renewal&&!binding.contract_card)fail("LAUNCH_CONTRACT_CARD_REQUIRED");
   const buyerOpts=binding.contract_card?{expectedPaymentMethod:binding.pm_id}:undefined;
   if(view.op&&(view.op.customer_id!==binding.customer_id||view.op.pm_id!==binding.pm_id))
    fail("LAUNCH_CARD_CHANGED_REVIEW_SAME_INTENT");
   const snapshot={issuer:await launchInvoiceIssuer(),buyer:launchInvoiceBuyer(binding.pm,binding.customer,user.id,buyerOpts)};
   if(view.op&&canonical(view.op.snapshot?.buyer)!==canonical(snapshot.buyer))
    fail("LAUNCH_BILLING_CHANGED_REVIEW_REQUIRED");
   let context;
   const billingDigest=billingAddressDigest(snapshot.buyer.address);
   if(binding.contract_card&&binding.contract_card.billing_digest!==billingDigest)
    fail("LAUNCH_CARD_EVIDENCE_CHANGED_UPDATE_REQUIRED");
   const result=await executeLaunchPayment({user,contract:c,period:{...period,user_id:user.id},offSession,now,
    bindIntent:input.bind_intent||null,retry:input.retry===true,
    provider,
    loadContext:async()=>{
     // Re-read current bank/address before EACH authorisation/capture. For
     // renewals no cron IP is ever substituted for the customer's location.
     const fresh=await provider.binding(user,bindOpts);
     if(fresh.customer_id!==binding.customer_id||fresh.pm_id!==binding.pm_id||
       canonical(launchInvoiceBuyer(fresh.pm,fresh.customer,user.id,buyerOpts))!==canonical(snapshot.buyer))
      fail("LAUNCH_BILLING_CHANGED_REVIEW_REQUIRED");
     const evidence=offSession?await service.renewalEvidence(user,c,binding,provider,bindOpts,buyerOpts):
       await collect(req,user,c.country);
     if(evidence.territory_address_digest!==billingAddressDigest(snapshot.buyer.address))
      fail("LAUNCH_BILLING_CHANGED_REVIEW_REQUIRED");
     context=await rpc("wb_launch_context",{p_user:user.id,p_period:period.id});
     return context;
    },
    claim:({ctx,d})=>call(user,c.id,"claim",{period_id:period.id,customer_id:binding.customer_id,pm_id:binding.pm_id,
     snapshot,decision:d,profile_token:ctx.profile_token,reservation_count:ctx.reservation_count,
     billing_digest:billingDigest,recurring_consent:input.recurring_consent===true,
     ...(input.recurring_consent===true?{recurring_consent_version:CARD_CONSENT_VERSION,recurring_consent_sha:CARD_CONSENT_SHA}:{}),
     recover:input.recover===true}),
    checkpoint:(op,patch)=>call(user,c.id,"checkpoint",{period_id:period.id,token:op.token,...patch}),
    release:async(op,state,proof)=>{
     if(state==="paid"){
      const observed=await provider.read(op.intent_id);
      return settlement(user,c,period.id,op,observed,view);
     }
     return call(user,c.id,"release",{period_id:period.id,token:op.token,state,proof});
    }});
   return {...result,live:false};
  },
  async renewalEvidence(user,c,binding,provider,bindOpts={contractId:c.id},buyerOpts){
   const ctx=await rpc("wb_launch_context",{p_user:user.id,p_period:null});
   if(ctx.profile?.renewal_location_policy!=="bank-and-avs-address")
    fail("LAUNCH_RENEWAL_EVIDENCE_POLICY_REQUIRED");
   const fresh=await provider.binding(user,bindOpts),pm=fresh.pm,address=pm.billing_details?.address;
   if(!fresh.contract_card)fail("LAUNCH_CONTRACT_CARD_REQUIRED");
   const buyer=launchInvoiceBuyer(pm,fresh.customer,user.id,buyerOpts||{expectedPaymentMethod:fresh.pm_id});
   if(fresh.customer_id!==binding.customer_id||fresh.pm_id!==binding.pm_id||
     pm.card?.country!==c.country||address?.country!==c.country||
     !address.line1||!address.postal_code||!address.city||
     pm.card?.checks?.address_line1_check!=="pass"||pm.card?.checks?.address_postal_code_check!=="pass")
    fail("LAUNCH_RENEWAL_LOCATION_UNVERIFIED");
   const addressDigest=billingAddressDigest(buyer.address),territory=qualifyLaunchTerritory(buyer.address,now());
   if(fresh.contract_card.billing_digest!==addressDigest||fresh.contract_card.country!==c.country)
    fail("LAUNCH_CARD_EVIDENCE_CHANGED_UPDATE_REQUIRED");
   if(!validLaunchTerritory(ctx.evidence,c.country,now(),{allowExpired:true})||
     ctx.evidence.territory_address_digest!==addressDigest||!territory.zone)
    fail("LAUNCH_RENEWAL_TERRITORY_CHANGED");
   const evidence={country:c.country,scope:"stripe_sandbox",
    billing_country:c.country,issuer_country:c.country,verified_by:"stripe-bank+avs-address",
    territory_verified:true,territory,territory_address_digest:addressDigest,
    checked_at:territory.qualified_at,valid_until:territory.valid_until};
   return storeAuditedLaunchEvidence(rpc,user,evidence);
  },
  async inspect(user,input){
   authorize(user);const c=await owned(user,input.contract_id);
   if(!uuid(input.period_id))fail("LAUNCH_PERIOD_REQUIRED");
   const view=await call(user,c.id,"view",{period_id:input.period_id});
   if(!view.op?.intent_id)return {state:view.op?.phase||"not_started",provider_verified:false};
   const provider=stripeFactory({authorize:()=>fail("LAUNCH_READ_ONLY")});
   const pi=verifyLaunchIntent(await provider.read(view.op.intent_id),view.op);
   if(pi.status==="succeeded")return settlement(user,c,input.period_id,view.op,pi,view);
   return {state:pi.status==="requires_action"?"authentication_required":pi.status,
    provider_verified:false,financial_execution:false};
  },
  async invoice(user,input){
   const c=await owned(user,input.contract_id);
   if(!uuid(input.period_id))fail("LAUNCH_PERIOD_REQUIRED");
   const view=await call(user,c.id,"view",{period_id:input.period_id});
   const archived=input.credit==="true"?view.credit:view.invoice;
   if(!archived)fail("LAUNCH_INVOICE_NOT_AVAILABLE",404);
   const events=await rpc("wb_launch_action",{p_user:user.id,p_action:"events",p_input:{contract_id:c.id}});
   const match=e=>e.payload?.intent_id===archived.document.intent_id&&
    e.payload?.invoice_number===(archived.document.original_number||archived.number);
   return launchInvoicePdf(archived,{paymentProof:events.find(e=>e.kind==="order"&&match(e))?.payload,
    refundProof:events.find(e=>e.kind==="refund"&&match(e))?.payload});
  },
  async webhook(event){
   const p=event?.data?.object,periodId=p?.metadata?.warboost_launch_period;
   if(!periodId)return false;
   if(event.livemode!==false||!["payment_intent","charge"].includes(p.object)||!uuid(periodId))fail("LAUNCH_TEST_WEBHOOK_REQUIRED");
   const rows=await db("wb_launch_payment_ops?period_id=eq."+periodId+"&select=*"),op=rows?.[0];
   if(!op)fail("LAUNCH_WEBHOOK_OPERATION_NOT_BOUND");
   const u={id:op.user_id,app_metadata:{warboost_contract_test:true}};
   authorize(u);
   const intentId=p.object==="payment_intent"?p.id:typeof p.payment_intent==="string"?p.payment_intent:p.payment_intent?.id;
   if(op.intent_id&&op.intent_id!==intentId)fail("LAUNCH_WEBHOOK_OPERATION_NOT_BOUND");
   if(!op.intent_id){
    const provider=stripeFactory({authorize:()=>fail("LAUNCH_READ_ONLY")});
    const pi=verifyLaunchIntent(await provider.read(intentId),{...op,intent_id:intentId});
    if(pi.status==="succeeded")fail("LAUNCH_EXTERNAL_CAPTURE_REQUIRES_REVIEW");
    await call(u,op.contract_id,"observe_bind",{period_id:periodId,intent_id:pi.id});
   }
   await service.inspect(u,{contract_id:op.contract_id,period_id:periodId});
   return true;
  },
  async renew(){
   isolate();
   if(env("WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED")!=="true")return {processed:0};
   const rows=await rpc("wb_launch_due",{}),p=rows?.[0];if(!p)return {processed:0};
   const actor=await rpc("wb_launch_recipient",{p_user:p.user_id});
   const user={id:p.user_id,app_metadata:{warboost_contract_test:actor?.test_authorized===true}};
   try{
    const r=await service.pay(user,{contract_id:p.contract_id,period_id:p.period_id,confirmed:true},null,{offSession:true});
    return {processed:1,state:r.state,executed:false};
   }catch(e){
    // Pre-provider refusal: park the period (no loop, no debit). Errors after
    // a provider call keep the op lease/phase for read-only reconciliation.
    const reason=/^LAUNCH_[A-Z0-9_]{1,80}$/.test(e?.code||"")?e.code:"LAUNCH_RENEWAL_REVIEW_REQUIRED";
    const b=await call(user,p.contract_id,"block",{period_id:p.period_id,reason});
    return {processed:1,state:b.blocked?"review_required":"pending_review",reason,executed:false};
   }
  }
 };
 return service;
}
