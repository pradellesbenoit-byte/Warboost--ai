// Durable orchestration. All mutations use the single persisted intent, never
// retry creation after an unknown result. Reconciliation reads Stripe first.
import {evaluateLaunchTax} from "./launch-tax-policy.js";
import {verifyLaunchIntent,launchPaymentProof} from "./launch-stripe.js";
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
const authenticationRequired=pi=>[pi.last_payment_error?.code,pi.last_payment_error?.decline_code].includes("authentication_required");
export async function executeLaunchPayment({user,contract,period,claim,checkpoint,release,
 loadContext,provider,offSession=false,bindIntent=null,retry=false,now=()=>Date.now()}){
 const started=now();
 if(user?.id!==contract.user_id||period.contract_id!==contract.id)fail("LAUNCH_PAYMENT_OWNER_MISMATCH");
 const preflight=async()=>{
  if(!Number.isFinite(Date.parse(period.due_at))||Date.parse(period.due_at)>now())fail("LAUNCH_PERIOD_NOT_DUE");
  if(period.period_end&&Date.parse(period.period_end)<=now())fail("LAUNCH_PERIOD_ENDED_REVIEW_REQUIRED");
  const ctx=await loadContext(),d=evaluateLaunchTax({...ctx,country:contract.country,now:now()});
  if(!d.eligible)fail(d.reason);
  if(ctx.stopped||!ctx.legal_approved)fail("LAUNCH_OWNER_APPROVAL_OR_ACTIVE_MANDATE_REQUIRED");
  const market=ctx.profile?.market_approvals?.[contract.country];
  if(market?.version!==contract.terms_version||market.locale!==contract.locale||market.owner_approved!==true)
   fail("LAUNCH_MARKET_DOCUMENT_APPROVAL_REQUIRED");
  if(now()-started>40000)fail("LAUNCH_REQUEST_BUDGET_REQUIRES_RESUME");
  return {ctx,d};
 };
 const first=await preflight(),lease=await claim(first);
 if(!lease.acquired)return {state:lease.state,executed:false};
 let op=lease.op;
 const save=async patch=>{op=await checkpoint(op,patch);return op};
 try{
  // Binding a lost create response requires an explicit operator action and a
  // GET with exact period/customer/owner metadata, never a second create.
  if(bindIntent){
   if(op.intent_id&&op.intent_id!==bindIntent)fail("LAUNCH_REBIND_FORBIDDEN");
   const observed=await provider.read(bindIntent);
   verifyLaunchIntent(observed,{...op,intent_id:bindIntent});
   await save({intent_id:bindIntent});
  }
  if(!op.intent_id){
   if(op.create_started)fail("LAUNCH_CREATE_AMBIGUOUS_BIND_EXISTING_INTENT");
   await preflight();
   await save({create_started:true,phase:"creating"});
   const created=await provider.create(op);
   verifyLaunchIntent(created,{...op,intent_id:created.id});
   await save({intent_id:created.id,phase:"prepared"});
  }
  let pi=verifyLaunchIntent(await provider.read(op.intent_id),op);
  if(pi.status==="succeeded"){
   if(!op.capture_started)fail("LAUNCH_EXTERNAL_CAPTURE_REQUIRES_REVIEW");
   const proof=launchPaymentProof(pi,op);
   return await release(op,"paid",proof);
  }
  if(pi.status==="requires_action"){
   await release(op,"authentication_required",{intent_id:pi.id});
   return {state:"authentication_required",...(!offSession?{client_secret:pi.client_secret}:{}),executed:false};
  }
  const needsAuth=pi.status==="requires_payment_method"&&authenticationRequired(pi);
  if(needsAuth&&offSession)return await release(op,"authentication_required",{intent_id:pi.id});
  if(pi.status==="canceled"||pi.status==="requires_payment_method"&&!needsAuth&&!retry)
   return await release(op,"payment_failed",{intent_id:pi.id,reason:"CARD_OR_AUTHENTICATION_FAILED"});
  if(pi.status==="requires_confirmation"||pi.status==="requires_payment_method"&&(needsAuth||retry)){
   if(op.phase==="review_required"&&!retry)fail("LAUNCH_CONFIRM_AMBIGUOUS_REVIEW_REQUIRED");
   if(op.confirm_round>=5)fail("LAUNCH_CONFIRM_LIMIT_REVIEW_REQUIRED");
   const {d}=await preflight();if(d.tax_year!==op.decision.tax_year)fail("LAUNCH_TAX_YEAR_CHANGED");
   await save({phase:"confirming",confirm_round:op.confirm_round+1});
   try{await provider.confirm(op,offSession)}catch{/* Read the same known PI, including HTTP 402/SCA. */}
   pi=verifyLaunchIntent(await provider.read(op.intent_id),op);
   if(pi.status==="requires_action"){
    await release(op,"authentication_required",{intent_id:pi.id});
    return {state:"authentication_required",...(!offSession?{client_secret:pi.client_secret}:{}),executed:false};
   }
   if(pi.status==="requires_payment_method"&&authenticationRequired(pi)&&offSession)
    return await release(op,"authentication_required",{intent_id:pi.id});
   if(pi.status==="requires_payment_method"||pi.status==="canceled")
    return await release(op,"payment_failed",{intent_id:pi.id,reason:"CARD_OR_AUTHENTICATION_FAILED"});
  }
  if(pi.status!=="requires_capture")fail("LAUNCH_PROVIDER_PENDING_REVIEW");
  if(op.capture_started)fail("LAUNCH_CAPTURE_AMBIGUOUS_READ_ONLY_RECONCILIATION");
  const {d}=await preflight();
  if(d.tax_year!==op.decision.tax_year)fail("LAUNCH_TAX_YEAR_CHANGED");
  await save({phase:"capturing",capture_started:true});
  try{await provider.capture(op)}catch{/* Never create a replacement PI. */}
  pi=verifyLaunchIntent(await provider.read(op.intent_id),op);
  const proof=launchPaymentProof(pi,op);
  return await release(op,"paid",proof);
 }catch(e){
  await release(op,"review_required",{reason:/^[A-Z_]+$/.test(e.code||"")?e.code:"LAUNCH_RESULT_AMBIGUOUS"});
  throw e;
 }
}
