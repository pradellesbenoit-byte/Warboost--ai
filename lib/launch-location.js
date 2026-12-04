// Two independent server observations, never two copies of a client declaration.
import {createHash} from "node:crypto";
import {billingRow,billingRpc} from "./billing-store.js";
import {providerRequest} from "./stripe-test.js";
import {resolveLaunchBilling} from "./launch-billing-address.js";
import {qualifyLaunchTerritory} from "./launch-territory.js";
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
export async function storeAuditedLaunchEvidence(rpc,user,proof){
 await rpc("wb_launch_store_evidence",{p_user:user.id,p_evidence:proof});
 const saved=(await rpc("wb_launch_context",{p_user:user.id,p_period:null}))?.evidence;
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(saved?.audit_id||""))
  fail("LAUNCH_LOCATION_AUDIT_REQUIRED");
 if(saved.territory_address_digest!==proof.territory_address_digest||saved.country!==proof.country||
   saved.verified_by!==proof.verified_by)
  fail("LAUNCH_BILLING_CHANGED_REVIEW_REQUIRED");
 return saved;
}
export async function collectLaunchLocation(req,user,country,{provider=providerRequest,row=billingRow,rpc=billingRpc}={}){
 if(process.env.VERCEL!=="1"||process.env.VERCEL_ENV!=="preview")fail("TRUSTED_EDGE_LOCATION_REQUIRED");
 const network=String(req.headers?.["x-vercel-ip-country"]||"");
 if(!/^[A-Z]{2}$/.test(network))fail("TRUSTED_EDGE_LOCATION_REQUIRED");
 const account=await row("warboost_billing_accounts","user_id",user.id);
 if(!/^cus_[A-Za-z0-9]+$/.test(account?.stripe_customer_id||""))fail("SERVER_CUSTOMER_REQUIRED");
 const customer=await provider("customers/"+account.stripe_customer_id);
 if(customer.id!==account.stripe_customer_id||customer.livemode!==false||customer.deleted||
   customer.metadata?.warboost_user_id!==user.id)fail("LOCATION_CUSTOMER_OWNER_MISMATCH");
 const pmId=typeof customer.invoice_settings?.default_payment_method==="string"?
   customer.invoice_settings.default_payment_method:customer.invoice_settings?.default_payment_method?.id;
 if(!/^pm_[A-Za-z0-9]+$/.test(pmId||""))fail("SAVED_CARD_EVIDENCE_REQUIRED");
 const pm=await provider("payment_methods/"+pmId);
 const owner=typeof pm.customer==="string"?pm.customer:pm.customer?.id;
 if(pm.id!==pmId||owner!==customer.id||pm.livemode!==false||pm.type!=="card")fail("LOCATION_PAYMENT_METHOD_OWNER_MISMATCH");
 const resolved=resolveLaunchBilling(customer,pm,user.id),address=resolved.buyer.address;
 const billing=address.country,issuer=String(pm.card?.country||"");
 if(country!==network||country!==billing||country!==issuer)fail("LOCATION_EVIDENCE_CONFLICT");
 const territory=qualifyLaunchTerritory(address);
 const proof={country,billing_country:billing,issuer_country:issuer,network_country:network,
   scope:"stripe_sandbox",verified_by:"stripe-card+vercel-edge",
   territory_verified:!!territory.zone,territory,checked_at:territory.qualified_at,
   territory_address_digest:resolved.digest,billing_sources:resolved.sources,
   reference_digest:createHash("sha256").update(customer.id+"|"+pm.id).digest("hex"),
   valid_until:territory.valid_until};
 return storeAuditedLaunchEvidence(rpc,user,proof); // No raw IP/card/address retained.
}
