// Read-only bridge for an already bound candidate transaction. No refund API.
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
const id=x=>typeof x==="string"?x:x?.id;
export async function readCandidateRefund({contract,periods,user,provider}){
 const bound=periods.filter(p=>/^pi_[A-Za-z0-9]+$/.test(p.proof?.intent_id||"")&&
  /^in_[A-Za-z0-9]+$/.test(p.proof?.invoice_id||""));
 if(!bound.length)return {state:"NO_REAL_PROVIDER_BINDING",verified:false};
 if(bound.length!==1)fail("LAUNCH_REFUND_BINDING_AMBIGUOUS");
 const p=bound[0].proof;
 const invoice=await provider("invoices/"+p.invoice_id);
 const pi=await provider("payment_intents/"+p.intent_id+"?expand[]=latest_charge.refunds");
 const customer=await provider("customers/"+id(invoice.customer));
 if(contract.user_id!==user.id||invoice.id!==p.invoice_id||invoice.livemode!==false||
  invoice.status!=="paid"||invoice.amount_paid!==499||invoice.currency!=="eur"||
  !Number.isSafeInteger(invoice.created)||
  invoice.created*1000<Date.parse(contract.accepted_at)||id(invoice.payment_intent)!==pi.id||
  pi.id!==p.intent_id||pi.livemode!==false||pi.status!=="succeeded"||pi.amount_received!==499||
  pi.currency!=="eur"||id(pi.customer)!==customer.id||id(invoice.customer)!==customer.id||
  customer.livemode!==false||customer.metadata?.warboost_user_id!==user.id||
  pi.metadata?.warboost_user_id!==user.id||pi.metadata?.contract_id!==contract.id)
  fail("LAUNCH_PROVIDER_BINDING_MISMATCH");
 const charge=pi.latest_charge;
 if(!charge||typeof charge!=="object"||charge.livemode!==false||!charge.paid||!charge.captured||
  charge.currency!=="eur"||charge.amount!==499||id(charge.payment_intent)!==pi.id||
  charge.refunds?.has_more!==false)fail("LAUNCH_REFUND_PROOF_INCOMPLETE");
 const refunds=charge.refunds.data||[];
 if(!refunds.length&&charge.amount_refunded===0)return {state:"NOT_REFUNDED",verified:false};
 if(refunds.length!==1||charge.amount_refunded!==499||refunds[0].status!=="succeeded"||
  !Number.isSafeInteger(refunds[0].created)||!/^re_[A-Za-z0-9]+$/.test(refunds[0].id||"")||
  refunds[0].amount!==499||refunds[0].currency!=="eur"||id(refunds[0].payment_intent)!==pi.id||
  refunds[0].created*1000<Date.parse(contract.accepted_at))fail("LAUNCH_REFUND_PARTIAL_OR_AMBIGUOUS");
 return {verified:true,state:"STRIPE_TEST_REFUND_VERIFIED",proof:{intent_id:pi.id,invoice_id:invoice.id,
  refund_id:refunds[0].id,status:"succeeded",amount:499,currency:"eur",livemode:false,
  source:"stripe_test",provider_verified:true,observed_at:new Date().toISOString()}};
}
