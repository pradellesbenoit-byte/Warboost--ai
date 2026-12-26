import {canonicalLanguage} from "../i18n.js";
import {createLocalizedMessages} from "./localized-message.js";
import {API_COPY_FACTORIES} from "./api-copy-factories.js";
import {
  S7_KNOWLEDGE_REVIEWED_ON,S7_CROSS_CHECKED_SOURCES,S7_SOURCE_DIVERGENCES,
  S7_COMBAT_PLANS,S7_RESOURCES,S7_MAP_AND_BUILDINGS,S7_AWAKENINGS,
  S7_PROFESSIONS_AND_SHOPS,S7_RELATIVE_MILESTONES,confirmedS7MainSquadType,
  computeRelativeSeasonDay,buildPersonalizedS7Plan
} from "./season7-knowledge.js";
import {seasonAdviceLocale,getSeasonAdviceLocaleCopy,SEASON7_ADVANCED_COPY} from "./season-advice-copy.js";
const REVIEWED_ON=S7_KNOWLEDGE_REVIEWED_ON;
const SOURCES=S7_CROSS_CHECKED_SOURCES;
const DOMAIN_SOURCES=Object.freeze({
  curse_resistance:["cpt-curse-lab","cpt-blessing-fountain","cpt-season-map","cpt-hedge-resources","lastwarcodex-s7"],
  combat_plans:["official-combat-plans","cpt-combat-lab","whiskey-s7-live","wardawgg-s7","lastwartutorial-w1","cpt-s7-awakenings","cpt-s7-tactics-cards","lastwarrank-s7-tactics-cards","lastwarhub-squads"],
  alliance:["official-alliance-skills","official-season-map","cpt-season-map","whiskey-s7-data","lastwarrank-s7","cpt-hedge-ultimate"],
  resources:["cpt-season-map","cpt-season-update","cpt-hedge-resources","lastwarcodex-s7"],
  profession:["whiskey-s7-data","lastwarcodex-s7","wardawgg-s7"],
  seasonal_shop:["cpt-hedge-resources","lastwarrank-s7"]
});
const asTime=value=>{const result=Date.parse(value||"");return Number.isFinite(result)?result:null};
const localized=locale=>{
  const messages=createLocalizedMessages(locale||"en-GB");
  const code=guidanceLocale(locale);
  const advice=key=>messages.text(`season7_advice_${key}`);
  const advanced=SEASON7_ADVANCED_COPY[code];
  return {...API_COPY_FACTORIES.API_SUPPLEMENT(messages).site_11(),
    summary:advice("summary"),refresh:advice("refresh"),
     awakeningMatched:advanced.awakening_matched,
     awakeningUnknown:advanced.awakening_unknown,
     heroTactics:advanced.hero_tactics,
     objectivePvp:advanced.objective_pvp,
     objectivePve:advanced.objective_pve,
     diplomacyUnavailable:advanced.diplomacy_unavailable,
     troops:getSeasonAdviceLocaleCopy(code).troops,
    preparation:messages.text("season_manual_preparation_advice"),
    domains:{
       curse_resistance:advice("curse_resistance"),
       combat_plans:[advice("combat_plans"),advice("hero_tactics")].filter(Boolean).join(" "),
      alliance:[advice("alliance"),advanced.diplomacy_unavailable].filter(Boolean).join(" "),resources:advice("resources"),
      profession:advice("profession"),seasonal_shop:advice("seasonal_shop")
    },
    domainTitles:Object.fromEntries(Object.keys(DOMAIN_SOURCES).map(id=>[
      id,messages.text(`season7_domain_${id}`)
    ]))};
};
const guidanceLocale=locale=>{
  return seasonAdviceLocale(canonicalLanguage(locale))||"en-GB";
};
const objectiveFocusFor=state=>{
  const value=String(state?.player_context?.objective||state?.player?.objective||"").trim().toLowerCase();
  if(/\b(pvp|vs|arena|duel|war)\b/.test(value))return "pvp";
  if(/\b(pve|boss|campaign|zombie|monster|story)\b/.test(value))return "pve";
  return null;
};

