import {canonicalHeroName} from "./heroes.js";
import {freshnessInfo} from "./data-freshness.js";
import {adviceLanguage,adviceTextLanguageMatches} from "./advice-language.js";
import {createLocalizedMessages} from "./localized-message.js";
import {publicUiCopy} from "./public-ui-copy.js";

const PLAN_PREFIX="warboost_player_upgrade_plan_v2:";
const REMINDER_PREFIX="warboost_player_upgrade_reminder_v1:";
const DAY=24*60*60*1000;
const cleanText=value=>String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,240);
const planText=value=>String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").trim();
// Prose is never hard-sliced: a cut at N characters produced fragments such as
// "... mentionnent Lucius comme". Display text is normalized only; brevity
// comes from whole-sentence segmentation below.
const proseText=value=>String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim();
const SUMMARY_TARGET=220;
function sentences(text,locale){
  // Raw segments keep their own trailing whitespace, so joining them restores
  // the exact text (no spaces are added between CJK sentences).
  const value=proseText(text);if(!value)return [];
  try{
    if(typeof Intl!=="undefined"&&typeof Intl.Segmenter==="function"){
      const parts=[...new Intl.Segmenter(adviceLanguage(locale)||"en",{granularity:"sentence"}).segment(value)]
        .map(part=>part.segment).filter(part=>part.trim());
      if(parts.length)return parts;
    }
  }catch{}
  return value.match(/[^.!?。！？؟]+(?:[.!?。！？؟]+\s*|$)/gu)?.filter(part=>part.trim())||[value];
}
// Short justification = leading complete sentences; the rest stays available
// as optional details. Every returned part is made of whole sentences.
export function upgradePlanJustification(text,locale="en"){
  const parts=sentences(text,locale);
  let count=0,length=0;
  for(const part of parts){
    const size=part.trim().length;
    if(count&&length+size>SUMMARY_TARGET)break;
    count++;length+=size+1;
  }
  return {summary:parts.slice(0,count).join("").trim(),details:parts.slice(count).join("").trim()};
}
const validDate=value=>Number.isFinite(Date.parse(value||""))?new Date(value).toISOString():null;
const finiteNumber=value=>value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value))?Number(value):null;
const heroKey=value=>String(canonicalHeroName(value)||value||"").trim().toLowerCase();
const HERO_KINDS=new Set(["exclusive","stars","gear","level","awakening"]);
const visiblePlanText=plan=>({text_locale:plan?.text_locale,text_schema:plan?.text_schema,
  text_manifest:plan?.text_manifest,priorities:(plan?.improvements||[]).map(item=>({
  title:item.title,action:item.action,why:item.why,impact:item.impact,
  current_label:item.current_label,next_target:item.next_target
}))});
function stable(value){
  if(Array.isArray(value))return value.map(stable);
  if(!value||typeof value!=="object")return value;
  return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])]));
}

function shortFingerprint(value){
  const text=String(value||"");
  let a=2166136261,b=0x9e3779b9;
  for(const char of text){
    const code=char.codePointAt(0);
    a=Math.imul(a^code,16777619);
    b=Math.imul(b+code,2246822519);
  }
  return `${(a>>>0).toString(16).padStart(8,"0")}${(b>>>0).toString(16).padStart(8,"0")}`;
}

function squadRows(state={},squadId=1){
  const rows=Array.isArray(state?.squads)?state.squads:[];
  const matches=rows.filter(row=>Number(row?.id)===Number(squadId));
  const squad=matches.length===1?matches[0]:matches.length===0?rows[Number(squadId)-1]:null;
  return {rows,squad,matches};
}

export function confirmedUpgradePlanComposition(state={},squadId=1){
  const {squad}=squadRows(state,squadId);
  const confirmed=Array.isArray(squad?.confirmed_composition)?squad.confirmed_composition:[];
  const heroes=confirmed.map(hero=>heroKey(hero?.name||hero?.hero_name||hero));
  if(!squad||!validDate(squad.composition_confirmed_at)||heroes.length!==5||
    heroes.some(name=>!name)||new Set(heroes).size!==5)return null;
  return {squad,heroes,key:heroes.join("|")};
}

