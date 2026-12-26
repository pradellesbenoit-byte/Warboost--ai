import {canonicalLanguage,translator} from "../i18n.js";
import {seasonCoachQualityCopy} from "./season-coach-quality-copy.js";
import {seasonManualCopy,SEASON_MANUAL_PREPARATION_COPY,SEASON_MANUAL_BUILDING_GUIDANCE} from "./season-manual-copy.js";
import {legacySeasonReference} from "./season-legacy-reference.js";
import {buildSeason7Guidance} from "./season7-guidance.js";
import {buildCanonicalSeasonPlan, buildSeasonMobileBrief, getCanonicalSeason} from "./season-canonical-registry.js";
import {seasonAdviceLocale,getSeasonAdviceLocaleCopy} from "./season-advice-copy.js";

const valuePresent=value=>value!==null&&value!==undefined&&String(value).trim()!==""&&Number.isFinite(Number(value));
function isFresh(timestamp,now){
  const parsed=Date.parse(timestamp||"");
  return Number.isFinite(parsed)&&parsed<=now+5*60*1000&&now-parsed<=72*60*60*1000;
}
export function buildSeasonManualGuidance(season={},locale="en-GB",{now=Date.now(),state=null,canonicalRoleVerified=false}={}){
  const code=seasonAdviceLocale(canonicalLanguage(locale))||"en-GB",t=translator(code),quality=seasonCoachQualityCopy(code);
  const parsed=season?.number!==null&&season?.number!==undefined&&String(season.number).trim()!==""?Number(season.number):null;
  const number=Number.isSafeInteger(parsed)&&parsed>=0?parsed:null;
  const lifecycle=String(season?.lifecycle||"unknown").toLowerCase();
  const fresh=isFresh(season?.updated_at,now);
  const explicit=["manual","scan"].includes(String(season?.lifecycle_source||"").toLowerCase());
  const generic=seasonManualCopy(code,"season_manual_generic_other");
  const preparation=SEASON_MANUAL_PREPARATION_COPY[code];
  const localizedSeasonAdvice=getSeasonAdviceLocaleCopy(code);
  if(!preparation)throw new Error(`season_manual_preparation_copy_missing:${code}`);
  const phaseLabel=lifecycle==="preseason"?t("season_manual_preseason"):lifecycle==="active"?t("season_state_active"):lifecycle==="ended"?t("season_state_ended"):lifecycle==="interseason"?t("season_state_interseason"):t("season_unknown");
  const mergedState=state?{...state,season}:{season};
  const canonicalActive=number!==null&&number>=0&&number<=7&&lifecycle==="active"&&explicit&&fresh;
  const canonicalPlan=canonicalActive?buildCanonicalSeasonPlan({seasonNumber:number,state:mergedState,locale:code,now,canonicalRoleVerified}):null;
  const effectivePhase=explicit&&fresh&&(lifecycle==="active"||lifecycle==="preseason")?lifecycle:"unknown";
  const mobileBrief=buildSeasonMobileBrief({seasonNumber:number,lifecycle:effectivePhase,state:mergedState,locale:code,now,canonicalRoleVerified});
  if(number===0){
    const s0=getCanonicalSeason(0);
    const confirmedActive=lifecycle==="active"&&explicit&&fresh;
    const confirmedPre=lifecycle==="preseason"&&explicit&&fresh;
    const s0Plan=confirmedActive||confirmedPre?buildCanonicalSeasonPlan({seasonNumber:0,state:mergedState,locale:code,now,canonicalRoleVerified}):null;
     const priorities=mobileBrief?.priorities?.length?mobileBrief.priorities:[localizedSeasonAdvice.s0[0],localizedSeasonAdvice.s0[1],localizedSeasonAdvice.s0[2]];
    const topics={
       resources:localizedSeasonAdvice.s0[0],
       curses:localizedSeasonAdvice.caveat,
       worms:localizedSeasonAdvice.s0[3],
       battle:localizedSeasonAdvice.s0[1],
       alliance:localizedSeasonAdvice.s0[4],
       boosts:localizedSeasonAdvice.s0[1],
       profession_shop:localizedSeasonAdvice.s0[2]
    };
    return {
      status:confirmedActive?"active":confirmedPre?"preseason":"general_only",
      season_number:0,lifecycle,personalized:confirmedActive,needs_confirmation:!confirmedActive,
      pre_season:confirmedPre,server_id:season?.server_id||null,updated_at:season?.updated_at||null,
      values:confirmedActive?{day:valuePresent(season?.day)?Number(season.day):null,progress_pct:valuePresent(season?.progress_pct)?Number(season.progress_pct):null,profession:String(season?.profession||"").trim()||null,resistance:valuePresent(season?.resistance)?Number(season.resistance):null}:{day:null,progress_pct:null,profession:null,resistance:null},
       topics,priorities,avoid:mobileBrief?.avoid?.length?mobileBrief.avoid:quality.avoid,sources:s0.sources,canonical_season:s0Plan,mobile_brief:mobileBrief,no_gateway:true,
      advice:[t("season_s0_option"),phaseLabel].join(" · ")
    };
  }
  const preseason=number===7&&lifecycle==="preseason"&&season?.lifecycle_source==="manual"&&fresh;
  const active=number===7&&lifecycle==="active"&&explicit&&fresh;
  const generalS7=number===7&&!active&&!preseason;
  const legacy=legacySeasonReference(number,code);
  if(legacy){
    const confirmedActive=lifecycle==="active"&&explicit&&fresh;
    const confirmedPre=lifecycle==="preseason"&&explicit&&fresh;
    const contextual=text=>confirmedActive?text:`${legacy.reference} ${text}`;
    const topics=Object.fromEntries(Object.entries(legacy.topics).map(([key,text])=>[key,contextual(text)]));
    const priorities=confirmedActive?[topics.resources,topics.curses,topics.worms]:confirmedPre?[legacy.preparation,topics.resources,topics.worms]:[legacy.reference,topics.resources,topics.worms];
    return {status:confirmedActive?"active":confirmedPre?"preseason":"general_only",season_number:number,lifecycle,personalized:confirmedActive,needs_confirmation:!confirmedActive,pre_season:confirmedPre,server_id:season?.server_id||null,updated_at:season?.updated_at||null,values:confirmedActive?{day:valuePresent(season?.day)?Number(season.day):null,progress_pct:valuePresent(season?.progress_pct)?Number(season.progress_pct):null,profession:String(season?.profession||"").trim()||null,resistance:valuePresent(season?.resistance)?Number(season.resistance):null}:{day:null,progress_pct:null,profession:null,resistance:null},topics,priorities,avoid:quality.avoid,sources:legacy.sources,canonical_season:canonicalPlan,mobile_brief:mobileBrief,topic_labels:legacy.labels,no_gateway:true,advice:[`S${number} · ${legacy.name}`,phaseLabel].join(" · ")};
  }
  const inferred=buildSeason7Guidance({
    ...mergedState,
    season:{...(mergedState.season||{}),number:7,lifecycle:"active",lifecycle_source:"manual",updated_at:new Date(now).toISOString(),
      day:active?season?.day:null,progress_pct:active?season?.progress_pct:null,profession:active?season?.profession:null,resistance:active?season?.resistance:null},
    player:mergedState.player??season?.player,
    player_context:mergedState.player_context??season?.player_context,
    resources:season?.resources??mergedState.resources,
    shop:season?.shop??mergedState.shop
  },code,now);
  const byId=id=>inferred.domains.find(row=>row.id===id)?.guidance||"";
  const topics=number===7?{
    resources:[SEASON_MANUAL_BUILDING_GUIDANCE[code],byId("resources")].filter(Boolean).join(" "),
    curses:byId("curse_resistance"),
    worms:quality.worms,
    battle:byId("combat_plans"),
    alliance:byId("alliance"),
    boosts:quality.boosts,
    profession_shop:[byId("profession"),byId("seasonal_shop")].filter(Boolean).join(" ")
  }:Object.fromEntries(["resources","curses","worms","battle","alliance","boosts","profession_shop"].map(key=>[key,generic]));
  // Topics stay clean without repeating the phase label on every entry.
  const priorities=preseason
    ?[preparation,...quality.preparation]
    :active?[topics.resources,topics.battle,topics.alliance]
      :number===7?[seasonManualCopy(code,"season_manual_general"),quality.preparation[0],quality.preparation[1]]
      :[seasonManualCopy(code,"season_manual_general"),generic];
  const avoid=number===7?quality.avoid:quality.avoid.slice(1);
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
    values,topics,priorities,avoid,canonical_season:canonicalPlan,mobile_brief:mobileBrief,no_gateway:true,
    advice:[number?("S"+number):"",phaseLabel].filter(Boolean).join(" · ")
  };
}
