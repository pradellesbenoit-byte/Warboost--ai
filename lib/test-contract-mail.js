import {createHash} from "node:crypto";
import {env,billingError} from "./billing-store.js";
import {acceptedContractPdf} from "./test-contract-pdf.js";
import {MAIL_KINDS,mailCopy} from "./test-mail-copy.js";
import {submitOvh} from "./test-mail-smtp.js";
const digest=x=>createHash("sha256").update(x).digest("hex");
const fail=(code,status=409)=>{throw billingError(code,code,status)};
export const TEST_SMTP_REQUIRED=Object.freeze(["WARBOOST_TEST_MAIL_ENABLED","WARBOOST_TEST_MAIL_CAPTURE_TO",
  "WARBOOST_TEST_MAIL_OPERATOR_UUID","WARBOOST_TEST_SMTP_USER","WARBOOST_TEST_SMTP_PASSWORD"]);
const address=x=>typeof x==="string"&&/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(x)
  &&!/@(?:[^@.]+\.)*(?:invalid|example|test|localhost)$/i.test(x);
export function smtpConfiguration(){
  if(env("WARBOOST_TEST_MAIL_ENABLED")!=="true"||env("VERCEL_ENV")!=="preview"||
    env("WARBOOST_COMMERCIAL_MODE")!=="test"||
    env("WARBOOST_APP_URL").replace(/\/+$/,"")!=="https://checkout-test.warboost.fr"||
    env("SUPABASE_URL").replace(/\/+$/,"")!=="https://zaioadmbhqzeihkvdjsd.supabase.co"||
    env("WARBOOST_TEST_SMTP_USER")!=="support@warboost.fr"||
    !env("WARBOOST_TEST_SMTP_PASSWORD")||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(env("WARBOOST_TEST_MAIL_OPERATOR_UUID"))||
    !address(env("WARBOOST_TEST_MAIL_CAPTURE_TO")))return null;
  return {user:env("WARBOOST_TEST_SMTP_USER"),password:String(process.env.WARBOOST_TEST_SMTP_PASSWORD),
    from:"support@warboost.fr",to:env("WARBOOST_TEST_MAIL_CAPTURE_TO")};
}
export function testSmtpCapability(user){
  const c=smtpConfiguration();
  return {enabled:!!c,send_available:!!c&&user?.id===env("WARBOOST_TEST_MAIL_OPERATOR_UUID")&&
    user?.app_metadata?.warboost_contract_test===true,email_sent:false,email_received:false,
    missing:c?[]:TEST_SMTP_REQUIRED,reason:c?"EXPLICIT_TEST_SEND_ONLY":"AUTHORIZED_TEST_MAIL_TRANSPORT_UNAVAILABLE"};
}
const b64=x=>Buffer.from(x).toString("base64").match(/.{1,76}/g)?.join("\r\n")||"";
export async function mailPayload(document,kind,operation,locale){
  const c=document.contract,events=document.events||[],copy=mailCopy(locale||c?.locale);
  if(!c||!MAIL_KINDS.includes(kind))fail("TEST_MAIL_INPUT_INVALID",400);
  const event=events.find(e=>e.kind===kind);
  if(["order","withdrawal"].includes(kind)&&!event)fail("TEST_MAIL_SOURCE_REQUIRED");
  if(kind==="cancellation"&&operation?.cancellation_verified!==true||
    kind==="refund"&&(operation?.refunded!==true||operation?.refund_status!=="succeeded"))
    fail("TEST_MAIL_PROVIDER_PROOF_REQUIRED");
  const sourceTime=["cancellation","refund"].includes(kind)?operation?.observed_at:
    event?.created_at||c.accepted_at;
  const stamp=Number.isFinite(Date.parse(sourceTime))?
    new Intl.DateTimeFormat(locale||c.locale,{dateStyle:"long",timeStyle:"long",timeZone:"UTC"}).format(new Date(sourceTime)):"";
  const amount=new Intl.NumberFormat(locale||c.locale||"fr",{style:"currency",currency:"EUR"}).format(4.99);
  // Exact archived document and immutable events attached, never a current draft.
  const attachments=[{filename:"warboost-contract-TEST.pdf",type:"application/pdf",content:await acceptedContractPdf(document)},
    {filename:"warboost-receipt-TEST.json",type:"application/json",
      content:Buffer.from(JSON.stringify({test:true,kind,contract:c,events,operation},null,2))}];
  return {subject:`[TEST — NON CONTRACTUEL] WarBoost · ${copy[kind]}`,
    text:`TEST — NON CONTRACTUEL\n${copy[kind]}\n${stamp}\n${["order","refund"].includes(kind)?amount+"\n":""}`+
      `\n${copy.document} · ${c.terms_version} · ${c.locale} · ${c.accepted_at}\n\n${c.terms_content}\n`,
    attachments};
}
export function mimeMessage(payload,config,messageId){
  const boundary="wb-test-"+digest(messageId).slice(0,32);
  const parts=[`From: WarBoost TEST <${config.from}>`,`To: <${config.to}>`,`Message-ID: ${messageId}`,
    `Date: ${new Date().toUTCString()}`,
    `Subject: =?UTF-8?B?${Buffer.from(payload.subject).toString("base64")}?=`,
    "MIME-Version: 1.0",`Content-Type: multipart/mixed; boundary="${boundary}"`,"",
    `--${boundary}`,"Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",b64(payload.text)];
  for(const a of payload.attachments)parts.push(`--${boundary}`,`Content-Type: ${a.type}`,
    `Content-Disposition: attachment; filename="${a.filename}"`,"Content-Transfer-Encoding: base64","",b64(a.content));
  parts.push(`--${boundary}--`,"");return parts.join("\r\n");
}
export function createTestMailer({rpc,document:loadDocument,operations,submit=submitOvh}){
  return async(user,input)=>{
    const config=smtpConfiguration();
    if(!config||!testSmtpCapability(user).send_available||input.confirmed!==true)
      fail("TEST_MAIL_EXPLICIT_AUTHORIZATION_REQUIRED",403);
    // Recipient, SMTP options and arbitrary message text are NEVER client inputs.
    if(["to","from","recipient","subject","text","host","password"].some(k=>k in input))
      fail("TEST_MAIL_CAPTURE_ONLY",403);
    const document=await loadDocument(user,input);
    const status=await operations(user,input);
    const payload=await mailPayload(document,input.kind,status.operation,input.locale||document.contract.locale);
    const args={p_user_id:user.id,p_contract_id:input.contract_id};
    const reservation=await rpc("warboost_test_mail_action",{...args,p_action:"reserve",p_input:{
      kind:input.kind,retry:input.retry===true,destination_hash:digest(config.to.toLowerCase()),
      message_sha256:digest(JSON.stringify({...payload,attachments:payload.attachments.map(a=>({...a,content:b64(a.content)}))}))}});
    if(!reservation.dispatch)return {mail_result:{state:reservation.state,received:false}};
    let result;
    try{result=await submit(mimeMessage(payload,config,reservation.message_id),config)}
    catch{result={state:"indeterminate"}}
    if(!["accepted","failed_certain","indeterminate"].includes(result?.state))result={state:"indeterminate"};
    // If recording fails after SMTP acceptance, persistent "sending" blocks
    // redelivery forever until manual review; no automatic lease reclamation.
    await rpc("warboost_test_mail_action",{...args,p_action:"finish",p_input:{
      kind:input.kind,token:reservation.token,state:result.state}});
    return {mail_result:{state:result.state,received:false},
      ...await rpc("warboost_test_mail_action",{...args,p_action:"status",p_input:{}})};
  };
}