export function playerUpgradePlanContextSignature(state={},squadId=1){
  const owner=String(state?.player_id||""),composition=confirmedUpgradePlanComposition(state,squadId);
  if(!owner||!composition)return "";
  const wanted=new Set(composition.heroes);
  const ownRows=list=>(Array.isArray(list)?list:[]).filter(row=>{
    const rowOwner=String(row?.player_id||row?.owner_id||"");
    return (!rowOwner||rowOwner===owner)&&wanted.has(heroKey(row?.hero_name||row?.name));
  });
  const context={
    owner,squad_id:Number(squadId),
    squad:{
      composition_confirmed_at:composition.squad.composition_confirmed_at,
      last_confirmed_scan_at:composition.squad.last_confirmed_scan_at,
      composition_changed_at:composition.squad.composition_changed_at,
      heroes:(Array.isArray(composition.squad.heroes)?composition.squad.heroes:[]).slice(0,5)
        .map(row=>({name:heroKey(row?.name||row?.hero_name),level:row?.level,stars:row?.stars,
          power:row?.power,exclusive:row?.exclusive,gear:row?.gear,awakening:row?.awakening,
          updated_at:row?.updated_at,field_updated_at:row?.field_updated_at,field_source:row?.field_source}))
    },
    hero_profiles:ownRows(state.hero_profiles),
    hero_progression:ownRows(state.hero_progression),
    exclusive_weapons:ownRows(state.exclusive_weapons),
    technology:state.technology||null,drone:state.drone||null,resources:state.resources||null,
    shop:state.shop||null,player:{hq_level:state.player?.hq_level,hq_level_source:state.player?.hq_level_source,
      hq_level_confirmed_at:state.player?.hq_level_confirmed_at},
    player_context:state.player_context||null,vs:state.vs||null,season:state.season||null
  };
  return shortFingerprint(JSON.stringify(stable(context)));
}

export function playerUpgradePlanStorageKey(ownerId,squadId=1){
  const owner=String(ownerId||"").trim(),id=Number(squadId);
  return owner&&Number.isInteger(id)&&id>=1&&id<=4
    ?`${PLAN_PREFIX}${encodeURIComponent(owner)}:${id}`:null;
}

export function playerUpgradeReminderStorageKey(ownerId,squadId=1){
  const owner=String(ownerId||"").trim(),id=Number(squadId);
  return owner&&Number.isInteger(id)&&id>=1&&id<=4
    ?`${REMINDER_PREFIX}${encodeURIComponent(owner)}:${id}`:null;
}

function currentIdentityConflict(state,squadId){
  const {rows,squad,matches}=squadRows(state,squadId);
  if(matches.length>1)return true;
  if(!squad)return false;
  const conflict=squad.composition_conflict&&typeof squad.composition_conflict==="object"?squad.composition_conflict:{};
  if(conflict.status==="needs_verification"||
    (Array.isArray(conflict.scan_pending)&&conflict.scan_pending.some(item=>item?.field==="name")))return true;
  const confirmedAt=Date.parse(squad.composition_confirmed_at||"");
  const changedAt=Date.parse(squad.composition_changed_at||"");
  if(Number.isFinite(confirmedAt)&&Number.isFinite(changedAt)&&changedAt>confirmedAt)return true;
  const confirmed=(Array.isArray(squad.confirmed_composition)?squad.confirmed_composition:[])
    .map(hero=>heroKey(hero?.name||hero?.hero_name||hero));
  const duplicateNames=confirmed.filter(Boolean);
  if(new Set(duplicateNames).size!==duplicateNames.length)return true;
  const observed=(Array.isArray(squad.heroes)?squad.heroes:[]).slice(0,5)
    .map(row=>heroKey(row?.name||row?.hero_name));
  if(confirmed.length===5&&observed.some((name,index)=>name&&confirmed[index]&&name!==confirmed[index]))return true;
  const composition=confirmedUpgradePlanComposition(state,squadId);
  if(composition){
    if(observed.filter(Boolean).length===5&&observed.some((name,index)=>name!==composition.heroes[index]))return true;
  }
  // identity_history, scan_evidence and a legacy needs_rescan flag alone are not active conflicts.
  void rows;
  return false;
}
export function hasCurrentUpgradePlanConflict(state={},squadId=1){
  return currentIdentityConflict(state,squadId);
}