export function buildSeason7Guidance(state={},locale="en",now=Date.now(),{canonicalRoleVerified=false}={}){
  const season=state?.season||{},number=season.number!==null&&season.number!==undefined&&season.number!==""?Number(season.number):null,lifecycle=String(season.lifecycle||season.status||"").trim().toLowerCase();
  const lifecycleSource=String(season.lifecycle_source||season.status_source||"").trim().toLowerCase();
  const updatedAt=asTime(season.updated_at),age=updatedAt===null?null:Math.max(0,now-updatedAt);
  const explicitActive=lifecycle==="active"&&["manual","scan"].includes(lifecycleSource);
  const recent=age!==null&&updatedAt<=now+5*60*1000&&age<=72*60*60*1000;
  const active=number===7&&explicitActive&&recent;
  const knownOtherSeason=Number.isInteger(number)&&number>=0&&number!==7;
  const endedS7=number===7&&["ended","interseason","finished","complete","completed","closed","over"].includes(lifecycle);
  const preSeason=number===7&&lifecycle==="preseason"&&lifecycleSource==="manual"&&recent;
  const copy=localized(locale);
  const objectiveFocus=objectiveFocusFor(state);
  const objectiveGuidance=objectiveFocus==="pvp"?copy.objectivePvp:objectiveFocus==="pve"?copy.objectivePve:null;
  if(objectiveGuidance)copy.domains.combat_plans=[copy.domains.combat_plans,objectiveGuidance].filter(Boolean).join(" ");
  copy.objectiveFocus=objectiveFocus;
  copy.objectiveGuidance=objectiveGuidance;
  const shop=state?.shop||{},shopAt=asTime(shop.updated_at);
  const shopFresh=shopAt!==null&&shopAt<=now+5*60*1000&&now-shopAt<=12*60*60*1000&&
    String(shop.currency||"").trim()&&shop.currency_balance!==null&&shop.currency_balance!==undefined&&
    shop.currency_balance!==""&&Number.isFinite(Number(shop.currency_balance))&&Array.isArray(shop.offers)&&shop.offers.length>0;
  const profession=String(season.profession||"").trim();
  const resistance=season.resistance!==null&&season.resistance!==undefined&&season.resistance!==""&&
    Number.isFinite(Number(season.resistance))&&Number(season.resistance)>=0?Number(season.resistance):null;
  const role=canonicalRoleVerified?String(state?.player?.role||"").toUpperCase():"";
  const objective=String(state?.player_context?.objective||"").toLowerCase();
  const resources=state?.resources||{};
  const resourceStamp=asTime(resources?.updated_at);
  const resourceEvidence=Boolean(resourceStamp!==null&&resourceStamp<=now+5*60*1000&&now-resourceStamp<=72*60*60*1000&&
    resources&&typeof resources==="object"&&
    ["confirmed_scan","manual_profile","account_review"].includes(String(resources.source||""))&&
    Object.entries(resources).some(([key,value])=>/mithril|sacred.?water|gold.?dust/i.test(key)&&
      value!==null&&value!==""&&Number.isFinite(Number(value))&&Number(value)>=0));
  const domains=[
    {id:"curse_resistance",status:resistance===null?"unknown":"account_value_recorded",evidence:resistance===null?"unknown":"saved_account_field_not_independently_verified",observed:resistance===null?null:{resistance},source_ids:DOMAIN_SOURCES.curse_resistance},
    {id:"combat_plans",status:"verify_in_game",objective:["pvp","pve","vs"].includes(objective)?objective:"unknown",source_ids:DOMAIN_SOURCES.combat_plans},
    {id:"alliance",status:["R4","R5"].includes(role)?"leader_context_confirmed":"server_rules_need_review",role:["R4","R5"].includes(role)?role:null,source_ids:DOMAIN_SOURCES.alliance},
    {id:"resources",status:resourceEvidence?"account_resources_recorded":"cost_and_stock_unknown",source_ids:DOMAIN_SOURCES.resources},
    {id:"profession",status:profession?"profession_recorded_not_skill_verified":"profession_unknown",profession:profession||null,source_ids:DOMAIN_SOURCES.profession},
    {id:"seasonal_shop",status:shopFresh?"fresh_observed_shop":"offer_currency_or_balance_unknown",purchase_recommended:false,source_ids:DOMAIN_SOURCES.seasonal_shop}
  ].map(domain=>{
    const sourceKinds=domain.source_ids.map(id=>SOURCES.find(source=>source.id===id)?.kind);
    const officialReference=sourceKinds.includes("official");
    return {...domain,title:copy.domainTitles[domain.id],reference_status:officialReference?"confirmed_official_reference":sourceKinds.length?"community_estimate":"unknown_reference",
      player_state:domain.status, guidance:copy.domains[domain.id]};
  });
  const status=active?"active_confirmed":preSeason?"preseason_confirmed":knownOtherSeason||endedS7?"not_s7":number===7?"general_only":"season_unconfirmed";
  const sources=SOURCES.map(source=>({...source,source_status:source.kind==="official"?"official_reference":"community_reference_not_game_state"}));
  const relativeSchedule=active?computeRelativeSeasonDay({server_start_date:season.server_start_date,day:season.day},now):null;
  const confirmedMainType=active?confirmedS7MainSquadType(state):null;
  const personalizedS7=active?buildPersonalizedS7Plan({state,mainType:confirmedMainType,locale,now,canonicalRoleVerified,adviceCopy:copy}):null;
  const s7Reference=active?{
    combat_plans:S7_COMBAT_PLANS,
    resources:S7_RESOURCES,
    map_and_buildings:S7_MAP_AND_BUILDINGS,
    awakenings:S7_AWAKENINGS,
    professions_and_shops:S7_PROFESSIONS_AND_SHOPS,
    relative_milestones:S7_RELATIVE_MILESTONES,
    divergences:S7_SOURCE_DIVERGENCES
  }:null;
  return {
    status,active,refresh_required:!active&&!preSeason&&!knownOtherSeason&&!endedS7,season_number:Number.isInteger(number)?number:null,
    copy_locale:guidanceLocale(locale),
    lifecycle:explicitActive?"active_confirmed":lifecycle||"unknown",lifecycle_source:lifecycleSource||null,
    updated_at:season.updated_at||null,age_hours:age===null?null:Math.round(age/3600000),
    relative_schedule:relativeSchedule,
    summary:active?copy.summary:preSeason?copy.preparation:number===7&&!endedS7?copy.refresh:!knownOtherSeason?copy.refresh:null,
    preseason_observed:preSeason,
    domains:active?domains:[],sources:active?sources:[],
    s7_reference:s7Reference,
    personalized_s7:personalizedS7,
    evidence_policy:"official references describe systems; community tables are estimates; saved account fields are not independent in-game verification",
    numeric_upgrade_advice:false,purchase_recommended:false,guaranteed_power_gain:false,
    reviewed_on:REVIEWED_ON
  };
}
