import {env,billingRpc} from "./billing-store.js";
export async function launchEntitlement(user){
 if(env("WARBOOST_COMMERCIAL_MODE")!=="test"||env("VERCEL_ENV")!=="preview"||
  env("WARBOOST_APP_URL").replace(/\/$/,"")!=="https://checkout-test.warboost.fr"||
  env("VERCEL_GIT_COMMIT_REF")!=="warboost-free-account-preview-20261117"||
  env("SUPABASE_URL").replace(/\/$/,"")!=="https://zaioadmbhqzeihkvdjsd.supabase.co"||
  user?.app_metadata?.warboost_contract_test!==true)return {active:false};
 try{return await billingRpc("wb_launch_entitlement",{p_user:user.id})}
 catch(e){if(e.code==="COMMERCIAL_SCHEMA_MISSING")return {active:false};throw e}
}