function normalizedPurchaseGuide(value){
  if(!value||typeof value!=="object")return {known:false,options:[]};
  const options=(Array.isArray(value.options)?value.options:[])
    // Both fresh acquisition guides and saved v2 options are references, never
    // live offers. Do not carry catalog prices, quantities or "best buy" flags.
    .filter(option=>option&&(option.type==="internal"||(!option.type&&option.store&&option.item)))
    .slice(0,6)
    .map(option=>({
      item:cleanText(option.item),store:cleanText(option.store),
      reference_date:validDate(option.referenceDate||option.reference_date),
      reference_source:cleanText(option.referenceSource||option.reference_source),
      live:false
    }))
    .filter(option=>option.item&&option.store);
  return {
    known:value.known===true&&options.length>0,
    resource_family:cleanText(value.resourceFamily||value.resource_family),
    focus:cleanText(value.focus),
    resource_key:cleanText(value.resourceKey||value.resource_key),
    note_key:cleanText(value.noteKey||value.note_key),
    options
  };
}

function matchedSourcePriority(displayRow,analysis={}){
  const source=Array.isArray(analysis?.priorities)?analysis.priorities:[];
  if(!displayRow||!source.length)return null;
  const domain=String(displayRow.domain||"");
  if(domain==="technology"||domain.startsWith("technology:"))
    return source.find(row=>row?.kind==="technology"&&
      (domain==="technology"||String(row?.technology_lane||"")===domain.split(":")[1]||
        String(row?.target||"")===domain.split(":")[1]))||source.find(row=>row?.kind==="technology")||null;
  if(domain==="drone")return source.find(row=>row?.kind==="drone")||null;
  const parts=domain.split(":");
  if(parts[0]==="hero"){
    const hero=heroKey(parts[1]),kind=parts[2];
    return source.find(row=>String(row?.kind||"")===kind&&heroKey(row?.hero||row?.target)===hero)||null;
  }
  return source.find(row=>{
    const title=cleanText(row?.title||row?.target).toLowerCase();
    return title&&title===cleanText(displayRow.title).toLowerCase();
  })||null;
}

