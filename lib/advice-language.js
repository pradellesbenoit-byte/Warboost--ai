import {canonicalLanguage,translator,LANGUAGES,localeFor} from "../i18n.js";
import ADVICE_POLICY_COPY from "./advice-policy-copy.js";
import ADVICE_SAVE_COPY from "./advice-save-copy.js";
import {verifyLocalizedManifest,createLocalizedMessages} from "./localized-message.js";
import {API_COPY_FACTORIES} from "./api-copy-factories.js";

// The selector and API share the exact offered locale codes. Language support
// must not be confused with proof that every dynamic message is translated.
export function adviceLanguage(locale){
  return canonicalLanguage(locale);
}
export const SUPPORTED_ADVICE_LOCALES=Object.freeze(LANGUAGES.map(([code])=>code).filter(code=>code!=="auto"));
export function adviceLanguageCopy(locale){
  const code=adviceLanguage(locale)||"en-GB",t=translator(code);
  return {...ADVICE_POLICY_COPY[code],saveFailed:ADVICE_SAVE_COPY[code],title:t("upgrade_plan_title"),
    saved:t("upgrade_plan_saved_current"),open:t("upgrade_plan_open"),close:t("upgrade_plan_close")};
}
function adviceTexts(value){
  const keys=new Set(["title","action","why","reason","impact","summary","current_label","next_target","prerequisite"]);
  const texts=[];
  const visit=row=>{
    if(Array.isArray(row)){row.forEach(visit);return;}
    if(!row||typeof row!=="object")return;
    for(const [key,v] of Object.entries(row)){
      if(keys.has(key)&&typeof v==="string")texts.push(v);
      else if(v&&typeof v==="object")visit(v);
    }
  };
  visit(value);return texts;
}
export function adviceTextLanguageMatches(value,locale,{ignoredNames=[]}={}){
  const expected=adviceLanguage(locale);if(!expected)return false;
  if(value?.text_manifest)return verifyLocalizedManifest(value,expected,{allowedNames:ignoredNames});
  // Legacy snapshots have no per-message provenance. Keep them intact, but
  // never treat an unverified non-English/French snapshot as newly localized.
  if(!["fr","en-GB","en-US"].includes(expected))return false;
  let text=adviceTexts(value).join("\n");
  // Validation only; never rewrite or translate returned/stored game content.
  for(const name of ignoredNames.filter(name=>typeof name==="string"&&name.length>=2))
    text=text.split(name).join("");
  if(/[\u3040-\u30ff\u3400-\u9fff]/u.test(text))return false;
  if(expected==="fr"&&/\b(?:Your priorities|What to buy in Last War|Universal exclusive[- ]weapon shards|Exclusive[- ]weapon|Hero (?:level|stars)|Refresh [^\n]{0,90}data before|Selected TOP ?3)\b/i.test(text))return false;
  if(expected.startsWith("en")&&/\b(?:Actualise les données|Fragments universels|Quoi acheter|Priorités d[’']action)\b/i.test(text))return false;
  return true;
}
export function adviceResponseLanguageMatches(response,locale,state={}){
  const expected=adviceLanguage(locale),analysis=response?.analysis;
  return Boolean(expected&&analysis&&analysis.text_schema===1&&analysis.text_manifest&&
    adviceLanguage(response.locale)===expected&&
    (!analysis.global_diagnostic?.locale||adviceLanguage(analysis.global_diagnostic.locale)===expected)&&
    adviceLanguage(analysis.locale)===expected&&adviceTextLanguageMatches({
      summary:analysis.summary,priorities:analysis.priorities,diagnostic:analysis.global_diagnostic,
      text_locale:analysis.text_locale,text_schema:analysis.text_schema,text_manifest:analysis.text_manifest
    },expected,{ignoredNames:[state.player?.name,...(state.squads||[]).flatMap(s=>(s?.heroes||[]).map(h=>h?.name))]}));
}
export function hqPrerequisiteLabel(value,locale){
  const match=String(value||"").match(/^(Tech Center|Tank Center|Barracks|Hospital|Drill Ground) (\d+)$/);
  const code=adviceLanguage(locale),level=match&&Number(match[2]);
  if(!code||!match||!Number.isSafeInteger(level))return String(value||"");
  const ids={"Tech Center":"tech_center","Tank Center":"tank_center",Barracks:"barracks",
    Hospital:"hospital","Drill Ground":"drill_ground"};
  const names=API_COPY_FACTORIES.API_SUPPLEMENT(createLocalizedMessages(code)).site_12();
  return `${names[ids[match[1]]]} ${new Intl.NumberFormat(localeFor(code)).format(level)}`;
}
