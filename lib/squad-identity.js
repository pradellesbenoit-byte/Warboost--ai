import {canonicalHeroName,canonicalExclusiveWeaponHeroName,isGenericHeroName} from "./heroes.js";
import {sanitizeGear} from "./gear.js";
import {mergeReviewedGear} from "./equipment-scan.js";
import {confirmedHeroPower,heroPowerIsConfirmed} from "./hero-power.js";
import {compareFieldEvidence} from "./field-freshness.js";

const HERO_FIELDS=["level","stars","power","exclusive","gear","awakening"];
const SOURCE_RANK={confirmed_scan:100,confirmed_manual:100,owner_confirmed_scan:100,lastwar_scan_confirmed:100,exclusive_weapon:70,hero_progression:65,confirmed_squad:60,squad:40,history_scan:25,progression_snapshot:25,history_snapshot:25,migration:10,unknown:0};
const HERO_SLOT_COUNT=5;

function clone(x){return JSON.parse(JSON.stringify(x??null));}
function heroName(v){const n=canonicalHeroName(v);return n&&!isGenericHeroName(n)?n:"";}
function heroKey(v){return heroName(v).toLowerCase();}
function known(v){return !(v===null||v===undefined||v==="");}
function knownHeroField(field,value){return field==="power"?heroPowerIsConfirmed(value):known(value);}
function blankHero(){return {name:"",level:null,stars:null,power:null,exclusive:null,gear:null,awakening:null};}
function blankSquad(id){return {id,name:`Squad ${id}`,power:null,updated_at:null,needs_rescan:false,composition_changed_at:null,composition_confirmed_at:null,composition_source:null,confirmed_composition:Array.from({length:HERO_SLOT_COUNT},()=>""),composition_conflict:null,heroes:Array.from({length:HERO_SLOT_COUNT},blankHero)};}
function timestamp(v){const n=Date.parse(v||"");return Number.isFinite(n)?n:0;}
function detailScore(h={}){return HERO_FIELDS.reduce((sum,k)=>sum+(knownHeroField(k,h?.[k])?1:0),0);}
function mergeKnown(base={},extra={}){const out={...clone(base)};for(const k of HERO_FIELDS){if(!knownHeroField(k,extra?.[k]))continue;if(!knownHeroField(k,out[k])||compareFieldEvidence(extra,base,k,{nextFallbackAt:extra?.updated_at,currentFallbackAt:base?.updated_at,nextFallbackSource:extra?.source||"squad",currentFallbackSource:base?.source||"squad"})>0)out[k]=clone(extra[k]);}return out;}
function sourceRank(v){return SOURCE_RANK[String(v||"unknown")]||0;}
function recordUpdatedAt(record={}){return record.updated_at||null;}
function fieldTime(record={},field){return record?.field_updated_at?.[field]||recordUpdatedAt(record)||null;}
function fieldSource(record={},field){return record?.field_source?.[field]||record?.source||"unknown";}
function completeComposition(names=[]){return Array.isArray(names)&&names.length===HERO_SLOT_COUNT&&names.every(Boolean)&&new Set(names.map(x=>String(x).toLowerCase())).size===HERO_SLOT_COUNT;}
function normalizedComposition(value){return Array.from({length:HERO_SLOT_COUNT},(_,i)=>heroName(Array.isArray(value)?value[i]:""));}
function heroDetailScore(h={}){return HERO_FIELDS.reduce((sum,k)=>sum+(knownHeroField(k,h?.[k])?1:0),0);}

// These are written by the explicit five-name confirmation and whole-squad swap.
// "manual_confirmation" is NOT proof: older normalization inferred that label.
const EXPLICIT_COMPOSITION_SOURCES=new Set(["explicit_confirmation","explicit_swap"]);
export function hasExplicitSquadConfirmation(input={},expectedId=input?.id){
  return EXPLICIT_COMPOSITION_SOURCES.has(input?.composition_source)&&
    timestamp(input?.composition_confirmed_at)>0&&
    (expectedId==null||input?.id==null||Number(input.id)===Number(expectedId))&&
    completeComposition(normalizedComposition(input?.confirmed_composition));
}

function identitySnapshot(input={},id=input?.id){
  return {squad_id:input?.id??id,reason:"missing_explicit_confirmation",
    composition_source:input?.composition_source||null,
    composition_confirmed_at:input?.composition_confirmed_at||null,
    updated_at:input?.updated_at||null,
    names:clone(input?.confirmed_composition||[]),heroes:clone(input?.heroes||[])};
}
const conflictClock=value=>typeof value==="string"&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
function reviewKey(value){
  if(Array.isArray(value))return `[${value.map(reviewKey).join(",")}]`;
  if(value&&typeof value==="object")return `{${Object.keys(value).sort().map(key=>
    `${JSON.stringify(key)}:${reviewKey(value[key])}`).join(",")}}`;
  return JSON.stringify(value)??"null";
}
const sameReviewData=(a,b)=>reviewKey(a)===reviewKey(b);
const activeFieldReview=squad=>[squad,...(Array.isArray(squad.heroes)?squad.heroes:[])].some(row=>
  Object.values(row?.field_status||{}).some(value=>["pending","uncertain","unreadable","ambiguous","conflict","needs_confirmation","needs_verification","resolving"].includes(value)));