export function makePlayerUpgradePlan({
  analysis={},state={},ownerId="",locale="en",signature=null,now=new Date().toISOString(),
  acquisitionForPriority=null
}={}){
  const owner=String(ownerId||"").trim(),id=Number(analysis?.focus_squad||state?.diagnostic_squad_id||1);
  if(!adviceLanguage(locale)||analysis.locale&&adviceLanguage(analysis.locale)!==adviceLanguage(locale)||
    !adviceTextLanguageMatches(analysis.global_diagnostic?.text_manifest
      ?analysis.global_diagnostic:{priorities:analysis.global_diagnostic?.priorities},locale))return null;
  if(!owner||String(state?.player_id||"")!==owner||!Number.isInteger(id)||id<1||id>4)return null;
  const composition=confirmedUpgradePlanComposition(state,id),review=analysis?.squad_review||{};
  if(!composition||analysis?.composition?.complete!==true||review.active_conflict===true||review.stale_composition===true)return null;
  const displayRows=(Array.isArray(analysis?.global_diagnostic?.priorities)?analysis.global_diagnostic.priorities:[])
    .filter(row=>row&&typeof row==="object"&&!["confirm","squad_review"].includes(String(row.domain||"").toLowerCase()))
    .slice(0,3);
  if(displayRows.some(row=>["title","action","why","impact"].some(key=>
    String(row[key]??"").length>6000)))return null;
  const improvements=displayRows.map(row=>{
    const source=matchedSourcePriority(row,analysis);
    const sourceDate=validDate(source?.source_updated_at||source?.data_freshness?.timestamp);
    const freshness=source?.data_freshness||freshnessInfo(sourceDate,source?.kind==="drone"?"drone":"player",locale);
    let acquisition=null;
    if(source&&typeof acquisitionForPriority==="function"){
      try{acquisition=normalizedPurchaseGuide(acquisitionForPriority(source))}catch{acquisition=null}
    }
    return {
      domain:cleanText(row.domain),
      kind:cleanText(source?.kind||row.domain),
      title:planText(row.title),
      action:planText(row.action),
      why:planText(row.why),
      impact:planText(row.impact),
      hero:HERO_KINDS.has(source?.kind)&&composition.heroes.includes(heroKey(source?.hero||source?.target))
        ?cleanText(canonicalHeroName(source.hero||source.target)||source.hero||source.target):"",
      target:cleanText(source?.target||row.title),
      current_label:cleanText(source?.current_label),
      next_target:cleanText(source?.next_target),
      resource_family:cleanText(source?.resource_family),
      source_updated_at:sourceDate,
      data_freshness_status:cleanText(freshness?.status||"unknown"),
      blocks_paid:source?.data_freshness?.blocks_paid===true||freshness?.blocks_paid===true,
      shop:acquisition||{known:false,options:[]}
    };
  }).filter(item=>item.title&&item.action);
  if(!improvements.length)return null;
  const main=analysis?.technology_advice?.main;
  const technologySource=main&&state?.technology?.branches?.[main.key]||{};
  const technologyUpdatedAt=technologySource.field_updated_at?.percent||technologySource.field_updated_at?.state||
    technologySource.updated_at||null;
  const technology={
    squad_type:cleanText(analysis?.composition?.main_type),
    status:cleanText(analysis?.technology_advice?.status),
    branch:main&&["percent","max","locked"].includes(String(main.state||""))?{
      key:cleanText(main.key),name:cleanText(main.name),state:cleanText(main.state),
      percent:finiteNumber(main.percent),
      prerequisite:cleanText(main.prerequisite),
      source_updated_at:validDate(technologyUpdatedAt),
      data_freshness_status:freshnessInfo(technologyUpdatedAt,"player",locale).status
    }:null
  };
  const contextSignature=signature||playerUpgradePlanContextSignature(state,id);
  const proof=analysis.global_diagnostic?.text_manifest?analysis.global_diagnostic:null;
  const plan={
    version:proof?3:2,
    owner_id:owner,
    squad_id:id,
    squad_name:cleanText(composition.squad.name)||`Squad ${id}`,
    created_at:validDate(analysis.generated_at)||validDate(now),
    scan_confirmed_at:validDate(composition.squad.last_confirmed_scan_at||composition.squad.composition_confirmed_at),
    composition_key:shortFingerprint(composition.key),
    context_signature:contextSignature,
    locale:adviceLanguage(locale),
    improvements:improvements.slice(0,3),
    technology
  };
  if(!proof)return plan;
  try{
    const messages=createLocalizedMessages(locale,{allowedNames:composition.heroes});
    messages.includeProof(proof);
    return messages.annotate(plan);
  }catch{return null;}
}

