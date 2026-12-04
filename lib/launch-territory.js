// Classification of a declared billing address, NOT physical geolocation.
// Only sandbox evidence; no market approval or tax regime is granted here.
import {billingAddressDigest} from "./launch-billing-address.js";
export const TERRITORY_SOURCE="https://taxation-customs.ec.europa.eu/taxation/vat/vat-directive/how-does-vat-work/territorial-scope_en";
export const POSTAL_SOURCE="https://www.data.gouv.fr/datasets/base-officielle-des-codes-postaux";
const DE_POSTAL_SOURCES=["https://www.helgoland.de/rathaus","https://www.buesingen.de/de/Gemeindeverwaltung"];
export const TERRITORY_RULE="billing-vat-territory-2026-12-04-v1";
export function qualifyLaunchTerritory(address,now=Date.now()){
 const country=address?.country,postal=address?.postal_code||"",state=[address?.state,address?.city].filter(Boolean).join(" ").toUpperCase();
 let zone=null;
 // FR 01–95, including Corsica (20): conservative metropolitan postal scope.
 // No inference for overseas 97/98, Monaco, CEDEX 99 or malformed addresses.
 if(country==="FR"&&/^(?:0[1-9]|[1-8][0-9]|9[0-5])[0-9]{3}$/.test(postal)&&
   !/\b(?:GP|GF|MQ|RE|YT|NC|PF|PM|WF|BL|MF|TF|GUADELOUPE|GUYANE|MARTINIQUE|RÉUNION|REUNION|MAYOTTE|MONACO|FRENCH GUIANA|NEW CALEDONIA|POLYNÉSIE)\b/.test(state))
  zone="FR-metropolitan-postal-scope";
 // DE exceptions from the Commission's territorial table: Heligoland/Büsingen.
 if(country==="DE"&&/^[0-9]{5}$/.test(postal)&&!["27498","78266","00000"].includes(postal)&&
   !/HELGOLAND|HELIGOLAND|BÜSINGEN|BUSINGEN/.test(state))
  zone="DE-excluding-special-VAT-territories";
 return {rule:TERRITORY_RULE,scope:"stripe_sandbox",country,zone,
  classification:zone?"billing_address_in_documented_scope":"territory_review_required",
  address_digest:billingAddressDigest(address),source:TERRITORY_SOURCE,
  postal_sources:country==="FR"?[POSTAL_SOURCE]:country==="DE"?DE_POSTAL_SOURCES:[],
  qualified_at:new Date(now).toISOString(),valid_until:new Date(now+15*60000).toISOString(),
  physical_location_verified:false};
}
export function validLaunchTerritory(evidence,country,now=Date.now(),{allowExpired=false}={}){
 const q=evidence?.territory;
 return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(evidence?.audit_id||"")&&
  q?.rule===TERRITORY_RULE&&q.source===TERRITORY_SOURCE&&q.physical_location_verified===false&&q.scope==="stripe_sandbox"&&q.country===country&&
  q.classification==="billing_address_in_documented_scope"&&
  q.zone===(country==="FR"?"FR-metropolitan-postal-scope":country==="DE"?"DE-excluding-special-VAT-territories":null)&&!!q.zone&&
  /^[a-f0-9]{64}$/.test(q.address_digest||"")&&q.address_digest===evidence.territory_address_digest&&
  Number.isFinite(Date.parse(q.qualified_at))&&Date.parse(q.qualified_at)<=now+60000&&
  Date.parse(q.valid_until)>Date.parse(q.qualified_at)&&Date.parse(q.valid_until)-Date.parse(q.qualified_at)<=15*60000&&
  (allowExpired||Date.parse(q.valid_until)>now);
}
