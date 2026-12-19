import {requireUser} from "../lib/auth.js";
import {betaAccessForUserAsync} from "../lib/beta-access.js";
import {entitlementForUser} from "../lib/pro-access.js";
import {billingRow} from "../lib/billing-store.js";
import {handleTestContractRequest} from "../lib/test-contracts.js";
import {liveWithdrawal} from "../lib/live-withdrawal.js";
import {isPublicLaunchHost} from "../lib/public-offer.js";
import {reportMove,commercialConfig,commercialStatusForUser,createCheckoutForUser,createPortalForUser,processWebhook,readRawBody,paymentWebhookSignature} from "../lib/commercial-pro.js";

// Safe Launch defaults to OFF. TEST and LIVE use separate credentials and storage.
// Preserve the exact signed bytes (Vercel and local server).
export const config={api:{bodyParser:false}};

function jsonBody(raw){try{return raw?JSON.parse(Buffer.isBuffer(raw)?raw.toString("utf8"):raw):{}}catch{return {}}}
async function postJsonBody(req){
  const parsed=req.body;
  if(parsed&&typeof parsed==="object"&&!Buffer.isBuffer(parsed)&&!Array.isArray(parsed))return parsed;
  return jsonBody(await readRawBody(req));
}

// Host the request was addressed to. Any public launch host among the
// candidates wins: spoofed forwarding headers can only make the guard stricter.
export function requestHosts(req){
  const h=req?.headers||{},get=name=>h[name]??h[name.toLowerCase()];
  return [get("host"),get("x-forwarded-host"),get("x-vercel-forwarded-host")].flatMap(v=>String(v||"").split(",")).map(v=>v.trim()).filter(Boolean);
}
export function publicLaunchRequest(req){return requestHosts(req).some(isPublicLaunchHost)}