export function writePlayerUpgradePlan(storage,ownerId,squadId,plan){
  const key=playerUpgradePlanStorageKey(ownerId,squadId);
  if(!key||!plan||![2,3].includes(plan.version)||String(plan.owner_id||"")!==String(ownerId)||
    Number(plan.squad_id)!==Number(squadId)||!Array.isArray(plan.improvements)||!plan.improvements.length)return false;
  try{
    const previous=storage.getItem(key);let old=null;
    try{old=previous?JSON.parse(previous):null;}catch{}
    if(old&&String(old.owner_id)===String(ownerId)&&Number(old.squad_id)===Number(squadId)&&
      previous!==JSON.stringify(plan)){
      const archive=`${key}:language-archive:${shortFingerprint(previous)}`;
      if(!storage.getItem(archive))storage.setItem(archive,previous);
    }
    storage.setItem(key,JSON.stringify(plan));return true;
  }catch{return false}
}

export function readPlayerUpgradePlan(storage,ownerId,squadId){
  const key=playerUpgradePlanStorageKey(ownerId,squadId);
  if(!key)return null;
  try{
    const plan=JSON.parse(storage.getItem(key)||"null");
    if(!plan||![2,3].includes(plan.version)||String(plan.owner_id||"")!==String(ownerId)||
      Number(plan.squad_id)!==Number(squadId)||!validDate(plan.created_at)||!validDate(plan.scan_confirmed_at)||
      !Array.isArray(plan.improvements)||!plan.improvements.length||plan.improvements.length>3)return null;
    return plan;
  }catch{return null}
}

export function playerUpgradePlanViewState(plan,{
  ownerId="",squadId=plan?.squad_id,state={},signature=null,locale="en",now=Date.now()
}={}){
  if(!plan||String(plan.owner_id||"")!==String(ownerId||"")||Number(plan.squad_id)!==Number(squadId))
    return {visible:false,blocks_purchases:true};
  if(!adviceLanguage(locale)||!adviceLanguage(plan.locale)||adviceLanguage(plan.locale)!==adviceLanguage(locale)||
    !adviceTextLanguageMatches(visiblePlanText(plan),locale))
    return {visible:true,language_mismatch:true,blocks_purchases:true,historical:true,
      saved_at:validDate(plan.created_at),improvements:[]};
  const composition=confirmedUpgradePlanComposition(state,Number(squadId));
  const changed=Boolean(composition&&plan.composition_key&&shortFingerprint(composition.key)!==plan.composition_key);
  const activeConflict=currentIdentityConflict(state,Number(squadId));
  const compositionFreshnessAt=composition?.squad?.last_confirmed_scan_at||composition?.squad?.composition_confirmed_at;
  const staleComposition=Boolean(composition&&freshnessInfo(compositionFreshnessAt,"player",locale,now).status==="stale");
  const unconfirmed=!composition;
  const currentSignature=signature||playerUpgradePlanContextSignature(state,Number(squadId));
  const signatureMatches=Boolean(currentSignature&&currentSignature===plan.context_signature);
  const staleImprovement=plan.improvements.some(item=>item.blocks_paid===true||
    item.data_freshness_status==="stale"||item.data_freshness_status==="unknown"||
    freshnessInfo(item.source_updated_at,item.kind==="drone"?"drone":"player",locale,now).blocks_paid);
  const currentTechnology=plan.technology?.branch&&state?.technology?.branches?.[plan.technology.branch.key];
  const currentTechnologyAt=currentTechnology?.field_updated_at?.percent||currentTechnology?.field_updated_at?.state||
    currentTechnology?.updated_at||null;
  const staleTechnology=Boolean(plan.technology?.branch&&
    freshnessInfo(currentTechnologyAt,"player",locale,now).blocks_paid);
  const historical=changed||activeConflict||staleComposition||unconfirmed||!signatureMatches||staleTechnology;
  return {
    visible:true,historical,composition_changed:changed,active_conflict:activeConflict,
    stale_composition:staleComposition,identity_unconfirmed:unconfirmed,
    signature_matches:signatureMatches,stale_technology:staleTechnology,
    blocks_purchases:changed||activeConflict||staleComposition||unconfirmed||!signatureMatches||staleImprovement||staleTechnology,
    stale_improvement:staleImprovement,
    saved_at:validDate(plan.created_at),
    scan_confirmed_at:validDate(plan.scan_confirmed_at),
    squad_name:/^(?:Squad|Escouade) [1-4]$/.test(cleanText(plan.squad_name))||
      !cleanText(plan.squad_name)?publicUiCopy(locale,"public.squad",{index:squadId}):cleanText(plan.squad_name),
    improvements:plan.improvements.map(item=>({
      domain:cleanText(item?.domain),kind:cleanText(item?.kind),title:proseText(item?.title),
      action:proseText(item?.action),why:proseText(item?.why),impact:proseText(item?.impact),
      why_summary:upgradePlanJustification(item?.why,locale).summary,
      why_details:upgradePlanJustification(item?.why,locale).details,
      hero:HERO_KINDS.has(item?.kind)&&String(item?.domain||"").startsWith("hero:")&&
        composition?.heroes.includes(heroKey(item?.hero))?cleanText(item.hero):"",
      target:cleanText(item?.target),current_label:cleanText(item?.current_label),
      next_target:cleanText(item?.next_target),resource_family:cleanText(item?.resource_family),
      source_updated_at:validDate(item?.source_updated_at),
      data_freshness_status:cleanText(item?.data_freshness_status),blocks_paid:item?.blocks_paid===true,
      shop:normalizedPurchaseGuide(item?.shop)
    })).filter(item=>item.title&&item.action).slice(0,3),
    technology:plan.technology?.branch?{
      squad_type:cleanText(plan.technology.squad_type),status:cleanText(plan.technology.status),
      branch:{key:cleanText(plan.technology.branch.key),name:cleanText(plan.technology.branch.name),
        state:cleanText(plan.technology.branch.state),
        percent:finiteNumber(plan.technology.branch.percent),
        prerequisite:cleanText(plan.technology.branch.prerequisite),
         source_updated_at:validDate(plan.technology.branch.source_updated_at),
         data_freshness_status:freshnessInfo(plan.technology.branch.source_updated_at,"player",locale,now).status}
    }:{squad_type:cleanText(plan.technology?.squad_type),status:cleanText(plan.technology?.status),branch:null}
  };
}

