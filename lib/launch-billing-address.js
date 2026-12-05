// Server-only TEST resolution. Customer declarations are NOT bank/AVS evidence.
import {createHash} from "node:crypto";
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
const id=x=>typeof x==="string"?x:x?.id;
const clean=x=>typeof x==="string"?x.normalize("NFC").trim().replace(/\s+/g," "):"";
const key=x=>clean(x).toUpperCase();
export const billingAddressDigest=address=>createHash("sha256").update(JSON.stringify(
 ["line1","line2","postal_code","city","state","country"].map(k=>[k,key(address?.[k])])
)).digest("hex");
export function resolveLaunchBilling(customer,pm,userId,{expectedPaymentMethod=null}={}){
 if(customer?.object!=="customer"||!/^cus_[A-Za-z0-9]+$/.test(customer.id||"")||customer.livemode!==false||customer.deleted||
   !userId||customer.metadata?.warboost_user_id!==userId)
  fail("LOCATION_CUSTOMER_OWNER_MISMATCH");
 if(pm?.object!=="payment_method"||!/^pm_[A-Za-z0-9]+$/.test(pm.id||"")||pm.livemode!==false||pm.type!=="card"||
   id(pm.customer)!==customer.id||(expectedPaymentMethod||id(customer.invoice_settings?.default_payment_method))!==pm.id)
  fail("LOCATION_PAYMENT_METHOD_OWNER_MISMATCH");
 const declared=customer.address||{},card=pm.billing_details?.address||{},address={},sources={};
 for(const field of ["line1","line2","postal_code","city","state","country"]){
  const a=clean(declared[field]),b=clean(card[field]);
  if(a&&b&&key(a)!==key(b))fail("LAUNCH_BILLING_DETAILS_CONFLICT");
  address[field]=a||b;sources[field]=a?"customer":b?"payment_method":"missing";
 }
 address.country=key(address.country);
 const a=clean(customer.name),b=clean(pm.billing_details?.name);
 if(a&&b&&key(a)!==key(b))fail("LAUNCH_BILLING_DETAILS_CONFLICT");
 const name=a||b;
 if(!name||name.length>200||!address.line1||!address.city||!address.postal_code||
   !/^[A-Z]{2}$/.test(address.country)||Object.values(address).some(v=>v.length>250||/[\x00-\x1f]/.test(v)))
  fail("LAUNCH_INVOICE_BUYER_INCOMPLETE");
 return {buyer:{name,address},digest:billingAddressDigest(address),sources,
  // These are declarations. Only pm.card.checks can supply AVS.
  avs:pm.card?.checks||{}};
}
