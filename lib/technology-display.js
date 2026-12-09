import {canonicalTechnologyName} from "./technology-scan.js";
import {translator} from "../i18n.js";

const SIEGE_LABELS=/Siege to Seize|Assiéger pour Saisir|Siège à conquête|Siège et conquête/giu;

export function technologyBranchDisplayName(key,name,locale="en"){
  const sourceName=String(name||key||"").trim();
  const canonicalKey=String(key||"")||canonicalTechnologyName(sourceName);
  const language=String(locale||"").toLowerCase();
  if(canonicalKey!=="siege_to_seize")return sourceName;
  return translator(language)("qg35_tech_siege_to_seize_pct");
}

export function localizeTechnologyAdviceText(value,locale="en"){
  if(typeof value!=="string")return value;
  const language=String(locale||"").toLowerCase();
  if(!language.startsWith("fr")&&!language.startsWith("en"))return value;
  const label=language.startsWith("fr")?"Siège et conquête":"Siege to Seize";
  return value.replace(SIEGE_LABELS,label);
}