export function upgradeReminderForSquad(storage,ownerId,squadId,state,now=Date.now()){
  const {squad}=squadRows(state,squadId),lastScan=Date.parse(squad?.last_confirmed_scan_at||"");
  if(!String(ownerId||"")||String(state?.player_id||"")!==String(ownerId)||!Number.isFinite(lastScan))
    return {visible:false,last_scan_at:null,snoozed_until:null,age_days:null};
  const key=playerUpgradeReminderStorageKey(ownerId,squadId);
  let record=null;
  try{record=JSON.parse(storage.getItem(key)||"null")}catch{}
  if(record?.owner_id!==String(ownerId)||Number(record?.squad_id)!==Number(squadId))record=null;
  const snoozed=Date.parse(record?.snoozed_until||"");
  const age=Number(now)-lastScan,due=age>=7*DAY;
  return {
    visible:due&&!(Number.isFinite(snoozed)&&snoozed>Number(now)),
    last_scan_at:new Date(lastScan).toISOString(),
    snoozed_until:Number.isFinite(snoozed)?new Date(snoozed).toISOString():null,
    age_days:Math.max(0,Math.floor(age/DAY))
  };
}

export function snoozeUpgradeReminder(storage,ownerId,squadId,now=Date.now()){
  const key=playerUpgradeReminderStorageKey(ownerId,squadId);
  if(!key)return false;
  const record={version:1,owner_id:String(ownerId),squad_id:Number(squadId),
    snoozed_until:new Date(Number(now)+3*DAY).toISOString()};
  try{storage.setItem(key,JSON.stringify(record));return true}catch{return false}
}

export function recordConfirmedUpgradeScan(storage,ownerId,squadId,scanAt){
  const key=playerUpgradeReminderStorageKey(ownerId,squadId);
  if(!key||!validDate(scanAt))return false;
  try{storage.removeItem(key);return true}catch{return false}
}
