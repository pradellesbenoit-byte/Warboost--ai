import {evaluateLaunchTax,CIBS_FOOTER} from "./launch-tax-policy.js";
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
// Executable candidate protocol. Its caller supplies a provider adapter.
// Runtime integration below is SIMULATION ONLY; this is not a LIVE capability.
// No autonomous Stripe subscription, unpaid hosted invoice, automatic collection,
// client-confirmable PaymentIntent or legacy automatic_tax dependency is used.
export async function runControlledPeriod({period,userId,loadContext,reserve,record,provider}){
  if(provider.simulation!==true)fail("PROVIDER_PRECHARGE_GUARANTEE_NOT_PROVEN");
  if(!period||period.user_id!==userId||!period.id)fail("PERIOD_OWNER_REQUIRED");
  let reservedYear;
  const preflight=async()=>{
    const c=await loadContext();
    if(c.stopped===true)fail("CONTRACT_STOPPED");
    const d=evaluateLaunchTax(c);
    if(!d.eligible)fail(d.reason);
    if(reservedYear!==undefined&&reservedYear!==d.tax_year)fail("PERIOD_TAX_YEAR_CHANGED");
    return d;
  };
  const decision=await preflight();
  const lease=await reserve(period.id,decision);
  if(lease.state!=="reserved"||lease.acquired!==true)return {...lease,simulation:true};
  reservedYear=decision.tax_year;
  const key="wb-launch-"+period.id;
  let intentId,draftId;
  try{
    const draft=await provider.prepareInvoice({amount:499,currency:"eur",footer:decision.footer,
      automatic_tax:false,tax_rates:[],auto_advance:false,collection_method:"send_invoice",
      idempotency_key:key+"-draft"});
    draftId=draft.id;
    if(draft.status!=="draft"||draft.livemode!==false||draft.auto_advance!==false||
      draft.collection_method!=="send_invoice"||draft.amount_due!==499||draft.currency!=="eur"||
      draft.footer!==decision.footer||draft.automatic_tax?.enabled!==false||
      draft.hosted_invoice_url||draft.tax_rates?.length)fail("DRAFT_INVOICE_UNSAFE");
    const pi=await provider.createIntent({amount:499,currency:"eur",confirmation_method:"manual",
      capture_method:"manual",customer:period.customer_id,metadata:{contract_id:period.contract_id,
        period_id:period.id,warboost_user_id:userId},
      idempotency_key:key+"-intent"});
    intentId=pi.id;
    if(pi.livemode!==false||pi.amount!==499||pi.currency!=="eur"||
      pi.confirmation_method!=="manual"||pi.capture_method!=="manual")fail("PAYMENT_INTENT_UNSAFE");
    await preflight();
    const authorised=await provider.confirm(pi.id,key+"-confirm");
    if(authorised.status==="requires_action"){
      // No capture; the same persisted period must be reviewed/revalidated after
      // authentication. No automatic retry/second intent.
      await record("authentication_required",{intent_id:pi.id});
      return {state:"authentication_required",simulation:true};
    }
    if(authorised.status!=="requires_capture")fail("PAYMENT_AUTHORISATION_UNCONFIRMED");
    await preflight(); // New country, year, thresholds, expired proofs: fail closed.
    const rechecked=await provider.readDraft(draft.id);
    if(rechecked.status!=="draft"||rechecked.footer!==decision.footer||rechecked.amount_due!==499||
      rechecked.auto_advance!==false||rechecked.hosted_invoice_url)fail("DRAFT_INVOICE_CHANGED");
    const captured=await provider.capture(pi.id,key+"-capture");
    if(captured.status!=="succeeded"||captured.livemode!==false||
      captured.amount_received!==499||captured.currency!=="eur")fail("PAYMENT_CAPTURE_UNCONFIRMED");
    // Only AFTER capture. No unpaid Stripe-hosted link can bypass later controls.
    // Payment-to-invoice attachment is an explicit adapter capability, not a
    // fictitious paid_out_of_band operation. Acacia support remains unproven.
    const invoice=await provider.invoiceForPayment({invoice_id:draft.id,intent_id:pi.id,amount:499,currency:"eur",
      footer:decision.footer,automatic_tax:false,tax_rates:[],idempotency_key:key+"-invoice"});
    if(invoice.livemode!==false||invoice.status!=="paid"||invoice.amount_paid!==499||
      invoice.currency!=="eur"||invoice.payment_intent!==pi.id||invoice.footer!==CIBS_FOOTER)
      fail("INVOICE_PAYMENT_LINK_UNVERIFIED");
    await record("simulated_paid",{intent_id:pi.id,invoice_id:invoice.id,amount:499,currency:"eur"});
    return {state:"simulated_paid",simulation:true,amount:499,currency:"eur"};
  }catch(e){
    // No retry after unknown remote result; no second capture, no lease expiry
    // reacquisition. Keep the entire period reserved for reconciliation.
    await record("review_required",{reason:/^[A-Z_]+$/.test(e.code||"")?e.code:"PROVIDER_RESULT_AMBIGUOUS",
      operation_key:key,...(intentId?{intent_id:intentId}:{}),...(draftId?{draft_id:draftId}:{})});
    throw e;
  }
}
