import {billingRpc} from "./billing-store.js";

export const PRO_ADVICE_DAILY_LIMIT=50;
// The entitlement and UUID come only from the verified server authentication.
export async function reservePaidAdvice(user,entitlement,{rpc=billingRpc}={}){
  // Existing free beta grants stay unchanged. Only Stripe PRO is billed as this offer.
  if(entitlement?.source!=="stripe")return null;
  if(entitlement.active!==true||!user?.id)throw Object.assign(Error("PRO quota unavailable"),{code:"PRO_QUOTA_UNAVAILABLE",status:503});
  let result;
  try{result=await rpc("warboost_reserve_pro_advice",{p_user_id:user.id})}catch{
    throw Object.assign(Error("PRO quota unavailable"),{code:"PRO_QUOTA_UNAVAILABLE",status:503});
  }
  if(result?.limit!==PRO_ADVICE_DAILY_LIMIT||typeof result.allowed!=="boolean"||
      !Number.isInteger(result.remaining)||result.remaining<0||result.remaining>=PRO_ADVICE_DAILY_LIMIT||
      (!result.allowed&&result.remaining!==0)||!Number.isFinite(Date.parse(result.reset_at)))
    throw Object.assign(Error("PRO quota unavailable"),{code:"PRO_QUOTA_UNAVAILABLE",status:503});
  return result;
}
export async function admitPaidAdvice(res,user,entitlement,reserve=reservePaidAdvice){
  let quota;
  try{quota=await reserve(user,entitlement)}catch{
    res.status(503).json({ok:false,error:"PRO_QUOTA_UNAVAILABLE"});return false;
  }
  if(!quota)return true;
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-WarBoost-Advice-Limit",String(quota.limit));
  res.setHeader("X-WarBoost-Advice-Remaining",String(quota.remaining));
  res.setHeader("X-WarBoost-Advice-Reset",quota.reset_at);
  if(!quota.allowed){
    res.setHeader("Retry-After",String(Math.max(1,Math.ceil((Date.parse(quota.reset_at)-Date.now())/1000))));
    res.status(429).json({ok:false,error:"PRO_DAILY_ADVICE_LIMIT",limit:quota.limit,remaining:0,reset_at:quota.reset_at});
    return false;
  }
  return true;
}
