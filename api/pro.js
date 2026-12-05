import {requireUser} from "../lib/auth.js";
import {betaAccessForUserAsync} from "../lib/beta-access.js";
import {entitlementForUser} from "../lib/pro-access.js";
import {billingRow} from "../lib/billing-store.js";
import {commercialConfig,createCheckoutForUser,createPortalForUser,processWebhook,readRawBody,paymentWebhookSignature} from "../lib/commercial-pro.js";
import {isStripeTestDiagnosticAdmin,stripeTestAccountDiagnosticEnabledFor,stripeTestAccountDiagnosticVisibleFor,inspectStripeTestAccount} from "../lib/stripe-test-account-diagnostic.js";
import {handleTestContractRequest} from "../lib/test-contracts.js";
import {handleLaunchRequest,handleLaunchWorker} from "../lib/launch-candidate.js";

// Safe Launch defaults to OFF. TEST and LIVE use separate credentials and storage.
// Preserve the exact signed bytes (Vercel and local server).
export const config={api:{bodyParser:false}};

function jsonBody(raw){try{return raw?JSON.parse(raw):{}}catch{return {}}}
async function postJsonBody(req){
  const parsed=req.body;
  if(parsed&&typeof parsed==="object"&&!Buffer.isBuffer(parsed)&&!Array.isArray(parsed))return parsed;
  return jsonBody(await readRawBody(req));
}

async function handleApiRequest(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0");
  const commerce=commercialConfig();
  try{
    if(req.method==="POST"&&String(req.query?.action||"")==="launch_worker")
      return await handleLaunchWorker(req,res);
    // TEST and LIVE webhooks are explicitly selected and independently verified.
    if(req.method==="POST"&&String(req.query?.action||"")==="webhook"){
      const webhookMode=String(req.query?.mode||"")==="live"?"live":"test";
      if(webhookMode==="live"?!commerce.live_webhooks_enabled:commerce.mode!=="test")
        return res.status(403).json({ok:false,error:"SAFE_LAUNCH_PAYMENT_DISABLED",message:"Canal de webhook Stripe désactivé ou non configuré."});
      const raw=await readRawBody(req),signature=paymentWebhookSignature(req);
      const result=await processWebhook(raw,signature,webhookMode);return res.status(200).json(result);
    }

    // Temporary, read-only account identity probe. It is restricted to the
    // existing support-admin allowlist and this exact TEST Preview branch.
    if(req.method==="POST"&&String(req.query?.action||"")==="test_stripe_account_diagnostic"){
      let diagnosticUser;
      try{diagnosticUser=await requireUser(req)}
      catch{return res.status(401).json({success:false,error_code:"AUTH_REQUIRED"})}
      if(!isStripeTestDiagnosticAdmin(diagnosticUser))
        return res.status(403).json({success:false,error_code:"ADMIN_REQUIRED"});
      if(process.env.VERCEL_ENV!=="preview")
        return res.status(403).json({success:false,error_code:"TEST_DIAGNOSTIC_ENVIRONMENT_BLOCKED"});
      const result=await inspectStripeTestAccount();
      return res.status(result.success?200:result.error_code==="TEST_DIAGNOSTIC_ENVIRONMENT_BLOCKED"?403:502).json(result);
    }
    const user=await requireUser(req);
    const parsedBody=req.method==="POST"?await postJsonBody(req):null;
    const contractAction=String(req.method==="GET"?req.query?.action||"":parsedBody?.action||"");
    if(contractAction.startsWith("launch_"))
      return await handleLaunchRequest(req,res,user,parsedBody||{});
    if(contractAction.startsWith("contract_test"))
      return await handleTestContractRequest(req,res,user,parsedBody||{});
    const beta=await betaAccessForUserAsync(user);
    if(req.method==="GET"){
      const entitlement=await entitlementForUser(user,{beta});
        const account=entitlement.schema_ready?await billingRow("warboost_billing_accounts","user_id",user.id):null;
      return res.status(200).json({
        ok:true,beta:entitlement.source==="beta",release:true,safe_launch:true,commercial:true,
        configured:commerce.configured&&entitlement.schema_ready,enforced:true,allowed:true,
        beta_configured:beta.configured,alliance_beta_allowed:beta.allowed,
        beta_access_status:beta.account_access_allowed&&!beta.allowed?"preview-account":beta.access_status,
        account_access_allowed:beta.account_access_allowed===true,
        beta_code_eligible:!beta.account_access_allowed&&beta.code_eligible===true&&entitlement.source!=="beta",
        consent_version:beta.consent_version,access_status:entitlement.source==="beta"?"beta-granted":"account",
        active:entitlement.active,status:entitlement.source==="beta"?"beta":entitlement.subscription?.status||"free",
         plan:commerce.plan,payments_enabled:commerce.live_payments_enabled&&entitlement.schema_ready,
         test_payments_enabled:commerce.test_payments_enabled&&entitlement.schema_ready,
         live_payments_enabled:commerce.live_payments_enabled&&entitlement.schema_ready,live_provider_ready:commerce.live_provider_ready&&entitlement.schema_ready,
         live_webhooks_enabled:commerce.live_webhooks_enabled,
         commercial_consent_version:commerce.commercial_consent_version,terms_url:commerce.terms_url,privacy_url:commerce.privacy_url,
        test_checkout_enabled:commerce.test_checkout_enabled&&entitlement.schema_ready,
        test_managed_checkout_enabled:commerce.test_managed_checkout_enabled&&entitlement.schema_ready,
        test_managed_checkout_countries:commerce.test_managed_checkout_countries,
          test_subscription_consent_version:commerce.test_subscription_consent_version,
         live_approved_billing_countries:commerce.activation_requirements.live.approved_billing_countries,
         pro_included:entitlement.source==="beta",entitlement,subscription:entitlement.subscription,
         can_manage_billing:Boolean(account?.stripe_customer_id||account?.stripe_live_customer_id),
         stripe_test_account_diagnostic_enabled:stripeTestAccountDiagnosticEnabledFor(user),
         stripe_test_account_diagnostic_visible:stripeTestAccountDiagnosticVisibleFor(user),
         commercial_preview:commerce.mode!=="test",mode:commerce.mode,activation_requirements:commerce.activation_requirements
      });
    }

    if(req.method==="POST"){
      const body=parsedBody,action=String(body?.action||"").toLowerCase();
      if(["test_setup_intent","prepare_test_subscription","cancel_test_pending"].includes(action))
        return res.status(410).json({ok:false,error:"CUSTOM_TEST_BILLING_RETIRED",
          message:"Le parcours personnalisé TEST est désactivé. Les nouvelles souscriptions utilisent Stripe Managed Payments Checkout."});
      if(action==="checkout_test_beta")
        return res.status(410).json({ok:false,error:"TEST_CHECKOUT_ACTION_RETIRED",
          message:"Utilisez Checkout Managed Payments après avoir confirmé les conditions TEST."});
      if(action==="checkout"||action==="checkout_test_beta"){
        const entitlement=await entitlementForUser(user,{beta});
        if(entitlement.source==="beta")
          return res.status(409).json({
            ok:false,
            error:"BETA_PRO_INCLUDED",
            message:"Votre accès PRO bêta reste gratuit. Aucun abonnement nécessaire."
          });
        if(commerce.mode==="test"&&commerce.test_payments_enabled&&!entitlement.schema_ready)
          return res.status(503).json({
            ok:false,
            error:"COMMERCIAL_SCHEMA_MISSING",
            message:"La base de facturation TEST n’est pas prête. Aucune session Checkout n’a été créée."
          });
        if(commerce.mode==="test"&&commerce.test_checkout_enabled&&entitlement.schema_ready)
          return res.status(200).json({ok:true,...await createCheckoutForUser(user,{mode:"test",
            testConsent:body,billingCountry:body.billing_country})});
        if(commerce.mode==="live"&&commerce.live_payments_enabled)
          return res.status(200).json({ok:true,...await createCheckoutForUser(user,{mode:"live",commercialConsent:body,billingCountry:body.billing_country})});
        return res.status(403).json({ok:false,error:"SAFE_LAUNCH_PAYMENT_DISABLED",message:"Les paiements sont désactivés tant que les prérequis commerciaux LIVE ne sont pas vérifiés."});
      }
      if(action==="portal"){
        if(commerce.mode==="test"&&commerce.test_payments_enabled)return res.status(200).json({ok:true,...await createPortalForUser(user,{mode:"test"})});
        if(commerce.mode==="live"&&commerce.live_provider_ready)return res.status(200).json({ok:true,...await createPortalForUser(user,{mode:"live"})});
        return res.status(403).json({ok:false,error:"SAFE_LAUNCH_PAYMENT_DISABLED",message:"Le portail de facturation n’est pas configuré pour cet environnement."});
      }
      return res.status(400).json({ok:false,error:"unknown_pro_action"});
    }
    return res.status(405).json({error:"method_not_allowed"});
  }catch(e){
    return res.status(e?.status||500).json({error:e?.code||"pro_error",message:e?.message||"WarBoost PRO error",requirements:e?.requirements||undefined});
  }
}

