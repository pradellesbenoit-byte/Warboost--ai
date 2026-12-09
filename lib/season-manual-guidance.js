import {canonicalLanguage} from "../i18n.js";
import {seasonManualCopy,SEASON_MANUAL_PREPARATION_COPY,SEASON_MANUAL_BUILDING_GUIDANCE} from "./season-manual-copy.js";
import {buildSeason7Guidance} from "./season7-guidance.js";

const valuePresent=value=>value!==null&&value!==undefined&&String(value).trim()!==""&&Number.isFinite(Number(value));
function isFresh(timestamp,now){
  const parsed=Date.parse(timestamp||"");
  return Number.isFinite(parsed)&&parsed<=now+5*60*1000&&now-parsed<=72*60*60*1000;
}
export function buildSeasonManualGuidance(season={},locale="en-GB",{now=Date.now()}={}){
  const code=canonicalLanguage(locale)||"en-GB";
  const parsed=season?.number!==null&&season?.number!==undefined&&String(season.number).trim()!==""?Number(season.number):null;
  const number=Number.isSafeInteger(parsed)&&parsed>=1?parsed:null;
  const lifecycle=String(season?.lifecycle||"unknown").toLowerCase();
  const fresh=isFresh(season?.updated_at,now);
  const explicit=["manual","scan"].includes(String(season?.lifecycle_source||"").toLowerCase());
  const preseason=number===7&&lifecycle==="preseason"&&season?.lifecycle_source==="manual"&&fresh;
  const active=number===7&&lifecycle==="active"&&explicit&&fresh;
  const generalS7=number===7&&!active&&!preseason;
  const generic=seasonManualCopy(code,"season_manual_generic_other");
  const inferred=buildSeason7Guidance({
    season:{number:7,lifecycle:"active",lifecycle_source:"manual",updated_at:new Date(now).toISOString(),
      day:season?.day,progress_pct:season?.progress_pct,profession:season?.profession,resistance:season?.resistance},
    player:season?.player,player_context:season?.player_context,resources:season?.resources,shop:season?.shop
  },code,now);
  const byId=id=>inferred.domains.find(row=>row.id===id)?.guidance||"";
  const topics=number===7?{
    resources:[SEASON_MANUAL_BUILDING_GUIDANCE[code]||SEASON_MANUAL_BUILDING_GUIDANCE["en-GB"],byId("resources")].filter(Boolean).join(" "),
    curses:byId("curse_resistance"),
    worms:byId("alliance"),
    battle:byId("combat_plans"),
    alliance:byId("alliance"),
    boosts:byId("seasonal_shop"),
    profession_shop:[byId("profession"),byId("seasonal_shop")].filter(Boolean).join(" ")
  }:Object.fromEntries(["resources","curses","worms","battle","alliance","boosts","profession_shop"].map(key=>[key,generic]));
  if(preseason){
    for(const key of Object.keys(topics))topics[key]=SEASON_MANUAL_PREPARATION_COPY[code]||SEASON_MANUAL_PREPARATION_COPY["en-GB"];
  }
  const priorities=preseason
    ?[SEASON_MANUAL_PREPARATION_COPY[code]||SEASON_MANUAL_PREPARATION_COPY["en-GB"],seasonManualCopy(code,"season_manual_general"),generic]
    :active?[topics.resources,topics.battle,topics.alliance]
      :[seasonManualCopy(code,"season_manual_general"),generic,seasonManualCopy(code,"season_manual_no_free_answer")];
  const avoid=number===7?[topics.resources,topics.battle,topics.boosts]:[generic,seasonManualCopy(code,"season_manual_no_free_answer")];
  const values=active?{
    day:valuePresent(season?.day)?Number(season.day):null,
    progress_pct:valuePresent(season?.progress_pct)?Number(season.progress_pct):null,
    profession:String(season?.profession||"").trim()||null,
    resistance:valuePresent(season?.resistance)?Number(season.resistance):null
  }:{day:null,progress_pct:null,profession:null,resistance:null};
  const status=preseason?"preseason":active?"active":generalS7?"general_only":number?"other_season":"unknown";
  return {
    status,season_number:number,lifecycle,personalized:active,needs_confirmation:!active,
    pre_season:preseason,server_id:season?.server_id||null,updated_at:season?.updated_at||null,
    values,topics,priorities,avoid,no_gateway:true,
    advice:preseason?SEASON_MANUAL_PREPARATION_COPY[code]||SEASON_MANUAL_PREPARATION_COPY["en-GB"]:seasonManualCopy(code,"season_manual_general")
  };
}
