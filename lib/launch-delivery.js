import {createHash} from "node:crypto";
import {env,billingRpc,billingDb} from "./billing-store.js";
import {smtpConfiguration} from "./test-contract-mail.js";
import {submitOvh} from "./test-mail-smtp.js";
import {renderLaunchMail} from "./launch-mail-render.js";
const fail=code=>{throw Object.assign(Error(code),{code,status:403})};
const digest=x=>createHash("sha256").update(x).digest("hex");
const address=s=>typeof s==="string"&&/^[^\s<>@\r\n]+@[^\s<>@\r\n]+\.[A-Za-z]{2,}$/.test(s)&&
 !/@(?:[^@.]+\.)*(invalid|test|example|localhost)$/i.test(s);
export function launchMailConfig(user,contract){
 const mode=env("WARBOOST_LAUNCH_MAIL_MODE")||"capture";
 if(mode==="capture")return {mode};
 if(env("WARBOOST_LAUNCH_TEST_OPERATOR_UUID")!==user.id)fail("LAUNCH_MAIL_OPERATOR_REQUIRED");
 const epoch=env("WARBOOST_LAUNCH_MAIL_NOT_BEFORE");
 if(!Number.isFinite(Date.parse(epoch)))fail("LAUNCH_MAIL_ENABLE_EPOCH_REQUIRED");
 if(mode==="ovh_capture"){
  const c=smtpConfiguration();if(!c||env("WARBOOST_TEST_MAIL_OPERATOR_UUID")!==user.id)fail("LAUNCH_OVH_TEST_CONFIG_REQUIRED");
  return {...c,mode,not_before:epoch};
 }
 if(mode==="ovh_owner"){
  // Dedicated commercial transport settings, NEVER fallback to TEST password.
  // Current route is still isolated TEST: permit only an explicitly controlled
  // verified owner address. Arbitrary players/clients cannot be targeted.
  if(!address(contract.user_email)||contract.user_email!==env("WARBOOST_LAUNCH_TEST_ALLOWED_RECIPIENT")||
    env("WARBOOST_LAUNCH_SMTP_USER")!=="support@warboost.fr"||!env("WARBOOST_LAUNCH_SMTP_PASSWORD"))
   fail("LAUNCH_VERIFIED_OWNER_TRANSPORT_REQUIRED");
  return {mode,not_before:epoch,to:contract.user_email,from:"support@warboost.fr",
   user:env("WARBOOST_LAUNCH_SMTP_USER"),password:String(process.env.WARBOOST_LAUNCH_SMTP_PASSWORD)};
 }
 fail("LAUNCH_MAIL_SCOPE_UNSUPPORTED");
}
export function createLaunchDelivery({isolate,rpc=billingRpc,db=billingDb,config=launchMailConfig,submit=submitOvh}){
 return async function deliver(user,contractId,{confirmed=false,retry=false,job_id=null,automatic=false}={}){
  isolate(user);
  if(!confirmed&&!automatic)fail("LAUNCH_MAIL_EXPLICIT_CONFIRMATION_REQUIRED");
  const c=await rpc("wb_launch_action",{p_user:user.id,p_action:"document",p_input:{contract_id:contractId}});
  const cfg=config(user,c);if(cfg.mode==="capture")return {state:"capture_only",email_sent:false,email_received:false};
  const call=(action,input)=>rpc("wb_launch_delivery",{p_user:user.id,p_contract:contractId,p_action:action,p_input:input});
  const reserved=await call("claim",{not_before:cfg.not_before,retry:retry===true,job_id});
  if(reserved.state==="empty")return {state:"nothing_to_send",email_sent:false,email_received:false};
  const j=reserved.job,e=reserved.event,args={job_id:j.id,token:j.token};
  let result,prepared=false;
  try{
   const recipient=await rpc("wb_launch_recipient",{p_user:user.id});
   if(!recipient?.confirmed||recipient.test_authorized!==true||recipient.email!==c.user_email||j.template_version!=="launch-fr-v1")
    fail("LAUNCH_MAIL_OWNER_OR_TEMPLATE_CHANGED");
   let invoice=null;
   if(e.kind==="order"||e.kind==="renewal_paid"){
    const rows=await db("wb_launch_invoices?number=eq."+encodeURIComponent(e.payload.invoice_number)+"&select=*");
    invoice=rows?.[0];
   }
   const message=await renderLaunchMail(c,e,j.id,{delivery:true,to:cfg.to,invoice});
   await call("prepare",{...args,digest:digest(message),recipient_digest:digest(cfg.to.toLowerCase()),mode:cfg.mode});
   prepared=true;
   try{result=await submit(message,cfg)}catch{result={state:"indeterminate"}}
   if(!["accepted","failed_certain","indeterminate"].includes(result?.state))result={state:"indeterminate"};
  }catch{
   // Nothing was handed to SMTP if preparation was not durably recorded.
   result={state:prepared?"indeterminate":"failed_certain"};
  }
  // Failure here leaves "processing", permanently preventing automatic resend.
  const recorded=await call("finish",{...args,state:result.state});
  return {...recorded,email_sent:result.state==="accepted",smtp_accepted:result.state==="accepted",
   email_received:false,mode:cfg.mode};
 };
}
