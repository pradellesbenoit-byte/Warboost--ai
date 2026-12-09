// Server-only TEST evidence evaluator. A browser country, IP or paid webhook
// cannot issue this permit. No implementation here claims legal approval.
import {billingDb,billingError} from "./billing-store.js";
const reject=code=>{throw billingError(code,code,403)};
export function evaluateTestPrecharge({evidence,policy,userId,phase,now=Date.now()}){
  if(policy?.mode!=="test"||policy?.status!=="reviewed_test"||
    !/^[a-f0-9]{64}$/.test(policy?.review_sha256||"")||policy?.id!==evidence?.policy_id||
    !/^price_[a-zA-Z0-9_]+$/.test(policy?.price_id||""))
    reject("TEST_COUNTRY_POLICY_NOT_REVIEWED");
  if(!["initial","renewal"].includes(phase)||evidence?.user_id!==userId||
    evidence?.phase!==phase||evidence?.mode!=="test"||evidence?.revoked!==false||
    !Number.isFinite(Date.parse(evidence?.valid_until))||Date.parse(evidence.valid_until)<=now||
    !Number.isFinite(Date.parse(evidence?.verified_at))||Date.parse(evidence.verified_at)>now||
    typeof evidence?.subject_reference!=="string"||!evidence.subject_reference||
    !Array.isArray(evidence?.sources)||evidence.sources.length<2)
    reject("TEST_COUNTRY_EVIDENCE_MISSING_OR_STALE");
  if(evidence.country!=="FR"||evidence.tax_regime!=="FR_FRANCHISE_CONFIRMED"||
    evidence.total!==499||evidence.currency!=="eur"||evidence.price_id!==policy.price_id||
    policy?.country!=="FR"||policy?.tax_regime!=="FR_FRANCHISE_CONFIRMED")
    reject("TEST_COUNTRY_PRICE_TAX_NOT_APPROVED");
  const allowed=new Set(["verified_billing_address","validated_residency_document","payment_issuer_country"]);
  const kinds=new Set(),providers=new Set();
  for(const s of evidence.sources){
    if(!s||!allowed.has(s.kind)||s.country!==evidence.country||!s.independent_origin||
      !/^[a-f0-9]{64}$/.test(s.reference_sha256||""))reject("TEST_COUNTRY_EVIDENCE_CONFLICT");
    kinds.add(s.kind);providers.add(s.independent_origin);
  }
  if(kinds.size<2||providers.size<2||
    !kinds.has("validated_residency_document")&&!kinds.has("verified_billing_address"))
    reject("TEST_COUNTRY_EVIDENCE_NOT_INDEPENDENT");
  return Object.freeze({test:true,phase,country:"FR",total:499,currency:"eur",
    tax_regime:evidence.tax_regime,price_id:evidence.price_id,
    subject_reference:evidence.subject_reference,evidence_id:evidence.id,
    live_authorized:false,charge_executed:false});
}
export async function assertTestCheckoutExecutable(userId){
  await loadTestPrecharge(userId,"initial");
  // Evidence evaluation is implemented, but no validated provider-side hold
  // and per-attempt reservation adapter exists yet. Even reviewed evidence
  // must NOT unlock an automatic subscription/renewal by itself.
  reject("TEST_PRECHARGE_EXECUTION_ADAPTER_NOT_VALIDATED");
}
export async function loadTestPrecharge(userId,phase,{db=billingDb,now=Date.now()}={}){
  // No fields from HTTP except the authenticated user id. Revocation, changed
  // residence or renewal require a fresh server-issued per-attempt record.
  const records=await db(`warboost_test_charge_evidence?user_id=eq.${encodeURIComponent(userId)}&phase=eq.${phase}&revoked=eq.false&order=verified_at.desc&limit=1`);
  const evidence=records?.[0];
  if(!evidence)reject("TEST_COUNTRY_EVIDENCE_REQUIRED");
  const policies=await db(`warboost_test_charge_policies?id=eq.${encodeURIComponent(evidence.policy_id)}&limit=1`);
  return evaluateTestPrecharge({evidence,policy:policies?.[0],userId,phase,now});
}