function mergePendingLists(left=[],right=[]){
  // Multiset union: keep original duplicates without multiplying them on reopen.
  const out=clone(left),counts=new Map(),seen=new Map();
  for(const item of left){const key=reviewKey(item);counts.set(key,(counts.get(key)||0)+1);}
  for(const item of right){const key=reviewKey(item),n=(seen.get(key)||0)+1;seen.set(key,n);if(n>(counts.get(key)||0))out.push(clone(item));}
  return out;
}
function supersededNameConflict(squad,confirmed,records){
  const original=squad.composition_conflict;
  if(!original||squad.id!==confirmed.id)return {conflict:original};
  const names=confirmedCompositionForSquad(confirmed),oldNames=confirmedCompositionForSquad(squad);
  if(!names||!oldNames||!sameReviewData(names,oldNames)||confirmed.composition_source!=="explicit_confirmation"||
    squad.composition_source!=="explicit_confirmation"||
    [squad,confirmed].some(s=>!Array.isArray(s.heroes)||s.heroes.length!==5||
      s.heroes.some((hero,i)=>heroName(hero?.name)!==names[i]))||
    activeFieldReview(squad)||activeFieldReview(confirmed)||squad.power_sync_status==="pending"||confirmed.power_sync_status==="pending"||
    original.heroes!=null&&!(Array.isArray(original.heroes)&&original.heroes.length===0)||
    original.reason&&original.reason!=="squad_freshness_ambiguous"||
    original.status&&original.status!=="needs_verification")return {conflict:original};
  const pending=original.scan_pending;
  if(pending!=null&&!Array.isArray(pending))return {conflict:original};
  const evidence=original.scan_evidence,observed=conflictClock(evidence?.observed_at),reviewed=conflictClock(evidence?.reviewed_at),
    cutoff=Math.min(timestamp(squad.composition_confirmed_at),timestamp(confirmed.composition_confirmed_at));
  const evidenceShape=evidence&&typeof evidence==="object"&&!Array.isArray(evidence)&&
    Object.keys(evidence).every(key=>["observed_at","reviewed_at","heroes"].includes(key))&&
    (evidence.heroes==null||Array.isArray(evidence.heroes)&&evidence.heroes.length<=5);
  const alignedEvidence=evidenceShape&&(evidence.heroes||[]).every((hero,i)=>
    hero&&typeof hero==="object"&&!Array.isArray(hero)&&(hero.slot==null||hero.slot===i+1)&&
    hero.identity?.method!=="conflicting_identity"&&
    [hero.name,hero.identity?.candidate,hero.identity?.portrait?.candidate].every(value=>
      value==null||typeof value==="string"&&(!value.trim()||heroName(value)===names[i])));
  const validTime=observed!==null&&reviewed!==null&&observed<=reviewed&&reviewed<cutoff&&alignedEvidence;
  const laterConfirmation=timestamp(confirmed.composition_confirmed_at)>timestamp(squad.composition_confirmed_at);
  const receipt=records.find(record=>record?.reason==="confirmation_date_review"&&record.squad_id===squad.id&&
    conflictClock(record.cloud_revision)!==null&&conflictClock(record.reviewed_at)!==null&&
    [record.local,record.cloud].some(side=>side?.at===confirmed.composition_confirmed_at&&side.source===confirmed.composition_source)&&
    [record.superseded_name_alerts?.local,record.superseded_name_alerts?.cloud].some(side=>
      side&&sameReviewData(side.scan_pending,pending)&&side.scan_evidence?.observed_at===evidence?.observed_at&&
      side.scan_evidence?.reviewed_at===evidence?.reviewed_at));
  const changed=conflictClock(squad.composition_changed_at),detected=conflictClock(original.detected_at);
  if(squad.composition_changed_at!=null&&changed===null||original.detected_at!=null&&detected===null||
    changed!==null&&changed>timestamp(confirmed.composition_confirmed_at)||
    detected!==null&&detected>timestamp(confirmed.composition_confirmed_at))return {conflict:original};
  const removed=[],remaining=[];
  for(const item of pending||[]){
    const manual=records.some(record=>record?.reason==="scan_identity_review"&&record.squad_id===squad.id&&
      record.confirmed_at===confirmed.composition_confirmed_at&&sameReviewData(record.names,names)&&
      record.observed_at===evidence?.observed_at&&record.reviewed_at===evidence?.reviewed_at&&
      observed!==null&&reviewed!==null&&observed<=reviewed&&reviewed<=timestamp(record.confirmed_at)&&
      item?.field==="name"&&["uncertain","unknown","missing"].includes(item.reason)&&
      Number.isInteger(item.slot)&&item.slot>=1&&item.slot<=5&&
      Object.keys(item).every(key=>["slot","field","reason","value"].includes(key))&&
      Array.isArray(record.alerts)&&record.alerts.some(alert=>sameReviewData(alert,item)));
    const clocks=["at","observed_at","reviewed_at","updated_at","created_at","timestamp"].filter(key=>item?.[key]!=null);
    const oldEntry=clocks.every(key=>conflictClock(item[key])!==null&&conflictClock(item[key])<=reviewed);
    const coherent=item?.field==="name"&&item.reason==="uncertain"&&Number.isInteger(item.slot)&&item.slot>=1&&item.slot<=5&&
      Object.keys(item).every(key=>["slot","field","reason","value","at","observed_at","reviewed_at","updated_at","created_at","timestamp"].includes(key))&&
      (item.value==null||typeof item.value==="string"&&(!item.value.trim()||heroName(item.value)===names[item.slot-1]));
    if(manual||coherent&&validTime&&oldEntry&&(laterConfirmation||receipt))removed.push(item);else remaining.push(item);
  }
  const markerOnly=(!pending||pending.length===0)&&original.reason==="squad_freshness_ambiguous"&&validTime&&laterConfirmation;
  if(!removed.length&&!markerOnly)return {conflict:original};
  const conflict=clone(original);
  if(remaining.length)conflict.scan_pending=remaining;else delete conflict.scan_pending;
  if(!remaining.length){
    delete conflict.reason;delete conflict.status;
  }
  return {conflict,archive:{reason:"superseded_scan_name_alerts",squad_id:squad.id,names,
    composition_confirmed_at:confirmed.composition_confirmed_at,source:confirmed.composition_source,
    original_confirmation_at:squad.composition_confirmed_at,scan_pending:clone(removed),
    scan_evidence:clone(evidence||null),marker_reason:original.reason||null}};
}
export function mergeSquadIdentityReview(base={},incoming={},{allowSupersession=true,baseEvidence=base,incomingEvidence=incoming}={}){
  const list=value=>Array.isArray(value)?value:value==null?[]:[value];
  const records=[...list(base?.composition_conflict?.identity_history),...list(incoming?.composition_conflict?.identity_history)];
  // Normalize may materialize slots or omit status fields. Proof must come from
  // the original snapshots, never from those repaired representations.
  const leftProof={...baseEvidence,composition_conflict:base.composition_conflict},
    rightProof={...incomingEvidence,composition_conflict:incoming.composition_conflict};
  const a=allowSupersession?supersededNameConflict(leftProof,rightProof,records):{conflict:base.composition_conflict},
    b=allowSupersession?supersededNameConflict(rightProof,leftProof,records):{conflict:incoming.composition_conflict};
  const conflict={...(a.conflict||{}),...(b.conflict||{})};
  for(const key of ["scan_pending","heroes"]){
    const left=a.conflict?.[key],right=b.conflict?.[key];
    if(Array.isArray(left)&&Array.isArray(right))conflict[key]=mergePendingLists(left,right);
    else if(left!=null&&!Array.isArray(left))conflict[key]=clone(left);
  }
  if(a.conflict?.reason&&a.conflict.reason!=="squad_freshness_ambiguous"){
    conflict.reason=a.conflict.reason;if(a.conflict.status)conflict.status=a.conflict.status;
  }
  // A stale incoming evidence envelope must never date a concurrent newer scan backwards.
  const aAt=Math.max(timestamp(a.conflict?.scan_evidence?.observed_at),timestamp(a.conflict?.scan_evidence?.reviewed_at)),
    bAt=Math.max(timestamp(b.conflict?.scan_evidence?.observed_at),timestamp(b.conflict?.scan_evidence?.reviewed_at));
  if(aAt>bAt)conflict.scan_evidence=clone(a.conflict.scan_evidence);
  if(a.archive)records.push(a.archive);if(b.archive)records.push(b.archive);
  const seen=new Set(),history=[];
  for(const record of records){const key=reviewKey(record);if(seen.has(key))continue;seen.add(key);history.push(clone(record))}
  if(history.length)conflict.identity_history=history;
  return {conflict:Object.keys(conflict).length?conflict:null,retired:Boolean(a.archive||b.archive)};
}
export function mergeSquadIdentityHistory(base={},incoming={},options={}){
  return mergeSquadIdentityReview(base,incoming,options).conflict;
}
export function squadForStableSlot(rows=[],id){
  if(!Array.isArray(rows))return null;
  const matches=rows.filter(row=>row?.id!=null&&Number(row.id)===Number(id));
  if(matches.length===1)return matches[0];
  if(matches.length>1){
    return {id,needs_rescan:true,composition_conflict:{identity_history:matches.map(row=>identitySnapshot(row,id))}};
  }
  const positional=rows[id-1];
  return positional?.id==null?positional:null;
}

