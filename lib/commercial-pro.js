import crypto from "node:crypto";
import {env,billingRpc,billingRow,billingError,getSubscription,getLiveLedgerSubscription,effectiveSubscription,billingDb} from "./billing-store.js";
import {commercialConfig,checkedTestConfig,checkedLiveConfig,checkedLiveProviderConfig,providerRequest,liveProviderRequest,verifiedProviderPrice,priceMatches,testPriceId,testProductId,livePriceId,liveProductId,liveApprovedBillingCountries,livePortalConfigurationId,assertBillingCountryAllowed,billingAppUrl,stableUrl,stripeCheckoutUrl,stripePortalUrl,PRO_PLAN,COMMERCIAL_CONSENT_VERSION} from "./stripe-test.js";
export {commercialConfig,PRO_PLAN,getSubscription};
// TEST/LIVE ledger (warboost_subscriptions) plus the earlier LIVE ledger. Each row
// is still verified by subscriptionActive (mode, exact price/product, status, period).
export async function getVerifiedSubscription(userId){
  const rows=effectiveSubscription(await Promise.all([getSubscription(userId),getLiveLedgerSubscription(userId)]));
  return rows.find(row=>subscriptionActive(row))||rows.find(row=>row.livemode===true)||rows[0]||null;
}

export function subscriptionActive(row,now=Date.now()){
  const idsMatch=row?.livemode===true?row?.stripe_price_id===livePriceId()&&row?.stripe_product_id===liveProductId():
    row?.livemode===false&&row?.stripe_price_id===testPriceId()&&row?.stripe_product_id===testProductId();
  return idsMatch&&row?.plan==="pro"&&
    row?.status==="active"&&Number.isFinite(Date.parse(row?.current_period_end))&&Date.parse(row.current_period_end)>now;
}
export async function commercialStatusForUser(user){
  const sub=await getVerifiedSubscription(user?.id);
  return {...commercialConfig(),active:subscriptionActive(sub),status:sub?.status||"free",subscription:sub?{plan:sub.plan,status:sub.status,cancel_at_period_end:Boolean(sub.cancel_at_period_end),current_period_end:sub.current_period_end}:null};
}
const normalizeCountry=value=>String(value||"").trim().toUpperCase();
const providerFor=mode=>mode==="live"?liveProviderRequest:providerRequest;
const testCheckoutSlot=async userId=>billingRpc("warboost_claim_checkout",{p_user_id:userId});
const liveCheckoutSlot=async userId=>billingRpc("warboost_live_claim_checkout",{p_user_id:userId});
function validateLiveConsent(consent){
  const cfg=checkedLiveConfig(),version=String(consent?.commercial_consent_version||"");
  const country=normalizeCountry(consent?.billing_country);
  if(consent?.commercial_consent_accepted!==true||version!==COMMERCIAL_CONSENT_VERSION)
    throw billingError("COMMERCIAL_CONSENT_REQUIRED","Veuillez accepter les conditions de l’abonnement avant de continuer.",428);
  if(!/^[A-Z]{2}$/.test(country)||!liveApprovedBillingCountries().includes(country))
    throw billingError("BILLING_COUNTRY_NOT_APPROVED","Le pays de facturation doit être renseigné et autorisé avant la souscription.",403);
  if(consent.residence_confirmed!==true||normalizeCountry(consent.residence_country)!==country)
    throw billingError("RESIDENCE_CONFIRMATION_REQUIRED","Confirmez votre pays de résidence et de facturation.",428);
  const terms=cfg.terms_url,privacy=cfg.privacy_url;
  if(!stableUrl(terms)||!stableUrl(privacy))throw billingError("LIVE_LEGAL_REQUIREMENTS_MISSING","Les pages légales HTTPS sont requises avant toute souscription LIVE.",503);
  return {version,terms,privacy,country};
}
export async function recordLiveConsent(user,consent){
  const consentEventId=crypto.randomUUID();
  const saved=await billingRpc("warboost_live_record_commercial_consent",{p_consent_event_id:consentEventId,
    p_user_id:user.id,p_consent_version:consent.version,
    p_terms_url:consent.terms,p_privacy_url:consent.privacy,p_billing_country:consent.country});
  if(saved!==consentEventId)throw billingError("COMMERCIAL_CONSENT_NOT_RECORDED","Le consentement n’a pas pu être enregistré.",503);
  const rows=await billingDb(`warboost_live_commercial_consents?consent_event_id=eq.${encodeURIComponent(consentEventId)}&select=*&limit=1`);
  const row=rows?.[0];
  if(row?.consent_event_id!==consentEventId||row?.user_id!==user.id||row?.consent_version!==consent.version||
     row?.billing_country!==consent.country||row?.terms_url!==consent.terms||row?.privacy_url!==consent.privacy||
     !Number.isFinite(Date.parse(row?.accepted_at||"")))
    throw billingError("COMMERCIAL_CONSENT_NOT_CONFIRMED","Le consentement commercial n’a pas été confirmé par le serveur.",409);
  return row;
}
export async function verifiedLiveBillingPortalConfiguration(){
  const id=livePortalConfigurationId();
  if(!/^bpc_[A-Za-z0-9]+$/.test(id))
    throw billingError("LIVE_PORTAL_CONFIGURATION_REQUIRED","Configuration de portail LIVE sans modification d’adresse requise.",503);
  const config=await liveProviderRequest(`billing_portal/configurations/${encodeURIComponent(id)}`);
  const updates=config.features?.customer_update;
  const addressCanChange=updates?.enabled===true&&
    (!Array.isArray(updates.allowed_updates)||updates.allowed_updates.includes("address"));
  if(config.id!==id||config.object!=="billing_portal.configuration"||!updates||
     typeof updates.enabled!=="boolean"||addressCanChange)
    throw billingError("LIVE_PORTAL_ADDRESS_UPDATES_ENABLED","Le portail LIVE autorise ou ne permet pas de vérifier les changements d’adresse.",503);
  const cancellation=config.features.subscription_cancel;
  if(config.active!==true||cancellation?.enabled!==true||cancellation.mode!=="at_period_end")
    throw billingError("LIVE_PORTAL_CANCELLATION_REQUIRED","Résiliation à échéance indisponible. Contactez support@warboost.fr.",503);
  return config;
}
export async function createCheckoutForUser(user,{mode=commercialConfig().mode,commercialConsent=null,billingCountry=null}={}){
  const live=mode==="live",cfg=live?checkedLiveConfig():checkedTestConfig();
  // The country is only a prefilter. The native Stripe block checks the final
  // address; LIVE stays closed until that account setting and the portal guard
  // have both been confirmed.
  const country=assertBillingCountryAllowed(live?commercialConsent?.billing_country:billingCountry,mode);
  if(!live&&!cfg.test_checkout_enabled)
    throw billingError("TEST_MANAGED_PAYMENTS_NOT_ENABLED","Checkout Managed Payments TEST n’est pas activé.",403);
  const consentInput=live?validateLiveConsent(commercialConsent):null;
  if(live)await verifiedLiveBillingPortalConfiguration();
  await verifiedProviderPrice(mode);
  const consent=live?await recordLiveConsent(user,consentInput):null;
  const provider=providerFor(mode),priceId=live?livePriceId():testPriceId();
  // A DB lease plus a persistent nonce works across processes, tabs and serverless instances.
  const slot=await (live?liveCheckoutSlot(user.id):testCheckoutSlot(user.id));
  if(slot.state==="blocked")throw billingError("PRO_SUBSCRIPTION_EXISTS","Un abonnement existe déjà. Utilisez le portail client.",409);
  if(slot.state==="busy")throw billingError("CHECKOUT_IN_PROGRESS","Une préparation est déjà en cours. Réessayez dans quelques secondes.",409);
  if(slot.state==="open"&&stripeCheckoutUrl(slot.url))return {url:slot.url,plan:{...PRO_PLAN},test:!live,live,mode};
  let customer=slot.customer_id;
  if(!customer){
    const c=await provider("customers",{method:"POST",params:{"metadata[warboost_user_id]":user.id},idempotencyKey:`wb-${mode}-customer-${user.id}`});
    if(c.object!=="customer"||c.livemode!==live)throw billingError("STRIPE_CUSTOMER_MODE_MISMATCH","Le client Stripe ne correspond pas au mode demandé.",502);
    customer=c.id;
    await billingRpc(live?"warboost_live_link_customer":"warboost_link_customer",{p_user_id:user.id,p_nonce:slot.nonce,p_customer_id:customer});
  }
  const subscriptions=await provider(`subscriptions?customer=${encodeURIComponent(customer)}&status=all&limit=100`);
  if(subscriptions.has_more||subscriptions.data?.some(s=>!["canceled","incomplete_expired"].includes(s.status)))
    throw billingError("PRO_SUBSCRIPTION_EXISTS","Un abonnement Stripe existe déjà. Utilisez le portail client.",409);
  const billingMode=live?"live":"test",params={mode:"subscription","line_items[0][price]":priceId,"line_items[0][quantity]":"1",customer,
    success_url:`${billingAppUrl()}/?billing=${billingMode}-success`,
    cancel_url:`${billingAppUrl()}/?billing=${billingMode}-cancel`,client_reference_id:String(user.id),
    billing_address_collection:"required","managed_payments[enabled]":"true",
    "metadata[user_id]":String(user.id),"metadata[warboost_checkout_model]":"managed_payments",
    "subscription_data[metadata][user_id]":String(user.id),
    "subscription_data[metadata][warboost_checkout_model]":"managed_payments"};
  if(live){
    params["subscription_data[metadata][billing_country]"]=country;
    params["metadata[commercial_consent_version]"]=COMMERCIAL_CONSENT_VERSION;
    params["subscription_data[metadata][commercial_consent_version]"]=COMMERCIAL_CONSENT_VERSION;
  }
  const session=await provider("checkout/sessions",{method:"POST",params,idempotencyKey:`wb-${mode}-checkout-${user.id}-${slot.nonce}`});
  if(!stripeCheckoutUrl(session.url)||session.livemode!==live)throw billingError("CHECKOUT_URL_MISSING","URL Stripe Checkout invalide pour le mode demandé.",502);
  await billingRpc(live?"warboost_live_finish_checkout":"warboost_finish_checkout",{p_user_id:user.id,p_nonce:slot.nonce,p_session_id:session.id,p_url:session.url});
  return {url:session.url,plan:{...PRO_PLAN},test:!live,live,mode,payments_enabled:cfg.live_payments_enabled===true};
}
export async function createPortalForUser(user,{mode=commercialConfig().mode}={}){
  const live=mode==="live",cfg=commercialConfig();
  if(live)checkedLiveProviderConfig({webhook:true});else checkedTestConfig();
  if(live&&!cfg.stable_domain)throw billingError("LIVE_APP_URL_REQUIRED","Une URL HTTPS stable est requise pour le portail LIVE.",503);
  const portalConfiguration=live?await verifiedLiveBillingPortalConfiguration():null;
  const account=await billingRow("warboost_billing_accounts","user_id",user.id);
  const customer=account?.[live?"stripe_live_customer_id":"stripe_customer_id"];
  if(!customer)throw billingError("BILLING_CUSTOMER_MISSING",`Aucun client Stripe ${live?"LIVE":"TEST"} lié à votre compte.`,409);
  const params={customer,return_url:`${billingAppUrl()}/?billing=${live?"live":"test"}-portal-return`};
  if(live)params.configuration=portalConfiguration.id;
  const session=await providerFor(mode)("billing_portal/sessions",{method:"POST",params});
  if(!stripePortalUrl(session.url)||session.livemode!==live)throw billingError("BILLING_PORTAL_URL_MISSING","URL du portail Stripe invalide pour le mode demandé.",502);
  return {url:session.url,test:!live,live,mode};
}
export function verifyWebhookSignature(raw,header,nowMs=Date.now(),mode="test"){
  const secret=mode==="live"?env("STRIPE_LIVE_WEBHOOK_SECRET"):env("STRIPE_WEBHOOK_SECRET");if(!secret)return false;
  const parts=String(header||"").split(",").map(s=>s.trim().split("="));
  const ts=Number(parts.find(([k])=>k==="t")?.[1]);
  if(!Number.isInteger(ts)||ts<=0||Math.abs(nowMs-ts*1000)>300000)return false;
  const payload=Buffer.isBuffer(raw)?raw:Buffer.from(String(raw),"utf8");
  const expected=crypto.createHmac("sha256",secret).update(Buffer.concat([Buffer.from(`${ts}.`),payload])).digest();
  return parts.some(([k,v])=>{if(k!=="v1"||!/^[a-f0-9]{64}$/i.test(v||""))return false;return crypto.timingSafeEqual(expected,Buffer.from(v,"hex"))});
}
const supported=new Set(["checkout.session.completed","checkout.session.async_payment_succeeded","customer.subscription.created","customer.subscription.updated","customer.subscription.deleted","invoice.paid","invoice.payment_succeeded","invoice.payment_failed"]);
const idOf=v=>typeof v==="string"?v:v?.id||null;
function periodEnd(sub,item){const n=Number(item?.current_period_end||sub.current_period_end||sub.trial_end);return Number.isFinite(n)&&n>0?new Date(n*1000).toISOString():null}
// Additional safeguard only. Link can change the address before this event arrives.
// Never infer residence from the issuing bank or revoke the current paid period.
async function stopRenewal(sub,key){
  if(sub.cancel_at_period_end===true)return;
  const updated=await liveProviderRequest(`subscriptions/${encodeURIComponent(sub.id)}`,{
    method:"POST",params:{cancel_at_period_end:"true"},idempotencyKey:`wb-stop-${sub.id}-${key}`
  });
  if(updated.id!==sub.id||idOf(updated.customer)!==idOf(sub.customer)||updated.cancel_at_period_end!==true)
    throw billingError("RENEWAL_STOP_UNCONFIRMED","Arrêt non confirmé. Contactez support@warboost.fr.",503);
}
function ownedManagedPlan(sub,customer,userId){
  const items=sub?.items?.data;
  return sub?.livemode===true&&sub.object==="subscription"&&idOf(sub.customer)===customer&&
    sub.metadata?.user_id===userId&&sub.metadata.warboost_checkout_model==="managed_payments"&&
    !sub.items?.has_more&&items?.length===1&&items[0].quantity===1&&priceMatches(items[0].price,"live");
}
export async function reportMove(user,body){
  checkedLiveProviderConfig({webhook:true});
  if(body.confirmed!==true)throw billingError("MOVE_CONFIRMATION_REQUIRED","Confirmation requise.",428);
  const account=await billingRow("warboost_billing_accounts","user_id",user.id);
  const row=await getVerifiedSubscription(user.id);
  if(!account?.stripe_live_customer_id||row?.livemode!==true||row.stripe_customer_id!==account.stripe_live_customer_id||!row.stripe_subscription_id)
    throw billingError("SUBSCRIPTION_NOT_FOUND","Contactez support@warboost.fr.",404);
  const sub=await liveProviderRequest(`subscriptions/${encodeURIComponent(row.stripe_subscription_id)}`);
  if(sub.id!==row.stripe_subscription_id||!ownedManagedPlan(sub,account.stripe_live_customer_id,user.id)||sub.status!=="active")
    throw billingError("SUBSCRIPTION_NOT_VERIFIED","Contactez support@warboost.fr.",409);
  await stopRenewal(sub,crypto.randomUUID());
  return {cancel_at_period_end:true};
}
// Basil no longer includes invoice.paid. Verify the payment itself, not a
// manually marked paid invoice. All reads use the dedicated LIVE account.
async function verifiedInvoicePayment(invoiceId,customer,subscription){
  const invoice=await liveProviderRequest(`invoices/${encodeURIComponent(invoiceId)}?expand[]=payments`);
  const payments=invoice.payments;
  return invoice.id===invoiceId&&invoice.object==="invoice"&&invoice.status==="paid"&&
    idOf(invoice.customer)===customer&&idOf(invoice.parent?.subscription_details?.subscription||invoice.subscription)===subscription&&
    invoice.amount_paid>0&&invoice.amount_remaining===0&&!payments?.has_more&&Array.isArray(payments?.data)&&
    payments.data.filter(p=>p.status==="paid"&&p.payment?.type==="payment_intent"&&idOf(p.payment.payment_intent)&&
      p.currency===invoice.currency&&Number.isSafeInteger(p.amount_paid)&&p.amount_paid>0)
      .reduce((sum,p)=>sum+p.amount_paid,0)===invoice.amount_paid;
}
export async function processWebhook(raw,signatureHeader,mode="test"){
  const live=mode==="live";
  if(live)checkedLiveProviderConfig({webhook:true});else checkedTestConfig();
  if(!verifyWebhookSignature(raw,signatureHeader,Date.now(),mode))throw billingError("INVALID_WEBHOOK_SIGNATURE","Signature Stripe invalide.",400);
  let event;try{event=JSON.parse(Buffer.isBuffer(raw)?raw.toString("utf8"):String(raw))}catch{throw billingError("INVALID_WEBHOOK_JSON","Événement invalide.",400)}
  if(!/^evt_[a-zA-Z0-9_]+$/.test(event?.id||"")||typeof event.type!=="string"||!Number.isInteger(event.created))throw billingError("INVALID_WEBHOOK_EVENT","Événement incomplet.",400);
  if(event.livemode!==live)throw billingError(live?"STRIPE_TEST_EVENT_REJECTED":"STRIPE_LIVE_EVENT_REJECTED",live?"Événement TEST refusé sur le canal LIVE.":"Événement LIVE refusé sur le canal TEST.",400);
  const obj=event.data?.object||{},customer=idOf(obj.customer),subscription=obj.object==="subscription"?obj.id:idOf(obj.subscription||obj.parent?.subscription_details?.subscription);
  if(live&&((event.type==="customer.updated"&&obj.object==="customer")||
    (event.type==="invoice.upcoming"&&obj.object==="invoice"&&subscription))){
    const ownerId=event.type==="customer.updated"?obj.id:customer;
    if(!ownerId)return {ok:true,ignored:true};
    const account=await billingRow("warboost_billing_accounts","stripe_live_customer_id",ownerId);
    if(!account)return {ok:true,ignored:true};
    const row=await getVerifiedSubscription(account.user_id);
    if(!row?.livemode||row.stripe_customer_id!==ownerId||!row.stripe_subscription_id)return {ok:true,ignored:true};
    if(subscription&&subscription!==row.stripe_subscription_id)return {ok:true,ignored:true};
    const current=await liveProviderRequest(`customers/${encodeURIComponent(ownerId)}`);
    if(current.id!==ownerId)throw billingError("CUSTOMER_NOT_VERIFIED","Client non vérifié.");
    const sub=await liveProviderRequest(`subscriptions/${encodeURIComponent(row.stripe_subscription_id)}`);
    if(sub.id!==row.stripe_subscription_id||!ownedManagedPlan(sub,ownerId,account.user_id))return {ok:true,ignored:true};
    const country=normalizeCountry(current.address?.country);
    if(["active","past_due"].includes(sub.status)&&(!liveApprovedBillingCountries().includes(country)||country!==sub.metadata.billing_country)){
      await stopRenewal(sub,event.id);
      return {ok:true,cancel_at_period_end:true};
    }
    return {ok:true,ignored:true};
  }
  const token=crypto.randomUUID();
  const prefix=live?"warboost_live_":"warboost_",ledger=live?"warboost_live_billing_events":"warboost_billing_events";
  const claim=await billingRpc(`${prefix}begin_billing_event`,{p_event_id:event.id,p_event_type:event.type,p_created:event.created,p_customer:customer,p_subscription:subscription,p_token:token});
  if(claim.state==="processed")return {ok:true,duplicate:true};
  if(claim.state==="busy")throw billingError("BILLING_EVENT_BUSY","Événement en cours, nouvelle livraison requise.",409);
  let account=null,locked=false;
  try{
    if(!supported.has(event.type)||!customer||!subscription){
       await billingRpc(`${prefix}end_billing_event`,{p_event_id:event.id,p_token:token,p_status:"ignored",p_error:null});
      return {ok:true,ignored:true};
    }
    account=await billingRow("warboost_billing_accounts",live?"stripe_live_customer_id":"stripe_customer_id",customer);
    if(!account){
      await billingRpc(`${prefix}end_billing_event`,{p_event_id:event.id,p_token:token,p_status:"ignored",p_error:"UNLINKED_CUSTOMER"});
      return {ok:true,ignored:true};
    }
    await billingDb(`${ledger}?event_id=eq.${encodeURIComponent(event.id)}&processing_token=eq.${encodeURIComponent(token)}`,{
      method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({user_id:account.user_id})
    });
    locked=await billingRpc("warboost_lock_billing_account",{p_user_id:account.user_id,p_token:token});
    if(!locked)throw billingError("BILLING_ACCOUNT_BUSY","Synchronisation en cours, nouvelle livraison requise.",409);
    // Read Stripe's CURRENT state, not the delayed event snapshot; serialize per customer.
    const provider=providerFor(mode),sub=await provider(`subscriptions/${encodeURIComponent(subscription)}`);
    if(idOf(sub.customer)!==customer||(sub.metadata?.user_id&&sub.metadata.user_id!==account.user_id)||
       (obj.client_reference_id&&obj.client_reference_id!==account.user_id))
      throw billingError("BILLING_OWNER_MISMATCH","Compte de facturation incompatible.",400);
    const items=sub.items?.data||[],item=items[0];
    const prior=await billingRow("warboost_subscriptions","user_id",account.user_id);
    const alreadyLinked=prior?.stripe_subscription_id===sub.id&&prior?.plan==="pro"&&prior?.livemode===live;
    const managedCheckout=sub.metadata?.warboost_checkout_model==="managed_payments";
    const paidCheckout=["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type)&&
      obj.object==="checkout.session"&&obj.mode==="subscription"&&obj.payment_status==="paid"&&
      obj.metadata?.warboost_checkout_model==="managed_payments"&&managedCheckout;
    const paidInvoice=["invoice.paid","invoice.payment_succeeded"].includes(event.type)&&
      obj.object==="invoice"&&obj.status==="paid"&&(obj.paid===true||obj.paid===undefined)&&Number(obj.amount_paid)>0&&managedCheckout;
    // A linked subscription alone cannot extend a paid LIVE period. A delayed
    // receipt must not validate a different (unpaid) latest invoice.
    const until=periodEnd(sub,item);
    const evidenceCountry=normalizeCountry(paidCheckout?obj.customer_details?.address?.country:obj.customer_address?.country);
    const currentReceipt=live&&commercialConfig().activation_requirements.live.country_controls_ready&&(paidCheckout||paidInvoice)&&Boolean(idOf(sub.latest_invoice))&&
      idOf(sub.latest_invoice)===(paidCheckout?idOf(obj.invoice):obj.id)&&
      (paidInvoice||Number(obj.amount_total)>0)&&liveApprovedBillingCountries().includes(evidenceCountry)&&
      evidenceCountry===sub.metadata?.billing_country&&
      await verifiedInvoicePayment(idOf(sub.latest_invoice),customer,sub.id);
    const retainOnly=live&&alreadyLinked&&!currentReceipt;
    const paidEnd=retainOnly?prior.current_period_end:until;
    const paymentVerified=live?(currentReceipt||retainOnly):(paidCheckout||paidInvoice||alreadyLinked);
    const countryAllowed=!live||retainOnly||
      (managedCheckout&&commercialConfig().activation_requirements.live.country_controls_ready);
    const expected=sub.livemode===live&&sub.items?.has_more!==true&&items.length===1&&item.quantity===1&&priceMatches(item.price,mode);
    const verified=expected&&(managedCheckout||alreadyLinked)&&paymentVerified&&countryAllowed;
    const eligibleStatus=sub.status==="active"&&(!live||Date.parse(paidEnd)>Date.now());
    const outcome=await billingRpc(live?"warboost_live_apply_billing_snapshot":"warboost_apply_billing_snapshot",{p_user_id:account.user_id,p_token:token,p_event_id:event.id,p_created:event.created,
      p_customer:customer,p_subscription:sub.id,p_price:item?.price?.id||null,p_product:idOf(item?.price?.product),
      p_plan:verified&&eligibleStatus?"pro":"free",p_status:sub.status||"inactive",p_cancel:Boolean(sub.cancel_at_period_end),p_period_end:paidEnd});
    await billingRpc(`${prefix}end_billing_event`,{p_event_id:event.id,p_token:token,p_status:outcome?"processed":"ignored",p_error:null});
    return {ok:true,processed:Boolean(outcome),ignored:!outcome,access_granted:Boolean(outcome)&&verified&&eligibleStatus};
  }catch(error){
    // Only a fixed error code, never the event body, email, card data or provider message.
    try{await billingRpc(`${prefix}end_billing_event`,{p_event_id:event.id,p_token:token,p_status:"failed",p_error:error.code||"BILLING_INTERNAL_ERROR"})}catch{}
    throw error;
  }finally{
    if(locked)try{await billingRpc("warboost_unlock_billing_account",{p_user_id:account.user_id,p_token:token})}catch{}
  }
}
export async function readRawBody(req){
  if(Buffer.isBuffer(req.rawBody)){
    if(req.rawBody.length>1024*1024)throw billingError("BODY_TOO_LARGE","Corps trop volumineux.",413);
    return req.rawBody;
  }
  if(typeof req.rawBody==="string"){
    const bytes=Buffer.from(req.rawBody,"utf8");
    if(bytes.length>1024*1024)throw billingError("BODY_TOO_LARGE","Corps trop volumineux.",413);
    return bytes;
  }
  if(typeof req.body==="string"){
    const bytes=Buffer.from(req.body,"utf8");
    if(bytes.length>1024*1024)throw billingError("BODY_TOO_LARGE","Corps trop volumineux.",413);
    return bytes;
  }
  // Parsed JSON is NOT reconstructed: the signed byte representation must stay intact.
  if(req.body&&typeof req.body==="object")throw billingError("RAW_BODY_REQUIRED","Corps brut Stripe requis.",400);
  const chunks=[];let size=0;
  if(req&&typeof req[Symbol.asyncIterator]==="function"){
    for await(const chunk of req){
      const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
      size+=bytes.length;
      if(size>1024*1024)throw billingError("BODY_TOO_LARGE","Corps trop volumineux.",413);
      chunks.push(bytes);
    }
  }
  if(chunks.length)return Buffer.concat(chunks);
  throw billingError("RAW_BODY_REQUIRED","Corps brut Stripe requis.",400);
}
export function paymentWebhookSignature(req){return String(req.headers?.["stripe-signature"]||"")}