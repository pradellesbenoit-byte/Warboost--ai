import {catalogHeroName} from "./heroes.js";
import {confirmedCompositionForSquad} from "./squad-identity.js";
import {normalizeTechnologyBranches} from "./technology-scan.js";
import {compareFieldEvidence,freshnessSourceRank} from "./field-freshness.js";

const PENDING=new Set(["pending","draft","uncertain","unreadable","ambiguous","conflict","needs_review","needs_confirmation","needs_verification","resolving","rejected"]);
const stamp=value=>Number.isFinite(Date.parse(value||""));
export function fieldNeedsReview(record,field){
  return record?.needs_confirmation===true||PENDING.has(record?.review_state)||
    PENDING.has(record?.field_status?.[field]);
}
export function coachSquadEvidence(state){
  const squads=Array.isArray(state?.squads)?state.squads:[];
  const matches=squads.filter(s=>Number(s?.id)===1);
  const squad=matches.length===1?matches[0]:{};
  const names=confirmedCompositionForSquad(squad,1);
  const heroes=Array.isArray(squad.heroes)?squad.heroes:[];
  const conflict=squad.composition_conflict;
  // Evidence/history containers alone are not active identity conflicts.
  // Never clear a marker here: ambiguous or unrecognized active structures refuse.
  const pending=conflict?.scan_pending;
  const allowedEnvelope=new Set(["identity_history","scan_evidence","scan_pending","reason","status","heroes"]);
  const active=Boolean(conflict&&Object.keys(conflict).some(key=>!allowedEnvelope.has(key))||
    conflict?.reason||conflict?.status||
    conflict?.heroes!=null&&(!Array.isArray(conflict.heroes)||conflict.heroes.length)||
    pending!=null&&(!Array.isArray(pending)||pending.some(p=>p?.field==="name"||!p?.field)));
  const aligned=names&&heroes.length===5&&heroes.every((h,i)=>catalogHeroName(h?.name)===names[i]);
  const resolving=fieldNeedsReview(squad,"name")||heroes.some(h=>fieldNeedsReview(h,"name"));
  const unique=names&&names.every(name=>catalogHeroName(name))&&new Set(names).size===5;
  return {squad,names:unique?names:null,identityReview:!unique||!aligned||active||resolving||matches.length!==1,
    observed:heroes.some(h=>Boolean(h?.name)),pendingFields:Array.isArray(pending)?pending:[]};
}
export function coachField(slot,profile,field,additional=null){
  const usable=record=>record&&record[field]!=null&&record[field]!==""&&!fieldNeedsReview(record,field)&&
    (freshnessSourceRank(record.field_source?.[field]||record.source)>=100||
      ["confirmed","owner_confirmed"].includes(record.field_status?.[field]))&&
    (stamp(record.field_updated_at?.[field])||stamp(record.updated_at)||
      ["confirmed","owner_confirmed"].includes(record.field_status?.[field]));
  const candidates=[slot,profile,additional].filter(usable);
  if(!candidates.length)return null;
  candidates.sort((a,b)=>compareFieldEvidence(b,a,field));
  return candidates[0][field];
}
export function coachTechnologyBranches(technology={}){
  if(fieldNeedsReview(technology,"branches"))return {};
  const raw=technology.branches||{};
  return Object.fromEntries(Object.entries(normalizeTechnologyBranches(raw)).filter(([key,row])=>
    stamp(row.updated_at)&&!fieldNeedsReview(raw[key],"percent")&&!fieldNeedsReview(raw[key],"state")&&
    !fieldNeedsReview(raw[key],"name")));
}