/** Always return five materialized hero objects; never preserve a sparse array. */
export function fixedHeroSlots(rows=[]){
  const source=Array.isArray(rows)?rows:[];
  return Array.from({length:HERO_SLOT_COUNT},(_,i)=>{
    const raw=source[i]&&typeof source[i]==="object"?source[i]:{};
    return {...blankHero(),...clone(raw),name:heroName(raw.name)};
  });
}

/**
 * Normalize one squad around its last confirmed composition.
 * A scan may stage new slot data, but it cannot change the persisted composition.
 * Unproven identities are archived, never inferred from names or generic timestamps.
 * inferLegacy remains an accepted compatibility option but grants no identity trust.
 */
export function normalizeSquadSlots(input={},id=input?.id||1,{inferLegacy=true}={}){
  const squad={...input,id:Number(id)||1};
  const source=fixedHeroSlots(input?.heroes);
  const explicit=normalizedComposition(input?.confirmed_composition);
  const hasExplicit=hasExplicitSquadConfirmation(input,id);
  const hasExplicitEmpty=input?.composition_source==="explicit_swap_empty"&&
    timestamp(input?.composition_changed_at)>0&&(input?.id==null||Number(input.id)===Number(id))&&
    !source.some(h=>h.name)&&!explicit.some(Boolean);
  const composition=hasExplicit?explicit:Array.from({length:HERO_SLOT_COUNT},()=>"");
  let conflict=input?.composition_conflict&&typeof input.composition_conflict==="object"?clone(input.composition_conflict):null;
  if(!hasExplicit&&(source.some(h=>h.name||HERO_FIELDS.some(field=>known(h[field])))||explicit.some(Boolean))){
    conflict=mergeSquadIdentityHistory(input,{composition_conflict:{identity_history:[identitySnapshot(input,id)]}});
  }
  const heroes=Array.from({length:HERO_SLOT_COUNT},(_,i)=>{
    const confirmedName=composition[i]||"";
    if(!confirmedName)return blankHero();
    const matches=source.filter(h=>heroName(h?.name).toLowerCase()===confirmedName.toLowerCase());
    const matched=[...matches].sort((a,b)=>heroDetailScore(b)-heroDetailScore(a))[0];
    return {...blankHero(),...(matched||{}),name:confirmedName};
  });
  return {
    ...squad,
    id:Number(id)||1,
    name:`Squad ${Number(id)||1}`,
    confirmed_composition:composition,
    composition_confirmed_at:hasExplicit?input.composition_confirmed_at:null,
    composition_source:hasExplicit||hasExplicitEmpty?input.composition_source:null,
    needs_rescan:input?.needs_rescan===true||!hasExplicit&&Boolean(conflict?.identity_history?.length),
    composition_conflict:conflict,
    heroes
  };
}

