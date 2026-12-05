import {createHash,timingSafeEqual} from "node:crypto";
import {billingDb,billingRpc,billingError,env} from "./billing-store.js";
import {launchDocument} from "./launch-documents.js";
import {evaluateLaunchTax} from "./launch-tax-policy.js";
import {launchContractPdf} from "./launch-contract-pdf.js";
import {collectLaunchLocation} from "./launch-location.js";
import {runControlledPeriod} from "./launch-invoice-protocol.js";
import {readCandidateRefund} from "./launch-provider-observation.js";
import {providerRequest} from "./stripe-test.js";
import {renderLaunchMail} from "./launch-mail-render.js";
import {createLaunchRuntime} from "./launch-runtime.js";
import {createLaunchDelivery} from "./launch-delivery.js";
import {createLaunchCard,recurringConsent} from "./launch-card.js";
const uuid=x=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x||"");
const fail=(code,status=409)=>{throw billingError(code,code,status)};
export function launchOperatorAvailable(user){
 try{
  requireLaunchCandidate(user);
  return !!user&&uuid(env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID"))&&env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID")===user.id;
 }catch{return false}
}
function periodEnd(accepted,index){
 const d=new Date(accepted),day=d.getUTCDate();d.setUTCDate(1);
 d.setUTCMonth(d.getUTCMonth()+index+1);
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 d.setUTCDate(Math.min(day,last));return d.toISOString();
}
export function requireLaunchCandidate(user){
 if(env("WARBOOST_COMMERCIAL_MODE")!=="test"||env("VERCEL_ENV")!=="preview"||env("VERCEL_GIT_COMMIT_REF")!=="warboost-free-account-preview-20261117"||
   env("WARBOOST_APP_URL").replace(/\/$/,"")!=="https://checkout-test.warboost.fr"||
   env("SUPABASE_URL").replace(/\/$/,"")!=="https://zaioadmbhqzeihkvdjsd.supabase.co")
   fail("LAUNCH_ISOLATED_PREVIEW_REQUIRED",403);
 if(user&&user.app_metadata?.warboost_contract_test!==true)fail("LAUNCH_FICTITIOUS_ACCOUNT_REQUIRED",403);
}
const simulationProvider=periodId=>{
 const id="sim_pi_"+periodId.replaceAll("-","");
 let draft;
 return {simulation:true,
  prepareInvoice:async p=>(draft={...p,id:"sim_in_"+periodId.replaceAll("-",""),status:"draft",
   amount_due:499,livemode:false,automatic_tax:{enabled:false},hosted_invoice_url:null}),
  readDraft:async()=>draft,
  createIntent:async p=>({...p,id,livemode:false,status:"requires_confirmation"}),
  confirm:async()=>({id,status:"requires_capture"}),
  capture:async()=>({id,status:"succeeded",livemode:false,amount_received:499,currency:"eur"}),
  invoiceForPayment:async p=>({...p,id:"sim_in_"+periodId.replaceAll("-",""),payment_intent:id,
   status:"paid",amount_paid:499,livemode:false})};
};
export function createLaunchService({rpc=billingRpc,db=billingDb,document=launchDocument,
  isolate=requireLaunchCandidate,collect=collectLaunchLocation,providerFactory=simulationProvider,provider=providerRequest}={}){
 const runtime=createLaunchRuntime({isolate,rpc,db});
 const deliver=createLaunchDelivery({isolate,rpc,db});
 const card=createLaunchCard({isolate,rpc});
 const call=(u,a,p={})=>rpc("wb_launch_action",{p_user:u.id,p_action:a,p_input:p});
 const owned=async(u,id)=>{
  if(!uuid(id))fail("LAUNCH_CONTRACT_REQUIRED",400);
  return call(u,"document",{contract_id:id});
 };
 const pdf=c=>launchContractPdf({contract:c});
 const service={
  async status(user){
   isolate(user);const terms=await document();
   try{
    const state=await call(user,"status");
    const contracts=await Promise.all((state.contracts||[]).map(async c=>{
     const events=await call(user,"events",{contract_id:c.id});
     const stopped=events.some(e=>["withdrawal","cancellation","refund"].includes(e.kind));
      return {...c,events,renewal_enabled:false};
    }));
    const periods=(await Promise.all(contracts.map(async c=>(await db(
     "wb_launch_periods?contract_id=eq."+c.id+"&select=id,contract_id,due_at,state,period_index&order=due_at.asc"))
     .map(p=>({...p,period_start:p.due_at,period_end:periodEnd(c.accepted_at,p.period_index)}))))).flat();
    const entitlement=await rpc("wb_launch_entitlement",{p_user:user.id});
     return {schema_ready:true,simulation:false,test:true,terms:{...terms},contracts,periods,entitlement,
     operator_tools_available:launchOperatorAvailable(user),
     renewals_enabled:false,managed_payments_required:true,
     legal_approved:state.policy?.legal_approved===true,provider_proven:false,payments_enabled:false,
     sandbox_payment_available:false,card_update_available:false,
     recurring_consent:recurringConsent(),mail_mode:env("WARBOOST_LAUNCH_MAIL_MODE")||"capture"};
   }catch(e){if(e.code!=="COMMERCIAL_SCHEMA_MISSING")throw e;
    return {schema_ready:false,simulation:true,terms,payments_enabled:false,renewals_enabled:false,
     sandbox_payment_available:false,card_update_available:false,managed_payments_required:true,
     blocker:"LAUNCH_MIGRATION_V40_REQUIRED"}}
  },
  async preflight(user,input,req){
   isolate(user);
   if(Object.keys(input).some(k=>!["action","country","refresh_location","contract_id"].includes(k)))
    fail("LAUNCH_CLIENT_EVIDENCE_FORBIDDEN",400);
   if(input.refresh_location===true)await collect(req,user,input.country);
   const c=await rpc("wb_launch_context",{p_user:user.id,p_period:null});
   return {...evaluateLaunchTax({...c,country:input.country}),simulation:false,test:true,
    location_refreshed:input.refresh_location===true,financial_execution:false,
    provider_precharge_proven:false,payments_enabled:false};
  },
  async accept(user,input){
   isolate(user);
   fail("MANAGED_PAYMENTS_REQUIRED",410);
   if(input.confirmed!==true||input.candidate_only!==true||!uuid(input.request_id)||
      !/^[A-Z]{2}$/.test(input.country||""))fail("LAUNCH_ACCEPTANCE_REQUIRED",428);
   if(!user.email_confirmed_at||!user.email||/[\r\n]/.test(user.email))fail("VERIFIED_EMAIL_REQUIRED",403);
   const t=await document();
   if(input.version!==t.version||input.sha256!==t.sha256)fail("LAUNCH_TERMS_CHANGED",428);
   const c=await call(user,"accept",{request_id:input.request_id,email:user.email,version:t.version,
    sha256:t.sha256,content:t.content,country:input.country});
   return {contract:{...c,terms_content:undefined,user_email:undefined},simulation:true,payment_executed:false};
  },
  async events(user,input){isolate(user);await owned(user,input.contract_id);return call(user,"events",input)},
  async pdf(user,input){isolate(user);return pdf(await owned(user,input.contract_id))},
  async receipt(user,input){
   isolate(user);const c=await owned(user,input.contract_id);
   return {contract_id:c.id,events:await call(user,"events",input),simulation:true,financial_execution:false};
  },
  async periods(user,input){
   isolate(user);await owned(user,input.contract_id);
   return db("wb_launch_periods?contract_id=eq."+input.contract_id+"&select=id,due_at,state,period_key&order=due_at.asc");
  },
  async stop(user,input,kind){
   isolate(user);await owned(user,input.contract_id);
   if(input.confirmed!==true)fail("LAUNCH_CONFIRMATION_REQUIRED",428);
   return {event:await call(user,kind,{contract_id:input.contract_id,confirmed:true}),test:true,
    renewal_stopped:true,stripe_operation_executed:false,refund_executed:false};
  },
  async simulatePeriod(user,input){
   fail("MANAGED_PAYMENTS_REQUIRED",410);
   isolate(user);await owned(user,input.contract_id);
   if(input.confirmed!==true||!uuid(input.period_id))fail("LAUNCH_PERIOD_CONFIRMATION_REQUIRED",428);
   const periods=await db("wb_launch_periods?contract_id=eq."+input.contract_id+"&id=eq."+input.period_id+"&select=*");
   const period=periods?.[0];if(!period)fail("LAUNCH_PERIOD_NOT_FOUND",404);
   let context;
   return runControlledPeriod({period:{...period,user_id:user.id},userId:user.id,
    loadContext:async()=>{
     context=await rpc("wb_launch_context",{p_user:user.id,p_period:period.id});
     return {...context,country:(await owned(user,input.contract_id)).country};
    },
    reserve:(_,decision)=>call(user,"reserve",{contract_id:input.contract_id,period_id:period.id,decision,
      profile_token:context.profile_token,reservation_count:context.reservation_count}),
    record:(state,proof)=>call(user,"period_result",{contract_id:input.contract_id,period_id:period.id,state,proof}),
    provider:providerFactory(period.id)});
  },
  async verifyRefund(user,input){
   isolate(user);const c=await owned(user,input.contract_id);
   const periods=await db("wb_launch_periods?contract_id=eq."+c.id+"&state=eq.simulated_paid&select=*");
   const observation=await readCandidateRefund({contract:c,periods,user,provider});
   if(!observation.verified)return {...observation,financial_execution:false};
   await rpc("wb_launch_refund_observed",{p_user:user.id,p_contract:c.id,p_proof:observation.proof});
   return {state:observation.state,verified:true,financial_execution:false};
  },
  async drainMail(user,contractId){
   isolate(user);
   const c=await owned(user,contractId);
   const results=[];
   for(let i=0;i<5;i++){
    const x=await call(user,"claim_mail",{contract_id:contractId});
    if(x.state==="empty")break;
    let state="simulated",digest;
    try{
     if(x.job.template_version!=="launch-fr-v1"||x.contract.user_id!==user.id||
       x.contract.user_email!==c.user_email)fail("LAUNCH_MAIL_OWNER_OR_TEMPLATE_MISMATCH");
     const recipient=await rpc("wb_launch_recipient",{p_user:user.id});
     if(!recipient?.confirmed||recipient.email!==c.user_email)fail("LAUNCH_VERIFIED_RECIPIENT_CHANGED");
     // Recipient comes exclusively from the immutable confirmed account email.
     // Capture only: no SMTP call and no real destination used by a transport.
     const mime=await renderLaunchMail(c,x.event,x.job.id);
     digest=createHash("sha256").update(mime).digest("hex");
    }catch{state="indeterminate";digest=createHash("sha256").update("render-failed").digest("hex")}
    results.push(await call(user,"finish_mail",{contract_id:contractId,job_id:x.job.id,token:x.job.token,state,digest}));
   }
   const events=await call(user,"events",{contract_id:contractId});
   return {simulation:true,email_sent:false,email_received:false,results,
    review_required:events.some(e=>e.mail_state==="indeterminate")};
  },
  async worker(){
   isolate();const mode=env("WARBOOST_LAUNCH_MAIL_MODE")||"capture";
   if(mode!=="capture"){
    const epoch=env("WARBOOST_LAUNCH_MAIL_NOT_BEFORE");
    if(!Number.isFinite(Date.parse(epoch)))fail("LAUNCH_MAIL_ENABLE_EPOCH_REQUIRED");
    const rows=await rpc("wb_launch_delivery_work",{p_not_before:epoch}),c=rows?.[0];
    if(c)return {mail:await deliver({id:c.user_id,app_metadata:{warboost_contract_test:true}},c.id,{automatic:true})};
   }else{
    const jobs=await rpc("wb_launch_work",{p_limit:1});
    if(jobs?.[0]){const c=jobs[0];return {simulation:true,email_sent:false,
     mail:await service.drainMail({id:c.user_id,app_metadata:{warboost_contract_test:true}},c.id)}}
   }
   return {renewal:"managed_payments_required"};
  },
  runtime,deliver,card
 };
 return service;
}
export const launchService=createLaunchService();
export async function handleLaunchRequest(req,res,user,body={}){
 const action=String(req.method==="GET"?req.query?.action:body.action);
 const p=req.method==="GET"?req.query:body;
 if(["launch_accept","launch_simulate_period","launch_pay","launch_card_start","launch_card_finish"].includes(action))
  fail("MANAGED_PAYMENTS_REQUIRED",410);
 const tools=["launch_preflight","launch_accept","launch_simulate_period","launch_verify_refund","launch_capture_mail",
  "launch_send_mail","launch_pay","launch_reconcile","launch_card_status","launch_card_start","launch_card_finish"];
 if(tools.includes(action)&&!launchOperatorAvailable(user))fail("LAUNCH_OPERATOR_REQUIRED",403);
 let result;
 if(action==="launch_status"&&req.method==="GET")result=await launchService.status(user);
 else if(action==="launch_preflight"&&req.method==="POST")result=await launchService.preflight(user,p,req);
 else if(action==="launch_accept"&&req.method==="POST")result=await launchService.accept(user,p);
 else if(action==="launch_events"&&req.method==="GET")result={events:await launchService.events(user,p)};
 else if(action==="launch_periods"&&req.method==="GET")result={periods:await launchService.periods(user,p)};
 else if(action==="launch_pdf"&&req.method==="GET"){
  const bytes=await launchService.pdf(user,p);
  res.setHeader("Content-Type","application/pdf");
  res.setHeader("Content-Disposition",'attachment; filename="warboost-contrat-candidat.pdf"');
  return res.status(200).send(bytes);
 }else if(action==="launch_receipt"&&req.method==="GET")result=await launchService.receipt(user,p);
 else if(action==="launch_withdraw"&&req.method==="POST")result=await launchService.stop(user,p,"withdrawal");
 else if(action==="launch_cancel"&&req.method==="POST")result=await launchService.stop(user,p,"cancellation");
 else if(action==="launch_simulate_period"&&req.method==="POST")result=await launchService.simulatePeriod(user,p);
 else if(action==="launch_verify_refund"&&req.method==="POST")result=await launchService.verifyRefund(user,p);
 else if(action==="launch_pay"&&req.method==="POST")result=await launchService.runtime.pay(user,p,req);
 else if(action==="launch_reconcile"&&req.method==="POST")result=await launchService.runtime.inspect(user,p);
 else if(action==="launch_card_status"&&req.method==="GET")result=await launchService.card.status(user,p.contract_id);
 else if(action==="launch_card_start"&&req.method==="POST")result=await launchService.card.start(user,p);
 else if(action==="launch_card_finish"&&req.method==="POST")result=await launchService.card.finish(user,p);
 else if(action==="launch_invoice_pdf"&&req.method==="GET"){
  const bytes=await launchService.runtime.invoice(user,p);
  res.setHeader("Content-Type","application/pdf");
  res.setHeader("Content-Disposition",'attachment; filename="facture-warboost-TEST.pdf"');
  return res.status(200).send(bytes);
 }else if(action==="launch_send_mail"&&req.method==="POST")
  result=await launchService.deliver(user,p.contract_id,{confirmed:p.confirmed===true,retry:p.retry===true,job_id:p.job_id||null});
 else if(action==="launch_capture_mail"&&req.method==="POST"){
  if(p.confirmed!==true)fail("LAUNCH_CONFIRMATION_REQUIRED",428);
  result=await launchService.drainMail(user,p.contract_id);
 }else fail("LAUNCH_ACTION_UNKNOWN",400);
 return res.status(200).json({ok:true,candidate:true,...result});
}
export const handleLaunchVerifiedWebhook=()=>{fail("MANAGED_PAYMENTS_REQUIRED",410)};
export async function handleLaunchWorker(req,res){
 requireLaunchCandidate();
 const expected=env("WARBOOST_LAUNCH_WORKER_TOKEN"),auth=String(req.headers?.authorization||"");
 const a=Buffer.from(auth),b=Buffer.from("Bearer "+expected);
 if(!/^[A-Za-z0-9_-]{32,}$/.test(expected)||a.length!==b.length||
   !timingSafeEqual(a,b))fail("LAUNCH_WORKER_AUTH_REQUIRED",403);
 return res.status(200).json({ok:true,...await launchService.worker()});
}
