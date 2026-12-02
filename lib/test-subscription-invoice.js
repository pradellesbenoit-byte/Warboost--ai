import {prepareFrenchTestInvoice} from "./test-invoice-preparation.js";
import {evaluateTestPrecharge} from "./test-precharge.js";
export function prepareTestSubscriptionInvoice({price,product,evidence,policy,userId,phase,now=Date.now()}){
  const permit=evaluateTestPrecharge({evidence,policy,userId,phase,now});
  if(permit.price_id!==price?.id)throw Object.assign(new Error("TEST_INVOICE_PRICE_MISMATCH"),{code:"TEST_INVOICE_PRICE_MISMATCH"});
  const invoice=prepareFrenchTestInvoice({mode:"test",price,product,country:permit.country,
    taxRegime:permit.tax_regime,invoiceDate:new Date(now).toISOString().slice(0,10)});
  return Object.freeze({status:"TEST_SUBSCRIPTION_PARAMETERS_NOT_SENT",total:499,currency:"eur",
    invoice_update:invoice.candidate_draft_parameters,country_evidence_id:permit.evidence_id,
    evaluation_only:true,debit_authorized:false,renewal_collection_controlled:false,
    live_authorized:false,requires_before_use:["EXISTING_TEST_DRAFT_OWNERSHIP_AND_SUBSCRIPTION_LINK",
      "STRIPE_API_VERSION_AND_SUBSCRIPTION_INVOICE_TEST","DURABLE_DELIVERY",
      "PER_ATTEMPT_EVIDENCE_RESERVATION","RENEWAL_FINALIZATION_HOLD_AND_RECHECK"]});
}