export function confirmedCompositionForSquad(input={},expectedId=input?.id){
  const normalized=normalizedComposition(input?.confirmed_composition);
  return hasExplicitSquadConfirmation(input,expectedId)?normalized:null;
}
function profileHero(record){const out=blankHero();out.name=heroName(record?.hero_name||record?.name);out.updated_at=record?.updated_at||null;out.field_updated_at={...(record?.field_updated_at||{})};out.field_source={...(record?.field_source||{})};out.source=record?.source||null;for(const f of HERO_FIELDS)if(knownHeroField(f,record?.[f]))out[f]=clone(record[f]);return out;}
function emptyProfile(name){return {hero_name:heroName(name),level:null,stars:null,power:null,exclusive:null,gear:null,awakening:null,updated_at:null,field_updated_at:{},field_source:{}};}
function mergeProfileField(record,field,value,{updatedAt=null,source="unknown",force=false}={}){
  if(!knownHeroField(field,value))return false;
  const curKnown=knownHeroField(field,record?.[field]),nextRecord={updated_at:updatedAt,source,field_updated_at:{[field]:updatedAt},field_source:{[field]:source}};
  const should=force||!curKnown||compareFieldEvidence(nextRecord,record,field,{nextFallbackAt:updatedAt,currentFallbackAt:fieldTime(record,field),nextFallbackSource:source,currentFallbackSource:fieldSource(record,field)})>0;
  if(!should)return false;
  record[field]=clone(value);
  record.field_updated_at={...(record.field_updated_at||{}),[field]:updatedAt||record.field_updated_at?.[field]||record.updated_at||null};
  record.field_source={...(record.field_source||{}),[field]:source};
  const best=timestamp(record.updated_at)>=timestamp(updatedAt)?record.updated_at:updatedAt;
  record.updated_at=best||record.updated_at||null;
  return true;
}
function mergeProfileRecord(map,name,hero={},meta={}){
  const key=heroKey(name);if(!key)return false;
  const current=map.get(key)||emptyProfile(name);let changed=!map.has(key);
  current.hero_name=heroName(name);
  for(const field of HERO_FIELDS){const fieldMeta={...meta,updatedAt:hero?.field_updated_at?.[field]||meta.updatedAt||null,source:hero?.field_source?.[field]||hero?.source||meta.source||"unknown"};if(mergeProfileField(current,field,hero?.[field],fieldMeta))changed=true;}
  map.set(key,current);return changed;
}
function ingestExistingProfiles(map,state){
  for(const raw of Array.isArray(state?.hero_profiles)?state.hero_profiles:[]){
    const name=heroName(raw?.hero_name||raw?.name);if(!name)continue;
    const key=heroKey(name),record=emptyProfile(name);record.updated_at=raw?.updated_at||null;record.field_updated_at={...(raw?.field_updated_at||{})};record.field_source={...(raw?.field_source||{}) };
    for(const f of HERO_FIELDS)if(knownHeroField(f,raw?.[f]))record[f]=clone(raw[f]);map.set(key,record);
  }
}
function buildProfileMap(state,{includeSquads=true}={}){
  const map=new Map();ingestExistingProfiles(map,state);
  if(includeSquads){
    for(const sq of state?.squads||[]){const at=sq?.updated_at||state?.updated_at||null;for(const h of sq?.heroes||[]){const name=heroName(h?.name);if(name)mergeProfileRecord(map,name,h,{updatedAt:at,source:"squad"});}}
  }
  for(const h of Array.isArray(state?.hero_progression)?state.hero_progression:[]){const name=heroName(h?.hero_name||h?.name);if(!name)continue;const at=h?.updated_at||state?.updated_at||null;mergeProfileRecord(map,name,{stars:h?.stars,exclusive:h?.exclusive,awakening:h?.awakening},{updatedAt:at,source:"hero_progression"});}
  for(const w of Array.isArray(state?.exclusive_weapons)?state.exclusive_weapons:[]){const name=canonicalExclusiveWeaponHeroName(w?.hero_name,w?.weapon_name);if(!name)continue;const at=w?.field_updated_at?.power||w?.power_updated_at||w?.updated_at||null;mergeProfileRecord(map,name,{power:w?.power,exclusive:w?.level},{updatedAt:at,source:"exclusive_weapon"});}
  return map;
}
function profileArray(map){return [...map.values()].map(r=>({...r,hero_name:heroName(r.hero_name)})).filter(r=>r.hero_name).sort((a,b)=>a.hero_name.localeCompare(b.hero_name)).slice(0,40);}
function sameJson(a,b){return JSON.stringify(a??null)===JSON.stringify(b??null);}
function syncProfiles(out,{includeSquads=true}={}){const before=clone(out.hero_profiles||[]),map=buildProfileMap(out,{includeSquads});out.hero_profiles=profileArray(map);return {map,changed:!sameJson(before,out.hero_profiles)};}
function powerCandidateIsNewer(next,current){const nextAt=timestamp(next?.updated_at),currentAt=timestamp(current?.updated_at);if(nextAt!==currentAt)return nextAt>currentAt;return sourceRank(next?.source)>sourceRank(current?.source);}
function confirmedSnapshotPower(value,key="power"){
  if(String(key).endsWith("_m")){const millions=Number(String(value??"").replace(",","."));return Number.isFinite(millions)&&millions>0?millions*1_000_000:null;}
  return confirmedHeroPower(value);
}
function collectNestedHeroPowerCandidates(candidates,root,inheritedAt=null,source="history_scan",depth=0){
  if(!root||typeof root!=="object"||depth>6)return;
  const add=(name,value,updatedAt,powerKey="power")=>{
    const key=heroKey(name),power=confirmedSnapshotPower(value,powerKey);if(!key||power===null)return;
    const candidate={name:heroName(name),power,updated_at:updatedAt||null,source};
    const current=candidates.get(key);
    if(!current||powerCandidateIsNewer(candidate,current))candidates.set(key,candidate);
  };
  const at=root?.field_updated_at?.power||root?.power_updated_at||root?.updated_at||root?.captured_at||root?.scanned_at||root?.at||inheritedAt||null;
  const name=root?.hero_name||root?.hero?.name||(depth>0?root?.name:null);
  const powerKey=root?.power!==undefined?"power":root?.power_m!==undefined?"power_m":root?.hero_power!==undefined?"hero_power":"hero_power_m";
  const power=root?.[powerKey];
  if(name!==undefined&&power!==undefined)add(name,power,at,powerKey);
  for(const [key,value] of Object.entries(root)){
    if(!["hero_powers","hero_profiles","hero_progression","heroes","squads","state","data","result","scan","payload","profile","history"].includes(key))continue;
    if(Array.isArray(value))for(const item of value)collectNestedHeroPowerCandidates(candidates,item,at,source,depth+1);
    else if(value&&typeof value==="object")collectNestedHeroPowerCandidates(candidates,value,at,source,depth+1);
  }
}
/**
 * Restore a confirmed identity power into empty squad slots without touching any
 * other hero attribute. Positive slot values always win during passive backfill;
 * explicit confirmed scans update the slot before calling this helper.
 */
