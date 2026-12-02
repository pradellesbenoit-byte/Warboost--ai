import {billingError} from "./billing-store.js";

// Capabilities, not operator switches. No verified evidence ingestion/reservation
// or provider-enforced per-renewal hold exists in this integration.
// A declared address, Stripe Tax "complete", or a paid webhook cannot enable it.
export function testDebitReadiness(){
  return Object.freeze({
    initial_debit_authorized:false,
    independent_country_validation:false,
    per_attempt_evidence_reservation:false,
    renewal_collection_controlled:false,
    existing_subscriptions_modified:false,
    reason:"TEST_PRECHARGE_VALIDATION_UNAVAILABLE"
  });
}

export function assertTestDebitReady(){
  throw billingError("TEST_PRECHARGE_VALIDATION_UNAVAILABLE",
    "Débit TEST bloqué : la validation indépendante du pays et le contrôle de chaque renouvellement ne sont pas disponibles. Aucun nouveau secret de paiement n’est transmis.",503);
}