// Vercel Web Standard Function entry point. Consume the request body exactly
// once as bytes before creating any legacy-compatible request fields or parsing
// JSON. The existing action handler remains shared by every route action.
export default {
  async fetch(request){
    if(!request||typeof request.arrayBuffer!=="function")
      return Response.json({error:"REQUEST_REQUIRED"},{status:400});
    const declaredLength=Number(request.headers?.get?.("content-length"));
    if(Number.isFinite(declaredLength)&&declaredLength>1024*1024)
      return Response.json({error:"BODY_TOO_LARGE",message:"Corps trop volumineux."},{status:413});
    let rawBody;
    try{
      rawBody=Buffer.from(await request.arrayBuffer());
    }catch{
      return Response.json({error:"RAW_BODY_REQUIRED",message:"Corps brut Stripe requis."},{status:400});
    }
    if(rawBody.byteLength>1024*1024)
      return Response.json({error:"BODY_TOO_LARGE",message:"Corps trop volumineux."},{status:413});
    const url=new URL(request.url);
    const query={};
    for(const [key,value] of url.searchParams){
      if(!(key in query))query[key]=value;
      else if(Array.isArray(query[key]))query[key].push(value);
      else query[key]=[query[key],value];
    }
    const req={
      method:request.method,
      url:request.url,
      query,
      headers:Object.fromEntries(request.headers.entries()),
      rawBody
    };
    const headers=new Headers({"Cache-Control":"no-store, max-age=0"});
    let status=200,response=null;
    const res={
      setHeader(name,value){headers.set(name,String(value));return this},
      status(code){status=Number(code)||500;return this},
      json(data){
        if(!headers.has("Content-Type"))headers.set("Content-Type","application/json; charset=utf-8");
        response=new Response(JSON.stringify(data),{status,headers});
        return response;
      },
      send(data){
        response=new Response(data,{status,headers});
        return response;
      }
    };
    const returned=await handleApiRequest(req,res);
    return returned instanceof Response?returned:response||new Response(null,{status,headers});
  }
};
