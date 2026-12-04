// Candidate policy, not a production country allowlist. Amounts are EUR cents.
import {validLaunchTerritory} from "./launch-territory.js";
export const LAUNCH_PRICE=Object.freeze({amount:499,currency:"eur",interval:"month"});
export const CIBS_FOOTER="TVA non applicable, art. L. 223 et s. du code des impositions sur les biens et services (CIBS)";
export const EU_B2C="AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" ");
export const TAX_SOURCES=Object.freeze({
  fr:"https://entreprendre.service-public.gouv.fr/vosdroits/F36244",
  eu:"https://www.impots.gouv.fr/professionnel/suis-je-concerne-0",
  gb:"https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers",
  ca:"https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/digital-economy-gsthst/find-out-need-register/cross-border-threshold-amounts.html",
  au:"https://www.ato.gov.au/businesses-and-organisations/international-tax-for-business/non-resident-businesses-and-gst"
});
export function locationDecision(evidence,country,now=Date.now()){
  const no=reason=>({ok:false,reason});
  if(!evidence||evidence.country!==country||Date.parse(evidence.valid_until)<=now||
    !Number.isFinite(Date.parse(evidence.valid_until)))return no("LOCATION_EVIDENCE_MISSING_OR_EXPIRED");
  // Never accept a declaration, invoice webhook or client-provided evidence.
  if(evidence.issuer_country!==country||evidence.billing_country!==country||
    !(evidence.verified_by==="stripe-card+vercel-edge"&&evidence.network_country===country||
      evidence.verified_by==="stripe-bank+avs-address"))
    return no("LOCATION_EVIDENCE_CONFLICT");
  if(!validLaunchTerritory(evidence,country,now))return no("VAT_TERRITORY_REVIEW_REQUIRED");
  return {ok:true,country};
}
export function evaluateLaunchTax({profile,evidence,country,now=Date.now(),reserved={fr:0,eu:0}}){
  const deny=reason=>({eligible:false,reason,amount:499,currency:"eur",live_allowed:false});
  if(!/^[A-Z]{2}$/.test(country||""))return deny("COUNTRY_REQUIRED");
  const l=locationDecision(evidence,country,now);if(!l.ok)return deny(l.reason);
  if(!EU_B2C.includes(country)){
    // No worldwide authorisation follows from the French ruling.
    return deny(country==="GB"?"UK_NON_ESTABLISHED_REGISTRATION_REQUIRED":
      country==="CA"?"CANADA_FEDERAL_AND_PROVINCIAL_REVIEW_REQUIRED":
      country==="AU"?"AU_GST_TURNOVER_AND_REGISTRATION_REVIEW_REQUIRED":"JURISDICTION_NOT_DOCUMENTED");
  }
  if(profile?.year!==Number(new Intl.DateTimeFormat("en",{timeZone:"Europe/Paris",year:"numeric"}).format(now))||profile.ledger_complete!==true||
    !Number.isFinite(Date.parse(profile.ledger_reviewed_at))||Date.parse(profile.ledger_reviewed_at)>now+60000||
    now-Date.parse(profile.ledger_reviewed_at)>86400000)
    return deny("GLOBAL_TURNOVER_BASELINE_REQUIRED");
  if(profile.franchise_fr!==true)return deny("FR_FRANCHISE_NOT_APPLICABLE");
  for(const k of ["fr_previous","fr_current","eu_previous","eu_current"])
    if(!Number.isSafeInteger(profile[k])||profile[k]<0)return deny("GLOBAL_TURNOVER_BASELINE_REQUIRED");
  if(!Number.isSafeInteger(reserved.fr)||!Number.isSafeInteger(reserved.eu)||reserved.fr<0||reserved.eu<0)
    return deny("TURNOVER_RESERVATION_INVALID");
  if(profile.fr_previous>3750000||profile.fr_current+reserved.fr+499>4125000)
    return deny("FR_FRANCHISE_THRESHOLD_REVIEW");
  if(country!=="FR"){
    if(profile.single_establishment_fr!==true||profile.destination_option!==false)
      return deny("EU_TERRITORIALITY_CONDITIONS_REQUIRED");
    if(profile.eu_previous>1000000||profile.eu_current+reserved.eu+499>1000000)
      return deny("EU_DESTINATION_REGIME_REQUIRED");
  }
  return {eligible:true,live_allowed:false,amount:499,currency:"eur",regime:"franchise-fr",tax_year:profile.year,
    footer:CIBS_FOOTER,automatic_tax:false,tax_rates:[],country,
    fr_delta:499,eu_delta:country==="FR"?0:499,
    source:country==="FR"?TAX_SOURCES.fr:TAX_SOURCES.eu};
}