export function backfillConfirmedHeroPowers(input,{now=null}={}){
  const out=ensureShape(input),candidates=new Map(),add=(name,value,updatedAt,source,valueKey="power")=>{
    const key=heroKey(name),power=confirmedSnapshotPower(value,valueKey);if(!key||power===null)return;
    const candidate={name:heroName(name),power,updated_at:updatedAt||null,source:source||"unknown"},current=candidates.get(key);
    if(!current||powerCandidateIsNewer(candidate,current))candidates.set(key,candidate);
  };
  const sourceTime=(raw,fallback=null)=>raw?.field_updated_at?.power||raw?.power_updated_at||raw?.updated_at||raw?.captured_at||raw?.scanned_at||raw?.at||fallback||null;
  for(const squad of out.squads)for(const raw of squad.heroes||[])add(raw?.name,raw?.power,sourceTime(raw,squad?.updated_at||out.updated_at),"squad");
  for(const raw of Array.isArray(out.hero_profiles)?out.hero_profiles:[]){
    add(raw?.hero_name||raw?.name,raw?.power,sourceTime(raw,out.updated_at),raw?.field_source?.power||"confirmed_scan");
    for(const history of [raw?.power_history,raw?.powerHistory,raw?.history])for(const item of Array.isArray(history)?history:[]){
      const powerKey=item?.power!==undefined?"power":item?.power_m!==undefined?"power_m":"hero_power";
      add(raw?.hero_name||raw?.name,item?.[powerKey],sourceTime(item,sourceTime(raw,out.updated_at)),"history_scan",powerKey);
    }
  }
  for(const raw of Array.isArray(out.exclusive_weapons)?out.exclusive_weapons:[])add(canonicalExclusiveWeaponHeroName(raw?.hero_name,raw?.weapon_name),raw?.power,sourceTime(raw,null),"exclusive_weapon");
  for(const raw of Array.isArray(out.hero_progression)?out.hero_progression:[]){
    const powerKey=raw?.power!==undefined?"power":raw?.power_m!==undefined?"power_m":"hero_power";
    add(raw?.hero_name||raw?.name,raw?.[powerKey],sourceTime(raw,out.updated_at),"hero_progression",powerKey);
  }
  for(const raw of Array.isArray(out.progression_snapshots)?out.progression_snapshots:[]){
    for(const item of Array.isArray(raw?.hero_powers)?raw.hero_powers:[]){
      const powerKey=item?.power!==undefined?"power":item?.power_m!==undefined?"power_m":"hero_power";
      add(item?.hero_name||item?.name,item?.[powerKey],sourceTime(item,raw?.at||raw?.updated_at||out.updated_at),"progression_snapshot",powerKey);
    }
    collectNestedHeroPowerCandidates(candidates,raw,raw?.at||raw?.updated_at||out.updated_at,"progression_snapshot");
  }
  for(const key of ["scan_history","scanHistory","hero_scan_history","scan_snapshots","historical_states","hero_history"]){
    for(const item of Array.isArray(out?.[key])?out[key]:[])collectNestedHeroPowerCandidates(candidates,item,item?.captured_at||item?.updated_at||out.updated_at,"history_scan");
  }
  if(!candidates.size)return {state:out,changed:false,updated_heroes:[]};
  const profileMap=buildProfileMap(out,{includeSquads:true}),updated=[];let profileChanged=false;
  for(const candidate of candidates.values())profileChanged=mergeProfileRecord(profileMap,candidate.name,{power:candidate.power},{updatedAt:candidate.updated_at,source:candidate.source})||profileChanged;
  for(const squad of out.squads)for(const hero of squad.heroes){
    const candidate=candidates.get(heroKey(hero?.name));
    if(!candidate||heroPowerIsConfirmed(hero?.power))continue;
    hero.power=candidate.power;updated.push(candidate.name);
  }
  out.hero_profiles=profileArray(profileMap);
  const changed=updated.length>0||profileChanged;
  if(changed&&now)out.updated_at=now;
  return {state:out,changed,updated_heroes:[...new Set([...updated,...(profileChanged?[...candidates.values()].map(x=>x.name):[])])]};
}
function globalHeroOverlay(state,name,base={}){
  const map=buildProfileMap(state),record=map.get(heroKey(name));
  return record?{...profileHero(record),...mergeKnown(profileHero(record),base),name:heroName(name)}:{...clone(base),name:heroName(name)};
}
function occurrences(state){
  const map=new Map();
  (state?.squads||[]).forEach((sq,si)=>(sq?.heroes||[]).forEach((h,hi)=>{const key=heroKey(h?.name);if(!key)return;if(!map.has(key))map.set(key,[]);map.get(key).push({si,hi,sq,h:clone(h),updated_at:sq?.updated_at||null});}));
  return map;
}
function preferredOccurrence(rows=[],preferredSquadId=null){if(preferredSquadId){const hit=rows.find(x=>x.si===Number(preferredSquadId)-1);if(hit)return hit;}return [...rows].sort((a,b)=>timestamp(b.updated_at)-timestamp(a.updated_at)||detailScore(b.h)-detailScore(a.h))[0]||null;}
function donorOccurrence(rows=[],keeper=null){const others=rows.filter(x=>x!==keeper);return [...others].sort((a,b)=>detailScore(b.h)-detailScore(a.h)||timestamp(a.updated_at)-timestamp(b.updated_at))[0]||keeper||null;}
function ensureShape(input={}){
  const out=clone(input)||{};
  out.hero_profiles=Array.isArray(out.hero_profiles)?out.hero_profiles:[];
  out.squads=Array.from({length:4},(_,i)=>{
    const sq=squadForStableSlot(input?.squads,i+1)||blankSquad(i+1);
    return normalizeSquadSlots({...sq,needs_rescan:sq?.needs_rescan===true,composition_changed_at:sq?.composition_changed_at||null},i+1,{inferLegacy:true});
  });
  return out;
}
function clearOccurrence(out,row,now){const sq=out.squads?.[row.si];if(!sq)return;sq.heroes[row.hi]=blankHero();sq.needs_rescan=true;sq.composition_changed_at=now;}
function enforceUnique(out,{now=new Date().toISOString()}={}){
  const map=occurrences(out);let conflicts=0;
  for(const rows of map.values()){
    if(rows.length<2)continue;
    const positions=rows.map(row=>({squad:row.si+1,slot:row.hi+1}));
    for(const row of rows){
      const sq=out.squads?.[row.si];if(!sq)continue;
      const prior=sq.composition_conflict&&typeof sq.composition_conflict==="object"?sq.composition_conflict:{};
      const heroes=(Array.isArray(prior.heroes)?prior.heroes:[]).filter(x=>x?.hero!==row.h?.name);
      heroes.push({hero:row.h?.name,positions});
      sq.composition_conflict={...prior,status:"needs_verification",detected_at:prior.detected_at||now,heroes};
      sq.needs_rescan=true;
      conflicts++;
    }
  }
  return conflicts;
}

