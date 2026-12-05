// Candidate-only SetupIntent flow. No Customer default change, no attach call,
// no PaymentIntent, no debit. A card becomes usable for renewals only after the
// server re-reads a succeeded TEST SetupIntent bound to this contract and finds
// complete billing details with positive AVS results.
import {createHash} from "node:crypto";
import {billingRpc,env} from "./billing-store.js";
import {createLaunchStripe} from "./launch-stripe.js";
import {resolveLaunchBilling} from "./launch-billing-address.js";
import {qualifyLaunchTerritory} from "./launch-territory.js";
import {testPaymentElementPublicKey} from "./stripe-test.js";
// One versioned recurring-payment consent shared by the initial payment and
// any later card replacement. Its SHA is pinned in migration V2.5.42.
export const CARD_CONSENT_VERSION="launch-recurring-card-fr-v1";
export const CARD_CONSENT="TEST uniquement : j’autorise WarBoost à enregistrer cette carte pour ce contrat et à l’utiliser pour les paiements récurrents WarBoost PRO de 4,99 EUR par mois, jamais avant l’échéance calculée par le serveur, sous réserve des contrôles et jusqu’à résiliation ou rétractation. Enregistrer ou remplacer la carte ne déclenche aucun paiement. Une authentification supplémentaire peut être demandée.";
export const CARD_CONSENT_SHA=createHash("sha256").update(CARD_CONSENT).digest("hex");
export const recurringConsent=()=>({version:CARD_CONSENT_VERSION,text:CARD_CONSENT,sha256:CARD_CONSENT_SHA});
const fail=(code,status=409)=>{throw Object.assign(Error(code),{code,status})};
const id=x=>typeof x==="string"?x:x?.id;
const uuid=x=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x||"");
export function verifiedSetup(si,a,user){
 if(si?.object!=="setup_intent"||si.livemode!==false||!a?.setup_id||si.id!==a.setup_id||id(si.customer)!==a.customer_id||
  si.usage!=="off_session"||si.metadata?.warboost_launch_setup!==a.nonce||
  si.metadata?.warboost_contract_id!==a.contract_id||si.metadata?.warboost_user_id!==user.id)
  fail("LAUNCH_SETUP_BINDING_MISMATCH");
 return si;
}
// Pure evidence gate, exported for tests. Customer declarations never replace
// card billing details, and setup success never counts as AVS success.
export function cardEvidence(customer,pm,user,contract,now){
 const billing=resolveLaunchBilling(customer,pm,user.id,{expectedPaymentMethod:pm?.id});
 const pa=pm.billing_details?.address,avs=pm.card?.checks||{};
 const reasons=[];
 if(!pm.billing_details?.name||!pa?.line1||!pa.city||!pa.postal_code||!pa.country)reasons.push("LAUNCH_CARD_BILLING_DETAILS_INCOMPLETE");
 if(avs.address_line1_check!=="pass"||avs.address_postal_code_check!=="pass")reasons.push("LAUNCH_CARD_AVS_NOT_PASSED");
 if(!pm.card?.country||pa?.country!==pm.card.country)reasons.push("LAUNCH_CARD_COUNTRY_MISMATCH");
 if(pa?.country&&pa.country!==contract.country)reasons.push("LAUNCH_CARD_CONTRACT_COUNTRY_CHANGED");
 let q=null;
 try{q=qualifyLaunchTerritory(billing.buyer.address,now)}catch{}
 if(!q?.zone)reasons.push("LAUNCH_CARD_TERRITORY_UNQUALIFIED");
 return {ok:reasons.length===0,reasons,billing,territory:q,avs};
}
export function createLaunchCard({isolate,rpc=billingRpc,stripeFactory=createLaunchStripe,now=()=>Date.now()}){
 const authorize=u=>{
  isolate(u);
  if(!u||!uuid(env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID"))||u.id!==env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID")||
    env("WARBOOST_LAUNCH_STRIPE_TEST_ENABLED")!=="true")
   fail("LAUNCH_CARD_OPERATOR_REQUIRED",403);
 };
 const call=(u,c,action,input={})=>rpc("wb_launch_card",{p_user:u.id,p_contract:c,p_action:action,p_input:input});
 // SQL rows use setup_intent_id; normalise once so every check reads the same field.
 const norm=(a,contractId)=>a?{...a,setup_id:a.setup_id||a.setup_intent_id||null,contract_id:contractId}:null;
 const provider=u=>stripeFactory({rpc,authorize:()=>authorize(u)});
 const owned=(u,contractId)=>{
  if(!uuid(contractId))fail("LAUNCH_CONTRACT_REQUIRED",400);
  return rpc("wb_launch_action",{p_user:u.id,p_action:"document",p_input:{contract_id:contractId}});
 };
 const service={
  available(user){try{authorize(user);return true}catch{return false}},
  async start(user,input){
   authorize(user);
   if(Object.keys(input).some(k=>!["action","contract_id","confirmed","recurring_consent","consent_sha","retry_existing_create"].includes(k))||
    input.confirmed!==true||input.recurring_consent!==true||input.consent_sha!==CARD_CONSENT_SHA)
    fail("LAUNCH_CARD_CONSENT_REQUIRED",428);
   await owned(user,input.contract_id);
   const bank=provider(user),customer=await bank.customerFor(user);
   let a=norm(await call(user,input.contract_id,"begin",{customer_id:customer.id,confirmed:true,
    consent_version:CARD_CONSENT_VERSION,consent_sha:CARD_CONSENT_SHA}),input.contract_id);
   if(a.create_allowed||(!a.setup_id&&input.retry_existing_create===true)){
    // Nonce persisted before the external call; Stripe idempotency key derives
    // from it, so an explicit retry returns the same SetupIntent.
    const si=await bank.setupCreate(a,user);
    verifiedSetup(si,{...a,setup_id:si.id},user);
    await call(user,input.contract_id,"bind",{nonce:a.nonce,setup_id:si.id});
    a={...a,setup_id:si.id};
   }
   if(!a.setup_id)fail("LAUNCH_SETUP_CREATE_AMBIGUOUS_REVIEW_REQUIRED");
   const si=verifiedSetup(await bank.setupRead(a.setup_id),a,user);
   if(si.status==="succeeded")return service.finish(user,{contract_id:input.contract_id,confirmed:true});
   if(!["requires_payment_method","requires_confirmation","requires_action"].includes(si.status))
    return {state:si.status,card_changed:false,financial_execution:false};
   const key=testPaymentElementPublicKey();
   if(!key||typeof si.client_secret!=="string"||!si.client_secret.startsWith(si.id+"_secret_"))
    fail("LAUNCH_TEST_SETUP_CLIENT_REQUIRED");
   return {state:"setup_ready",publishable_key:key,client_secret:si.client_secret,
    consent:CARD_CONSENT,card_changed:false,financial_execution:false};
  },
  async finish(user,input){
   authorize(user);
   if(input.confirmed!==true||Object.keys(input).some(k=>!["action","contract_id","confirmed"].includes(k)))
    fail("LAUNCH_CARD_CONFIRMATION_REQUIRED",428);
   const contract=await owned(user,input.contract_id);
   const a=norm((await call(user,input.contract_id,"read")).attempt,input.contract_id);
   if(!a?.setup_id)fail("LAUNCH_SETUP_CREATE_AMBIGUOUS_REVIEW_REQUIRED");
   const bank=provider(user),si=verifiedSetup(await bank.setupRead(a.setup_id),a,user);
   if(si.status!=="succeeded")return {state:si.status==="requires_action"?"authentication_required":si.status,
    card_changed:false,financial_execution:false};
   const customer=await bank.customerFor(user);
   if(customer.id!==a.customer_id)fail("LAUNCH_SETUP_BINDING_MISMATCH");
   const pm=await bank.methodRead(id(si.payment_method));
   if(id(pm.customer)!==customer.id)fail("LAUNCH_PAYMENT_METHOD_OWNER_MISMATCH");
   const ev=cardEvidence(customer,pm,user,contract,now());
   if(!ev.ok){
    // Previous valid contract card (if any) is kept untouched.
    await call(user,input.contract_id,"pending",{nonce:a.nonce,reasons:ev.reasons});
    return {state:"evidence_pending",card_changed:false,financial_execution:false,reason:ev.reasons[0],reasons:ev.reasons};
   }
   const r=await call(user,input.contract_id,"activate",{nonce:a.nonce,setup_id:si.id,pm_id:pm.id,
    country:pm.billing_details.address.country,billing_digest:ev.billing.digest,consent_sha:CARD_CONSENT_SHA,
    territory_rule:ev.territory.rule,customer_id:customer.id,provider_verified:true,livemode:false,
    setup_status:si.status,avs_line1:ev.avs.address_line1_check,avs_postal:ev.avs.address_postal_code_check});
   return {...r,financial_execution:false,location_refresh_required:true};
  },
  async status(user,contractId){
   authorize(user);await owned(user,contractId);
   const s=await call(user,contractId,"read"),card=s.card;
   if(!card)return {state:s.attempt?.state||"not_configured",setup_pending:!!s.attempt,consent:recurringConsent()};
   const pm=await provider(user).methodRead(card.pm_id);
   if(id(pm.customer)!==card.customer_id||pm.livemode!==false)return {state:"review_required",consent:recurringConsent()};
   // Only non-sensitive display fields; never billing address or fingerprint.
   return {state:"active",brand:typeof pm.card?.brand==="string"?pm.card.brand.slice(0,20):null,
    last4:/^\d{4}$/.test(pm.card?.last4||"")?pm.card.last4:null,
    exp_month:Number.isInteger(pm.card?.exp_month)?pm.card.exp_month:null,
    exp_year:Number.isInteger(pm.card?.exp_year)?pm.card.exp_year:null,
    country:card.country,updated_at:card.updated_at,setup_pending:!!s.attempt,consent:recurringConsent()};
  },
  async bindObserved(event){
   // Signed TEST webhook can only record which SetupIntent belongs to an
   // already persisted attempt. It never activates a card.
   isolate();
   const si=event?.data?.object;
   if(event?.livemode!==false||si?.livemode!==false||si.object!=="setup_intent"||
    !uuid(si.metadata?.warboost_contract_id)||!uuid(si.metadata?.warboost_user_id))fail("LAUNCH_TEST_SETUP_EVENT_REQUIRED");
   const user={id:si.metadata.warboost_user_id,app_metadata:{warboost_contract_test:true}};
   authorize(user);
   const a=norm((await call(user,si.metadata.warboost_contract_id,"read")).attempt,si.metadata.warboost_contract_id);
   if(!a||a.nonce!==si.metadata.warboost_launch_setup)fail("LAUNCH_SETUP_BINDING_MISMATCH");
   if(a.setup_id===si.id)return true;
   const observed=await provider(user).setupRead(si.id);
   verifiedSetup(observed,{...a,setup_id:si.id},user);
   await call(user,a.contract_id,"bind",{nonce:a.nonce,setup_id:si.id});
   return true;
  }
 };
 return service;
}
