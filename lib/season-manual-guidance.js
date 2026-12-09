import {canonicalLanguage,translator} from "../i18n.js";
import {seasonManualCopy} from "./season-manual-copy.js";
import {buildSeason7Guidance} from "./season7-guidance.js";

const PRESEASON_PRIORITIES=["season7_rules_preparation","season7_rules_buildings","season7_rules_battle"];
function valuePresent(value){return value!==null&&value!==undefined&&String(value).trim()!==""&&Number.isFinite(Number(value))}
function isFresh(timestamp,now){
  const parsed=Date.parse(timestamp||"");
  return Number.isFinite(parsed)&&parsed<=now+5*60*1000&&now-parsed<=72*60*60*1000;
}
function localizedRule(t,key){return t(key)}
export function buildSeasonManualGuidance(season={},locale="en-GB",{now=Date.now()}={}){
  const code=canonicalLanguage(locale)||"en-GB",t=translator(code);
  const parsedNumber=season?.number!==null&&season?.number!==undefined&&String(season.number).trim()!==""?Number(season.number):null;
  const number=Number.isSafeInteger(parsedNumber)&&parsedNumber>=1?parsedNumber:null;
  const lifecycle=String(season?.lifecycle||"unknown").toLowerCase();
  const fresh=isFresh(season?.updated_at,now);
  const explicitlyDeclared=["manual","scan"].includes(String(season?.lifecycle_source||"").toLowerCase());
  const preseason=number===7&&lifecycle==="preseason"&&explicitlyDeclared&&fresh;
  const active=number===7&&lifecycle==="active"&&explicitlyDeclared&&fresh;
  const oldS7=number===7&&!active&&!preseason;
  const selectedS7=number===7;
  const generic=seasonManualCopy(code,"season_manual_generic_other");
  const s7Knowledge=selectedS7?buildSeason7Guidance({season:{number:7,lifecycle:"active",lifecycle_source:"manual",updated_at:new Date(now).toISOString()}},code,now):null;
  const domain=id=>s7Knowledge?.domains?.find(row=>row.id===id)?.guidance||"";
  const topics=selectedS7?{
    resources:[domain("resources"),localizedRule(t,"season7_rules_buildings")].filter(Boolean).join(" "),
    curses:domain("curse_resistance"),
    worms:domain("alliance"),
    battle:domain("combat_plans"),
    alliance:domain("alliance"),
    boosts:[localizedRule(t,"season7_rules_boosts"),domain("seasonal_shop")].filter(Boolean).join(" "),
    profession_shop:[domain("profession"),domain("seasonal_shop"),localizedRule(t,"season7_rules_buildings")].filter(Boolean).join(" ")
  }:Object.fromEntries(["resources","curses","worms","battle","alliance","boosts","profession_shop"].map(topic=>[topic,generic]));
  if(preseason){
    topics.boosts=localizedRule(t,"season7_rules_preparation");
  }
  const priorities=selectedS7?(preseason?PRESEASON_PRIORITIES.map(key=>localizedRule(t,key)):
    [topics.resources,topics.battle,topics.alliance]):
    [seasonManualCopy(code,"season_manual_general"),generic,seasonManualCopy(code,"season_manual_no_free_answer")];
  const avoid=selectedS7?[domain("resources"),domain("combat_plans"),domain("seasonal_shop")]:
    [generic,seasonManualCopy(code,"season_manual_no_free_answer")];
  const status=preseason?"preseason":active?"active":oldS7?"general_only":number?"other_season":"unknown";
  const personalized=active&&fresh;
  const values=personalized?{
    day:valuePresent(season?.day)?Number(season.day):null,
    progress_pct:valuePresent(season?.progress_pct)?Number(season.progress_pct):null,
    profession:String(season?.profession||"").trim()||null,
    resistance:valuePresent(season?.resistance)?Number(season.resistance):null
  }:{day:null,progress_pct:null,profession:null,resistance:null};
  return {
    status,season_number:number,lifecycle,personalized,needs_confirmation:!personalized,
    pre_season:preseason,server_id:season?.server_id||null,updated_at:season?.updated_at||null,
    values,topics,priorities,avoid,
    no_gateway:true,
    advice:preseason
      ?localizedRule(t,"season7_rules_preparation")
      :active
        ?seasonManualCopy(code,"season_manual_general")
        :seasonManualCopy(code,"season_manual_general")
  };
}
