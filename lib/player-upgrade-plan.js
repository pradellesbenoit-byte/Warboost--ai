import {canonicalHeroName} from "./heroes.js";
import {freshnessInfo} from "./data-freshness.js";

const PLAN_PREFIX="warboost_player_upgrade_plan_v1:";
const cleanText=value=>String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,320);
const validDate=value=>Number.isFinite(Date.parse(value||""))?new Date(value).toISOString():null;
const heroKey=value=>String(canonicalHeroName(value)||value||"").trim().toLowerCase();

export function confirmedUpgradePlanComposition(state={},squadId=1){
  const rows=Array.isArray(state?.squads)?state.squads:[];
  const matches=rows.filter(row=>Number(row?.id)===Number(squadId));
  const squad=matches.length===1?matches[0]:matches.length===0?rows[Number(squadId)-1]:null;
  const confirmed=Array.isArray(squad?.confirmed_composition)?squad.confirmed_composition:[];
  const heroes=confirmed.map(heroKey);
  if(!squad||!validDate(squad.composition_confirmed_at)||heroes.length!==5||heroes.some(name=>!name)||new Set(heroes).size!==5)return null;
  return {squad,heroes,key:heroes.join("|")};
}

export function playerUpgradePlanStorageKey(ownerId){
  const owner=String(ownerId||"").trim();
  return owner?`${PLAN_PREFIX}${encodeURIComponent(owner)}`:null;
}

export function makePlayerUpgradePlan({analysis={},state={},ownerId="",locale="en",now=new Date().toISOString()}={}){
  const owner=String(ownerId||"").trim();
  if(!owner||String(state?.player_id||"")!==owner)return null;
  const squadId=Number(analysis?.focus_squad||state?.diagnostic_squad_id||1);
  if(!Number.isInteger(squadId)||squadId<1||squadId>4)return null;
  const composition=confirmedUpgradePlanComposition(state,squadId);
  const review=analysis?.squad_review||{};
  if(!composition||analysis?.composition?.complete!==true||review.active_conflict===true||review.stale_composition===true)return null;
  const visibleRows=Array.isArray(analysis?.global_diagnostic?.priorities)
    ?analysis.global_diagnostic.priorities:Array.isArray(analysis?.priorities)?analysis.priorities:[];
  const items=visibleRows
    .filter(row=>row&&typeof row==="object"&&!["scan","confirm","squad_review"].includes(String(row.kind||row.domain||"").toLowerCase()))
    .map(row=>{
      const shop=row.store_confirmed===true?cleanText(row.store_name||row.shop_name):"";
      return {
        kind:cleanText(row.kind||row.domain),
        title:cleanText(row.title||row.target),
        action:cleanText(row.action||row.next_action||row.title),
        reason:cleanText(row.why||row.reason||row.impact),
        hero:cleanText(row.hero),
        target:cleanText(row.target),
        next_target:cleanText(row.next_target),
        resource_family:cleanText(row.resource_family),
        source_updated_at:validDate(row.source_updated_at),
        confirmed_shop:shop
      };
    })
    .filter(row=>row.title&&row.action)
    .slice(0,3);
  if(!items.length)return null;
  const generatedAt=validDate(analysis.generated_at)||validDate(now);
  return {
    version:1,
    owner_id:owner,
    created_at:generatedAt,
    squad_id:squadId,
    squad_name:cleanText(composition.squad.name),
    composition_key:composition.key,
    locale:String(locale||"en").slice(0,20),
    items
  };
}

export function writePlayerUpgradePlan(storage,ownerId,plan){
  const key=playerUpgradePlanStorageKey(ownerId);
  if(!key||!plan||plan.version!==1||String(plan.owner_id||"")!==String(ownerId)||!Array.isArray(plan.items)||!plan.items.length)return false;
  try{storage.setItem(key,JSON.stringify(plan));return true}catch{return false}
}

export function readPlayerUpgradePlan(storage,ownerId){
  const key=playerUpgradePlanStorageKey(ownerId);
  if(!key)return null;
  try{
    const plan=JSON.parse(storage.getItem(key)||"null");
    if(!plan||plan.version!==1||String(plan.owner_id||"")!==String(ownerId)||!validDate(plan.created_at)||
      !Number.isInteger(Number(plan.squad_id))||Number(plan.squad_id)<1||Number(plan.squad_id)>4||
      !Array.isArray(plan.items)||!plan.items.length||plan.items.length>3)return null;
    return plan;
  }catch{return null}
}

export function playerUpgradePlanViewState(plan,{ownerId="",state={},activeAnalysis=false,locale="en",now=Date.now()}={}){
  if(!plan||String(plan.owner_id||"")!==String(ownerId||""))return {visible:false,blocks_purchases:true};
  const composition=confirmedUpgradePlanComposition(state,Number(plan.squad_id));
  const changed=Boolean(composition&&plan.composition_key&&composition.key!==plan.composition_key);
  const squad=composition?.squad||null;
  const conflict=squad?.composition_conflict&&typeof squad.composition_conflict==="object"?squad.composition_conflict:{};
  const pendingIdentity=Array.isArray(conflict.scan_pending)&&conflict.scan_pending.some(item=>item?.field==="name");
  const confirmedAt=Date.parse(squad?.composition_confirmed_at||"");
  const changedAt=Date.parse(squad?.composition_changed_at||"");
  const activeConflict=Boolean(pendingIdentity||conflict.status==="needs_verification"||
    (Number.isFinite(confirmedAt)&&Number.isFinite(changedAt)&&changedAt>confirmedAt));
  const stale=Boolean(squad?.composition_confirmed_at&&freshnessInfo(squad.composition_confirmed_at,"player",locale).status==="stale");
  const unconfirmed=!composition;
  const historical=changed||activeConflict||stale||unconfirmed||!activeAnalysis;
  return {
    visible:true,
    historical,
    composition_changed:changed,
    active_conflict:activeConflict,
    stale_composition:stale,
    identity_unconfirmed:unconfirmed,
    blocks_purchases:changed||activeConflict||stale||unconfirmed||!activeAnalysis,
    saved_at:validDate(plan.created_at),
    squad_name:cleanText(plan.squad_name)||`${String(locale).startsWith("fr")?"Escouade":"Squad"} ${plan.squad_id}`,
    items:plan.items.map(item=>({
      kind:cleanText(item?.kind),title:cleanText(item?.title),action:cleanText(item?.action),
      reason:cleanText(item?.reason),hero:cleanText(item?.hero),target:cleanText(item?.target),
      next_target:cleanText(item?.next_target),resource_family:cleanText(item?.resource_family),
      source_updated_at:validDate(item?.source_updated_at),confirmed_shop:cleanText(item?.confirmed_shop)
    })).filter(item=>item.title&&item.action).slice(0,3)
  };
}