/**
 * V2.4.7 hero profile registry.
 * The registry is independent from squad/slot position, so a hero can move between squads
 * without losing its own progression. Unknown scan fields never erase known hero data.
 */
export function synchronizeHeroProfiles(input,{now=new Date().toISOString()}={}){
  const out=ensureShape(input),synced=syncProfiles(out,{includeSquads:true});
  if(synced.changed){out.migration={...(out.migration||{}),hero_profile_registry_at:out.migration?.hero_profile_registry_at||now,squad_identity_model:"hero-keyed-v2.4.7"};}
  return {state:out,changed:synced.changed,profiles:out.hero_profiles.length};
}

/**
 * Apply confirmed exclusive-weapon power to the hero identity without treating
 * the weapon's power as a squad-total observation.
 */
export function mergeConfirmedExclusiveWeaponPowers(input,{weapons=[],updatedAt=null}={}){
  const out=ensureShape(input),now=updatedAt||new Date().toISOString(),powers=new Map();
  for(const raw of Array.isArray(weapons)?weapons:[]){
    const name=canonicalExclusiveWeaponHeroName(raw?.hero_name,raw?.weapon_name),power=confirmedHeroPower(raw?.power);
    if(!name||power===null)continue;
    const key=heroKey(name),candidate={name,power,updated_at:raw?.updated_at||now},previous=powers.get(key);
    if(!previous||timestamp(candidate.updated_at)>=timestamp(previous.updated_at))powers.set(key,candidate);
  }
  if(!powers.size)return {state:out,changed:false,updated_heroes:[]};
  const updated=[];
  for(const squad of out.squads){
    for(const hero of squad.heroes){
      const match=powers.get(heroKey(hero?.name));
      if(!match)continue;
      const slotAt=timestamp(hero?.field_updated_at?.power||hero?.power_updated_at||squad?.updated_at);
      if(confirmedHeroPower(hero.power)!==match.power&&(!slotAt||timestamp(match.updated_at)>=slotAt)){hero.power=match.power;updated.push(match.name);}
    }
  }
  const profiles=buildProfileMap(out,{includeSquads:true});
  for(const match of powers.values())mergeProfileRecord(profiles,match.name,{power:match.power},{updatedAt:match.updated_at,source:"exclusive_weapon"});
  out.hero_profiles=profileArray(profiles);
  const changed=updated.length>0||powers.size>0;
  if(changed)out.updated_at=now;
  const backfilled=backfillConfirmedHeroPowers(out,{now});
  return {state:backfilled.state,changed:changed||backfilled.changed,updated_heroes:[...new Set([...updated,...backfilled.updated_heroes,...[...powers.values()].map(x=>x.name)])]};
}

