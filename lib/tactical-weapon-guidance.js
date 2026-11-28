import {canonicalTechnologyName} from "./technology-scan.js";

const SPECIALIZATIONS=[
  "tank_specialization",
  "aircraft_specialization",
  "missile_specialization"
];
const EXCLUDED_REVIEW_STATES=new Set(["pending","draft","needs_review","rejected","conflict"]);
const MAX_EVIDENCE_AGE_MS=7*24*60*60*1000;

export const TACTICAL_WEAPON_GUIDANCE_SOURCES=[
  {
    title:"LW Exchange — Tactical Weapon Research Tree",
    url:"https://lwexchange.net/fr/guides/tactical-weapon-research-tree",
    kind:"community",
    published_on:"2026-11-26",
    checked_on:"2026-11-28"
  },
  {
    title:"LW Exchange — Research Costs",
    url:"https://lwexchange.net/fr/guides/research-costs",
    kind:"community",
    published_on:"2026-10-27",
    checked_on:"2026-11-28"
  },
  {
    title:"LastWarSurvival — Tactical Research calculator",
    url:"https://lastwarsurvival.com/tools/research-tactical",
    kind:"community",
    checked_on:"2026-10-21"
  },
  {
    title:"Reddit — player strategy discussion",
    url:"https://www.reddit.com/r/LastWarMobileGame/comments/1sw7hbl/whats_the_best_approach_on_unlocking_tactical/",
    kind:"community_anecdote",
    published_on:"2026-04-26",
    checked_on:"2026-11-28"
  }
];

function number(value){
  if(value===null||value===undefined||value==="")return null;
  const parsed=Number(value);
  return Number.isFinite(parsed)?parsed:null;
}
function validEvidenceDate(value,nowMs){
  const timestamp=Date.parse(value||"");
  return Number.isFinite(timestamp)&&timestamp<=nowMs&&nowMs-timestamp<=MAX_EVIDENCE_AGE_MS;
}
function reviewExcluded(record){
  return record?.needs_confirmation===true||
    record?.confirmed===false||
    EXCLUDED_REVIEW_STATES.has(String(record?.review_state||"").toLowerCase());
}
function confirmedSpecializations(technology,nowMs){
  if(!technology||technology.needs_confirmation===true||
    EXCLUDED_REVIEW_STATES.has(String(technology.review_state||"").toLowerCase()))return [];
  const branches=technology.branches&&typeof technology.branches==="object"&&!Array.isArray(technology.branches)
    ?technology.branches:{};
  return SPECIALIZATIONS.flatMap(key=>{
    const branch=branches[key];
    const percent=number(branch?.percent);
    if(!branch||branch.state!=="percent"||percent===null||percent<0||percent>100||
      canonicalTechnologyName(branch.name)!==key||reviewExcluded(branch)||
      !validEvidenceDate(branch.updated_at,nowMs))return [];
    return [{key,percent}];
  });
}
function confirmedTechCenterLevel(technology,nowMs){
  // The current profile schema does not collect this level. Accept only an
  // explicitly confirmed, dated value if a caller already has one; never infer
  // it from HQ and never require a new scan to show the general guidance.
  const level=number(technology?.tech_center_level);
  if(!Number.isInteger(level)||level<1||technology?.tech_center_level_confirmed!==true||
    !validEvidenceDate(technology?.tech_center_level_confirmed_at,nowMs))return null;
  return level;
}
function round(value){return Math.round((value+Number.EPSILON)*100)/100}

export function buildTacticalWeaponGuidance(state={},{
  mainType=null,
  now=new Date()
}={}){
  const technology=state?.technology||{};
  const branches=technology.branches&&typeof technology.branches==="object"&&!Array.isArray(technology.branches)
    ?technology.branches:{};
  const hq=number(state?.player?.hq_level);
  const relevantEvidence=["tactical_weapon",...SPECIALIZATIONS].some(key=>Boolean(branches[key]));
  if(!(hq!==null&&hq>=31)&&!relevantEvidence)return null;

  const nowMs=now instanceof Date?now.getTime():Number(now);
  const safeNow=Number.isFinite(nowMs)?nowMs:Date.now();
  const evidence=confirmedSpecializations(technology,safeNow);
  const total=evidence.length===SPECIALIZATIONS.length
    ?round(evidence.reduce((sum,row)=>sum+row.percent,0)):null;
  const techCenterLevel=confirmedTechCenterLevel(technology,safeNow);
  const main=String(mainType||"").trim().toLowerCase();
  const normalizedMain=["tank","aircraft","missile"].includes(main)?main:null;

  let stageKey="tactical_weapon_guidance_data_unknown";
  if(techCenterLevel!==null&&techCenterLevel<33){
    stageKey="tactical_weapon_guidance_center_below_33";
  }else if(total!==null&&total<180){
    stageKey="tactical_weapon_guidance_below_180";
  }else if(total!==null&&total<300){
    stageKey="tactical_weapon_guidance_180_299";
  }else if(total!==null){
    stageKey="tactical_weapon_guidance_300_plus";
  }

  return {
    status:stageKey,
    stage_key:stageKey,
    total,
    gap_to_180:total!==null&&total<180?round(180-total):null,
    confirmed_specialization_count:evidence.length,
    tech_center_level:techCenterLevel,
    tech_center_level_known:techCenterLevel!==null,
    main_type:normalizedMain,
    main_type_confirmed:Boolean(normalizedMain),
    source_kind:"community",
    checked_on:"2026-11-28",
    sources:TACTICAL_WEAPON_GUIDANCE_SOURCES
  };
}
