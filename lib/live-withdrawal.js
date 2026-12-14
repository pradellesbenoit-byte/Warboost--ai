import {billingDb,billingRow,billingError,env,getSubscription,getLiveLedgerSubscription,effectiveSubscription} from './billing-store.js';
import {fetchWithTimeout} from './http-timeout.js';
import {livePriceId,liveProductId} from './stripe-test.js';
const declaration='Je me rétracte du contrat WarBoost PRO.';
const emailOk=e=>typeof e==='string'&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export function withdrawalEmailConfigured(){return Boolean(env('WARBOOST_WITHDRAWAL_RESEND_KEY')&&emailOk(env('WARBOOST_WITHDRAWAL_FROM'))&&emailOk(env('WARBOOST_SUPPORT_EMAIL')))}
const fail=(code,message,status=409)=>{throw billingError(code,message,status)};
function publicReceipt(row){return row?{id:row.id,name:row.customer_name,email:row.customer_email,contract:row.stripe_subscription_id,received_at:row.received_at,declaration:row.declaration,status:row.status,receipt_email_accepted:Boolean(row.receipt_email_id),support_email_accepted:Boolean(row.support_email_id)}:null}
function receiptText(row){return `WarBoost — Accusé de réception de rétractation\nRéférence : ${row.id}\nNom : ${row.customer_name}\nContrat : ${row.stripe_subscription_id}\nRéception (UTC) : ${row.received_at}\nDéclaration : ${row.declaration}\nVotre demande est enregistrée. Elle sera traitée par WarBoost. Cet accusé ne confirme pas encore une résiliation ou un remboursement. Contact : support@warboost.fr.`}
async function sendEmail({to,subject,text,key}){
 if(!withdrawalEmailConfigured())return null;
 const r=await fetchWithTimeout('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env('WARBOOST_WITHDRAWAL_RESEND_KEY')}`,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from:env('WARBOOST_WITHDRAWAL_FROM'),to:[to],subject,text})},8000);
 if(!r.ok)return null;const body=await r.json();return typeof body.id==='string'&&body.id.length<200?body.id:null;
}
export function createWithdrawalService({db=billingDb,row=billingRow,subscriptions=async u=>effectiveSubscription(await Promise.all([getSubscription(u),getLiveLedgerSubscription(u)])),notify=sendEmail,price=livePriceId,product=liveProductId}={}){
 async function owned(user){
  if(!user?.id)fail('AUTH_REQUIRED','Connexion requise.',401);
  const account=await row('warboost_billing_accounts','user_id',user.id);
  const subs=(await subscriptions(user.id)).filter(s=>s.livemode===true&&s.stripe_customer_id===account?.stripe_live_customer_id&&s.stripe_price_id===price()&&s.stripe_product_id===product()&&/^sub_[a-zA-Z0-9]+$/.test(s.stripe_subscription_id||''));
  return subs.sort((a,b)=>Number(b.provider_event_created||0)-Number(a.provider_event_created||0))[0]||null;
 }
 async function find(user,sub){const rows=await db(`warboost_live_withdrawals?user_id=eq.${encodeURIComponent(user.id)}&stripe_subscription_id=eq.${encodeURIComponent(sub)}&select=*&limit=1`);return rows?.[0]||null}
 async function update(rowId,field,value){await db(`warboost_live_withdrawals?id=eq.${encodeURIComponent(rowId)}&${field}=is.null`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({[field]:value})})}
 return {
  async status(user){const sub=await owned(user);if(!sub)return {available:false,receipt:null};return {available:true,contract:sub.stripe_subscription_id,receipt:publicReceipt(await find(user,sub.stripe_subscription_id))}},
  async submit(user,input){
   const sub=await owned(user);if(!sub||input.contract!==sub.stripe_subscription_id)fail('CONTRACT_NOT_FOUND','Contrat WarBoost PRO introuvable.',404);
   const name=String(input.name||'').trim();const email=String(user.email||'').trim();
   if(input.confirmed!==true||name.length<2||name.length>160||/[\u0000-\u001f]/.test(name)||!emailOk(email))fail('WITHDRAWAL_CONFIRMATION_REQUIRED','Confirmez votre nom, votre contrat et votre décision.',400);
   let saved=await find(user,sub.stripe_subscription_id);
   if(!saved){
    await db('warboost_live_withdrawals?on_conflict=stripe_subscription_id',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({user_id:user.id,stripe_subscription_id:sub.stripe_subscription_id,customer_name:name,customer_email:email,declaration})});
    saved=await find(user,sub.stripe_subscription_id);
   }
   if(!saved)fail('WITHDRAWAL_NOT_STORED','La demande n’a pas pu être confirmée. Réessayez ou contactez support@warboost.fr.',503);
   // A saved declaration remains valid even when email delivery is unavailable.
   // Retrying never changes its timestamp, content, or contract.
   for(const [field,to,subject] of [['receipt_email_id',saved.customer_email,'WarBoost — Accusé de rétractation'],['support_email_id',env('WARBOOST_SUPPORT_EMAIL'),'WarBoost — Rétractation à traiter (arrêt du renouvellement et remboursement)']]){
    if(saved[field]||!emailOk(to))continue;
    try{const id=await notify({to,subject,text:receiptText(saved),key:`wb-${saved.id}-${field}`});if(id)await update(saved.id,field,id)}catch{/* Request persisted; delivery can be retried. */}
   }
   return {available:true,receipt:publicReceipt(await find(user,sub.stripe_subscription_id)||saved)};
  }
 };
}
export const liveWithdrawal=createWithdrawalService();
