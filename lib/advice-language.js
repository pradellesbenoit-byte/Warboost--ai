// The full player-advice pipeline (diagnostic, acquisition and HQ reference)
// currently has reviewed FR/EN copy only. Do not confuse partial UI dictionaries
// or the core engine's additional languages with end-to-end support.
export function adviceLanguage(locale){
  const value=String(locale||"").toLowerCase().split(/[-_]/)[0];
  return value==="fr"?"fr":value==="en"?"en":null;
}
export function adviceLanguageCopy(locale){
  if(String(locale).toLowerCase().startsWith("ja"))return {
    title:"保存済み育成プラン",saved:"保存済みプラン",open:"プランを開く",close:"プランを閉じる",
    unavailable:"この分析は現在、フランス語と英語で一貫して表示できます。言語を選択してください。保存済みプランとゲームデータは変更されません。",
    mismatch:"保存済みプランは別の言語、または複数の言語で記録されています。新しいスキャンは不要です。",
    refresh:"AI分析のみを更新",failed:"分析の言語を確認できませんでした。保存済みプランは保持されています。"
  };
  if(adviceLanguage(locale)==="fr")return {
    title:"Mon plan d’évolution",saved:"Dernier plan enregistré",open:"Ouvrir le plan",close:"Fermer le plan",
    unavailable:"L’analyse complète est actuellement disponible en français et en anglais. Choisis une langue ; tes plans enregistrés et tes données de jeu restent conservés.",
    mismatch:"Plan enregistré dans une autre langue — actualiser uniquement l’analyse IA. Aucun nouveau scan nécessaire.",
    refresh:"Actualiser uniquement l’analyse IA",failed:"La langue de l’analyse n’a pas pu être confirmée. Ton dernier plan est conservé."
  };
  return {
    title:"My upgrade plan",saved:"Last saved plan",open:"Open plan",close:"Close plan",
    unavailable:"The complete analysis is currently available in French and English. Choose a language; your saved plans and game data are preserved.",
    mismatch:"Plan saved in another language — refresh only the AI analysis. No new scan needed.",
    refresh:"Refresh only the AI analysis",failed:"The analysis language could not be confirmed. Your last saved plan is preserved."
  };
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
  let text=adviceTexts(value).join("\n");
  // Validation only; never rewrite or translate returned/stored game content.
  for(const name of ignoredNames.filter(name=>typeof name==="string"&&name.length>=2))
    text=text.split(name).join("");
  if(/[\u3040-\u30ff\u3400-\u9fff]/u.test(text))return false;
  if(expected==="fr"&&/\b(?:Your priorities|What to buy in Last War|Universal exclusive[- ]weapon shards|Exclusive[- ]weapon|Hero (?:level|stars)|Refresh [^\n]{0,90}data before|Selected TOP ?3)\b/i.test(text))return false;
  if(expected==="en"&&/\b(?:Actualise les données|Fragments universels|Quoi acheter|Priorités d[’']action)\b/i.test(text))return false;
  return true;
}
export function adviceResponseLanguageMatches(response,locale,state={}){
  const expected=adviceLanguage(locale),analysis=response?.analysis;
  return Boolean(expected&&analysis&&adviceLanguage(response.locale)===expected&&
    (!analysis.global_diagnostic?.locale||adviceLanguage(analysis.global_diagnostic.locale)===expected)&&
    adviceLanguage(analysis.locale)===expected&&adviceTextLanguageMatches({
      summary:analysis.summary,priorities:analysis.priorities,diagnostic:analysis.global_diagnostic
    },expected,{ignoredNames:[state.player?.name,...(state.squads||[]).flatMap(s=>(s?.heroes||[]).map(h=>h?.name))]}));
}
export function hqPrerequisiteLabel(value,locale){
  const match=String(value||"").match(/^(Tech Center|Tank Center|Barracks|Hospital|Drill Ground) (\d+)$/);
  if(adviceLanguage(locale)!=="fr"||!match)return String(value||"");
  const names={"Tech Center":"Centre de technologie","Tank Center":"Centre des chars",
    Barracks:"Caserne",Hospital:"Hôpital","Drill Ground":"Terrain d’entraînement"};
  return `${names[match[1]]} ${match[2]}`;
}