/** Confirm a scanned/manual squad composition without ever carrying attributes by slot. */
export function reconcileConfirmedSquad(input,{squadId,names,incomingHeroes=[],updatedAt=null}={}){
  const out=ensureShape(input),id=Number(squadId),now=updatedAt||new Date().toISOString();
  if(!Number.isInteger(id)||id<1||id>4)throw new Error("invalid_squad_id");
  const confirmed=Array.from({length:HERO_SLOT_COUNT},(_,i)=>heroName(names?.[i]));
  if(confirmed.some(x=>!x))throw new Error("missing_hero_identity");
  if(new Set(confirmed.map(x=>x.toLowerCase())).size!==HERO_SLOT_COUNT)throw new Error("duplicate_hero_identity");

  // Snapshot every currently known hero BEFORE any move clears an old squad.
  const profileMap=buildProfileMap(out,{includeSquads:true});
  const before=occurrences(out),target=out.squads[id-1],movedFrom=new Set();
  const rebuilt=confirmed.map((name,i)=>{
    const key=heroKey(name),rows=before.get(key)||[];
    let base=profileMap.has(key)?profileHero(profileMap.get(key)):blankHero();
    const own=preferredOccurrence(rows,id);if(own?.h)base=mergeKnown(base,own.h);
    const external=[...rows].filter(x=>x.si!==id-1).sort((a,b)=>detailScore(b.h)-detailScore(a.h)||timestamp(b.updated_at)-timestamp(a.updated_at))[0];
    if(external){base=mergeKnown(base,external.h);movedFrom.add(external.si);}
    const rawScanned=incomingHeroes?.[i]&&typeof incomingHeroes[i]==="object"?incomingHeroes[i]:{};
    const scanned={...rawScanned,updated_at:rawScanned.updated_at||now,source:rawScanned.source||"confirmed_scan"};
    if(known(rawScanned?.gear)){const safeGear=mergeReviewedGear(base.gear,rawScanned.gear);if(safeGear)scanned.gear=safeGear;else delete scanned.gear;}
    base=mergeKnown(base,scanned);base.name=name;
    // Persist only fields actually read and validated by the scan as fresh; name confirmation alone never erases data.
    const scannedKnown={};for(const f of HERO_FIELDS)if(known(scanned?.[f]))scannedKnown[f]=clone(scanned[f]);
    if(Object.keys(scannedKnown).length)mergeProfileRecord(profileMap,name,scannedKnown,{updatedAt:now,source:"confirmed_scan"});
    return base;
  });

  target.heroes=Array.from({length:HERO_SLOT_COUNT},(_,i)=>rebuilt[i]||blankHero());
  target.confirmed_composition=Array.from({length:HERO_SLOT_COUNT},(_,i)=>confirmed[i]||"");
  target.composition_confirmed_at=now;
  target.composition_source="explicit_confirmation";
  target.composition_conflict=target.composition_conflict?.identity_history?.length
    ?{identity_history:target.composition_conflict.identity_history}:null;
  target.updated_at=now;target.needs_rescan=false;target.composition_changed_at=now;
  const duplicates_removed=enforceUnique(out,{now});
  // Capture the final clean state too; the registry survives future squad clears/replacements.
  out.hero_profiles=profileArray(profileMap);
  const finalProfiles=buildProfileMap(out,{includeSquads:true});out.hero_profiles=profileArray(finalProfiles);
  out.updated_at=now;
  out.migration={...(out.migration||{}),hero_profile_registry_at:out.migration?.hero_profile_registry_at||now,squad_identity_model:"hero-keyed-v2.4.7"};
  return {state:out,moved_from_squads:[...movedFrom].map(x=>x+1),duplicates_removed,profiles:out.hero_profiles.length};
}