export async function handleApiRequest(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0");
  const publicHost=publicLaunchRequest(req);
  const commerce=commercialConfig({requestHost:publicHost?"warboost.fr":""});
  const testRefused={ok:false,error:"TEST_COMMERCE_NOT_AVAILABLE",message:"Les parcours Stripe TEST ne sont pas disponibles sur ce site."};
  try{
    // TEST and LIVE webhooks are explicitly selected and independently verified.
    if(req.method==="POST"&&String(req.query?.action||"")==="webhook"){
      const webhookMode=String(req.query?.mode||"")==="live"?"live":"test";
      if(webhookMode==="live"?!commerce.live_webhooks_enabled:commerce.mode!=="test")
        return res.status(403).json({ok:false,error:"SAFE_LAUNCH_PAYMENT_DISABLED",message:"Canal de webhook Stripe désactivé ou non configuré."});
      const raw=await readRawBody(req),signature=paymentWebhookSignature(req);
      const result=await processWebhook(raw,signature,webhookMode);return res.status(200).json(result);
    }

    if(req.method==="GET"&&String(req.query?.action||"")==="public_status"){
      return res.status(200).json({
        ok:true,mode:commerce.mode,plan:commerce.plan,
        payments_enabled:commerce.live_payments_enabled,
        live_payments_enabled:commerce.live_payments_enabled
      });
    }
    const user=await requireUser(req);
    if(req.method==="GET"&&String(req.query?.action||"").startsWith("contract_test"))
      return commerce.mode==="test"?await handleTestContractRequest(req,res,user):res.status(403).json(testRefused);
    // Parse once: the endpoint keeps raw-body parsing for signed webhooks.
    const postBody=req.method==="POST"?await postJsonBody(req):null;
    if(req.method==="POST"&&String(postBody?.action||"").startsWith("contract_test_"))
      return commerce.mode==="test"?await handleTestContractRequest(req,res,user,postBody):res.status(403).json(testRefused);
    if(req.method==="GET"&&req.query?.action==="withdrawal_status")return res.status(200).json({ok:true,...await liveWithdrawal.status(user)});
    if(req.method==="POST"&&postBody?.action==="withdrawal_confirm")return res.status(200).json({ok:true,...await liveWithdrawal.submit(user,postBody)});
    const manageLive=commerce.mode==="live"||commerce.mode==="off"&&commerce.live_webhooks_enabled;
    if(req.method==="POST"&&postBody?.action==="report_move"&&manageLive)
      return res.status(200).json({ok:true,...await reportMove(user,postBody)});
    const beta=await betaAccessForUserAsync(user);
    if(req.method==="GET"){
      const entitlement=await entitlementForUser(user,{beta});
        const account=entitlement.schema_ready?await billingRow("warboost_billing_accounts","user_id",user.id):null;
      return res.status(200).json({
        ok:true,beta:entitlement.source==="beta",release:true,safe_launch:true,commercial:true,
        configured:commerce.configured&&entitlement.schema_ready,enforced:true,allowed:true,
        beta_configured:beta.configured,alliance_beta_allowed:beta.allowed,
         beta_access_status:beta.access_status,beta_code_eligible:beta.code_eligible===true&&entitlement.source!=="beta",
        consent_version:beta.consent_version,access_status:entitlement.source==="beta"?"beta-granted":"account",
        active:entitlement.active,status:entitlement.source==="beta"?"beta":entitlement.subscription?.status||"free",
         plan:commerce.plan,payments_enabled:commerce.live_payments_enabled&&entitlement.schema_ready,
         test_payments_enabled:commerce.test_payments_enabled&&entitlement.schema_ready,
         live_payments_enabled:commerce.live_payments_enabled&&entitlement.schema_ready,live_provider_ready:commerce.live_provider_ready&&entitlement.schema_ready,
         live_webhooks_enabled:commerce.live_webhooks_enabled,
         commercial_consent_version:commerce.commercial_consent_version,terms_url:commerce.terms_url,privacy_url:commerce.privacy_url,
         test_checkout_enabled:commerce.test_checkout_enabled,
         test_approved_billing_countries:commerce.test_approved_billing_countries,
         live_approved_billing_countries:commerce.activation_requirements.live.approved_billing_countries,
         pro_included:entitlement.source==="beta",entitlement,subscription:entitlement.subscription,
         can_manage_live:Boolean(manageLive&&commerce.live_provider_ready&&account?.stripe_live_customer_id),
         can_manage_billing:Boolean(manageLive?account?.stripe_live_customer_id:account?.stripe_customer_id),
         commercial_preview:commerce.mode!=="test",mode:commerce.mode,activation_requirements:commerce.activation_requirements
      });
    }

    if(req.method==="POST"){
      const body=postBody,action=String(body?.action||"").toLowerCase();
      if(action==="checkout"){
        const entitlement=await entitlementForUser(user,{beta});
        if(entitlement.source==="beta")return res.status(409).json({ok:false,error:"BETA_PRO_INCLUDED",message:"Votre accès PRO bêta reste gratuit. Aucun abonnement nécessaire."});
        if(commerce.mode==="test"&&commerce.test_checkout_enabled)
          return res.status(200).json({ok:true,...await createCheckoutForUser(user,{mode:"test",billingCountry:body.billing_country})});
        if(commerce.mode==="live"&&commerce.live_payments_enabled)
          return res.status(200).json({ok:true,...await createCheckoutForUser(user,{mode:"live",commercialConsent:body,billingCountry:body.billing_country})});
        return res.status(403).json({ok:false,error:"SAFE_LAUNCH_PAYMENT_DISABLED",message:"Les paiements sont désactivés tant que les prérequis commerciaux LIVE ne sont pas vérifiés."});
      }
      if(action==="portal"){
        if(commerce.mode==="test"&&commerce.test_payments_enabled)return res.status(200).json({ok:true,...await createPortalForUser(user,{mode:"test"})});
        if(manageLive&&commerce.live_provider_ready)return res.status(200).json({ok:true,...await createPortalForUser(user,{mode:"live"})});
        return res.status(403).json({ok:false,error:"SAFE_LAUNCH_PAYMENT_DISABLED",message:"Le portail de facturation n’est pas configuré pour cet environnement."});
      }
      return res.status(400).json({ok:false,error:"unknown_pro_action"});
    }
    return res.status(405).json({error:"method_not_allowed"});
  }catch(e){
    return res.status(e?.status||500).json({error:e?.code||"pro_error",message:e?.message||"WarBoost PRO error",requirements:e?.requirements||undefined});
  }
}

async function fetchHandler(request){
  // Vercel's Web Standard runtime exposes the original request bytes here.
  // Consume them before constructing any parsed body or dispatching JSON APIs.
  const rawBody=Buffer.from(await request.arrayBuffer());
  if(rawBody.length>1024*1024)
    return new Response(JSON.stringify({error:"BODY_TOO_LARGE",message:"Corps trop volumineux."}),{
      status:413,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store, max-age=0"}
    });
  const url=new URL(request.url),headers=Object.fromEntries(request.headers.entries());
  const req={method:request.method.toUpperCase(),query:Object.fromEntries(url.searchParams.entries()),headers,rawBody};
  let status=200,response=null;
  const responseHeaders=new Headers();
  const res={
    setHeader(name,value){responseHeaders.set(name,String(value));return this},
    status(code){status=code;return this},
    json(data){
      responseHeaders.set("content-type","application/json; charset=utf-8");
      response=new Response(JSON.stringify(data),{status,headers:responseHeaders});
      return response;
    }
  };
  await handleApiRequest(req,res);
  return response||new Response(null,{status:204,headers:responseHeaders});
}

// Vercel's Web Handler entry point uses the standard Request/Response shape.
// Retain the Node-style adapter for existing local callers and regression tests.
async function apiHandler(request,response){
  if(request&&typeof request.arrayBuffer==="function")return fetchHandler(request);
  return handleApiRequest(request,response);
}
apiHandler.fetch=fetchHandler;
export default apiHandler;
