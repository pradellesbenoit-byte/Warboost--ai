// Real TEST outbox adapter, permanently render/capture-only. No SMTP call.
import {createHash} from "node:crypto";
import {mailPayload,mimeMessage} from "./test-contract-mail.js";
const hash=x=>createHash("sha256").update(x).digest("hex");
const fail=code=>{throw Object.assign(Error(code),{code,status:403})};
export const CAPTURE_TEMPLATE_VERSION="isolated-notification-capture-v1";
export function createTestNotificationWorker({rpc,document:loadDocument,assertIsolation,capture=async()=>{}}){
  return async(user,input)=>{
    assertIsolation();
    if(user?.app_metadata?.warboost_contract_test!==true||input.confirmed!==true)
      fail("TEST_NOTIFICATION_CONFIRMATION_REQUIRED");
    if(Object.keys(input).some(k=>!["action","contract_id","confirmed"].includes(k)))fail("TEST_NOTIFICATION_CAPTURE_ONLY");
    const document=await loadDocument(user,input); // Existing ownership/immutable archive checks.
    if(document.contract?.user_id!==user.id)fail("CONTRACT_NOT_FOUND");
    const args={p_user_id:user.id,p_contract_id:input.contract_id};
    const results=[];
    for(let n=0;n<5;n++){
      const claim=await rpc("warboost_test_notification_action",{...args,p_action:"claim",p_input:{}});
      if(claim.state==="empty")break;
      if(claim.state==="suppressed"){results.push({state:"suppressed"});continue}
      const j=claim.job;
      let state="simulated",digest;
      try{
        if(j.contract_id!==document.contract.id)fail("CONTRACT_NOT_FOUND");
        if(j.template_version!==CAPTURE_TEMPLATE_VERSION)fail("TEST_NOTIFICATION_TEMPLATE_REVIEW_REQUIRED");
        if(["order","withdrawal"].includes(j.kind)){
          const e=document.events?.find(e=>e.id===j.source_reference&&e.kind===j.kind);
          if(!e||JSON.stringify(e.payload)!==JSON.stringify(j.source_payload.payload))
            fail("TEST_NOTIFICATION_SOURCE_CHANGED");
        }
        const payload=await mailPayload(document,j.kind,j.source_payload,document.contract.locale);
        const message=mimeMessage(payload,{from:"support@warboost.fr",to:"memory-capture@warboost.test"},
          `<wb-test-simulation-${j.outbox_id}@warboost.fr>`);
        digest=hash(message);
        await capture(message,{simulation:true,kind:j.kind}); // In-process sink only, never client supplied.
      }catch{
        state="indeterminate";digest=hash("capture-or-source-failure");
      }
      results.push(await rpc("warboost_test_notification_action",{...args,p_action:"finish",
        p_input:{outbox_id:j.outbox_id,token:j.claim_token,state,sha256:digest}}));
    }
    return {simulation:true,email_sent:false,email_received:false,results,
      ...await rpc("warboost_test_notification_action",{...args,p_action:"status",p_input:{}})};
  };
}
// Called only AFTER the normal webhook signature/account/Stripe snapshot checks.
export async function synchronizeTestNotificationOrder({mode,subscription,userId,eventType,invoiceId},
  {sync,assertIsolation}){
  if(mode!=="test"||!["invoice.paid","invoice.payment_succeeded"].includes(eventType))return null;
  assertIsolation();
  if(subscription?.livemode!==false)
    fail("TEST_NOTIFICATION_PROVIDER_OWNER_REQUIRED");
  // Eligibility is checked before extra reads so unrelated legacy TEST billing
  // is not blocked. confirmOrder then verifies BOTH current provider owners.
  return sync({id:userId},{subscription_id:subscription.id,invoice_id:invoiceId});
}