/**
 * V2.5.2 primary-squad policy.
 * Squad 1 is the player-selected main squad whenever it contains saved data.
 * A stronger secondary squad never silently becomes the main squad after a permutation.
 * If Squad 1 has no data yet, WarBoost falls back to the strongest reliable configured squad.
 */
export function squadHasData(squad={}){
  const powerKnown=squad?.power!==null&&squad?.power!==undefined&&squad?.power!==""&&Number.isFinite(Number(squad.power));
  const heroKnown=(Array.isArray(squad?.heroes)?squad.heroes:[]).some(h=>Boolean(heroName(h?.name))||HERO_FIELDS.some(f=>known(h?.[f])));
  return Boolean(powerKnown||squad?.updated_at||heroKnown);
}
export function selectPrimarySquad(input={}){
  const squads=Array.from({length:4},(_,i)=>input?.squads?.[i]||blankSquad(i+1));
  const rows=squads.map((s,i)=>({s,i})).filter(x=>squadHasData(x.s));
  if(!rows.length)return null;
  const squadOne=rows.find(x=>x.i===0);
  if(squadOne)return {...squadOne,selection:"squad1_player_order"};
  const trusted=rows.filter(x=>x.s?.needs_rescan!==true),pool=trusted.length?trusted:rows;
  const powered=pool.filter(x=>x.s?.power!==null&&x.s?.power!==undefined&&x.s?.power!==""&&Number.isFinite(Number(x.s.power))).sort((a,b)=>Number(b.s.power)-Number(a.s.power));
  const picked=powered[0]||pool[0];
  return picked?{...picked,selection:"fallback_no_squad1"}:null;
}

/**
 * V2.5.1 whole-squad permutation.
 * Reorders two complete squad payloads at once: power, five hero objects, EX/gear/awakening
 * fields carried by those hero objects, freshness flags and every other squad-level field.
 * Hero profiles and global hero-keyed memories stay untouched because they belong to identities,
 * not to squad positions. The destination squad numbers remain stable (1..4).
 */
export function swapSquads(input,{fromSquadId,toSquadId,updatedAt=null}={}){
  const out=ensureShape(input),from=Number(fromSquadId),to=Number(toSquadId),now=updatedAt||new Date().toISOString();
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||from>4||to<1||to>4)throw new Error("invalid_squad_id");
  if(from===to)throw new Error("same_squad_id");
  const a=clone(out.squads[from-1]),b=clone(out.squads[to-1]);
  // A swap explicitly confirms the composition of each destination slot now.
  // Keeping the source slot's old confirmation timestamp lets an older cloud
  // Squad 1 beat the swapped-in Squad 1 when the account is restored.
  const relocate=(payload,id)=>{
    const confirmed=confirmedCompositionForSquad(payload);
    return {...payload,id,name:`Squad ${id}`,updated_at:now,composition_changed_at:now,
      composition_confirmed_at:confirmed?now:payload.composition_confirmed_at,
      composition_source:confirmed?"explicit_swap":(!squadHasData(payload)?"explicit_swap_empty":payload.composition_source)};
  };
  out.squads[from-1]=relocate(b,from);
  out.squads[to-1]=relocate(a,to);
  out.updated_at=now;
  out.migration={...(out.migration||{}),squad_swap_model:"whole-squad-v2.5.1",last_squad_swap_at:now};
  return {state:out,from_squad:from,to_squad:to,updated_at:now};
}

/** One-time/idempotent repair for positional-merge corruption, then seed/update the hero registry. */
export function repairLegacySquadIdentity(input,{now=new Date().toISOString()}={}){
  const out=ensureShape(input),shapeChanged=!sameJson(out,input);let changed=shapeChanged;
  // Never clear a duplicate here: that can destroy the last confirmed slot.
  // Keep every occurrence and persist a review marker until the player confirms
  // the winning composition explicitly.
  const conflicts=enforceUnique(out,{now});if(conflicts)changed=true;
  const profiles=syncProfiles(out,{includeSquads:true});if(profiles.changed)changed=true;
  if(changed){out.updated_at=out.updated_at||now;out.migration={...(out.migration||{}),squad_identity_repaired_at:conflicts?(out.migration?.squad_identity_repaired_at||now):out.migration?.squad_identity_repaired_at,hero_profile_registry_at:out.migration?.hero_profile_registry_at||now,squad_identity_model:"hero-keyed-v2.4.7"};}
  return {state:out,changed,duplicates_removed:0,conflicts,profiles:out.hero_profiles.length};
}

export function squadIdentityAudit(input={}){const out=ensureShape(input),seen=new Map(),duplicates=[];out.squads.forEach((sq,si)=>sq.heroes.forEach((h,hi)=>{const key=heroKey(h?.name);if(!key)return;if(seen.has(key))duplicates.push({hero:h.name,first:seen.get(key),duplicate:{squad:si+1,slot:hi+1}});else seen.set(key,{squad:si+1,slot:hi+1});}));return {unique:duplicates.length===0,duplicates,configured_heroes:seen.size,needs_rescan:out.squads.filter(x=>x.needs_rescan).map(x=>x.id),hero_profiles:(out.hero_profiles||[]).length};}
