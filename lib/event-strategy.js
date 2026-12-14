import {eventDefinition,eventKnowledge} from "./event-knowledge.js";
import {normalizeEventAvailabilities} from "./event-availability.js";
import {participationEventRecords} from "./activity-events.js";
import {rosterLifecycleKey,currentActiveRosterMembers} from "./alliance-roster-lifecycle.js";
import {vsSnapshotFreshness} from "./vs-live.js";
import {organizeEventWar} from "./event-war-organization.js";
import {stormStrengthEvidence,buildCanyonTaskForces,buildCanyonBuildingOperations} from "./storm-operations.js";

const clean=v=>String(v??"").trim();
const positive=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:null};
const stamp=v=>{const n=Date.parse(v||"");return Number.isFinite(n)?n:null};
const keys=m=>[m?.canonical_member_key,m?.lifecycle_key,m?.member_key,m?.player_id,rosterLifecycleKey(m),m?.name,m?.member_name].map(clean).filter(Boolean);
const identity=m=>keys(m)[0]||"";
const active=m=>!m?.removed_at&&!m?.departed_at&&!["removed","former","departed"].includes(m?.roster_status||m?.status);
function evidence(member,row,event,nowMs){
  const isStorm=event==="desert_storm"||event==="canyon_storm";
  const stormStrength=isStorm?stormStrengthEvidence(member,nowMs):null;
  const power=isStorm
    ?stormStrength.source==="squad"?stormStrength.value:null
    :positive(member.squad_power_m??member.main_squad_power_m);
  const account=isStorm?null:positive(member.power_m);
  const at=isStorm?stormStrength.updated_at:power!==null?member.squad_power_updated_at:member.power_updated_at;
  const ts=stamp(at),age=ts===null?null:Math.max(0,(nowMs-ts)/864e5);
  const profileAt=stamp(member.squad_profile_updated_at||member.squad_power_updated_at);
  const history=participationEventRecords(member.activity_events,{nowMs,days:30}).filter(r=>r.event_type===event||event==="season"&&r.event_type==="season_war");
  const attended=history.filter(r=>r.participation_status==="participated").length;
  const absent=history.filter(r=>r.participation_status==="absent_confirmed").length;
  // Only actual outcomes form reliability; unknown/not selected/excused are not failures.
  const reliability=attended+absent?attended/(attended+absent):null;
  return {power_m:power??account,power_kind:isStorm?stormStrength.source:power!==null?"squad":account!==null?"account_fallback":"unknown",
    strength_value:isStorm?stormStrength.value:null,strength_unit:isStorm?stormStrength.unit:null,
    strength_stale:isStorm?stormStrength.stale:false,hq_level:isStorm?stormStrength.hq_level:null,
    updated_at:at||null,age_days:age,stale:age===null||age>14||ts>nowMs+300000,
    squad_type:["tank","aircraft","missile","mixed"].includes(member.squad_type)?member.squad_type:null,
    profile_stale:profileAt===null||nowMs-profileAt>14*864e5||profileAt>nowMs+300000,
     squad_id:member.squad_id!==null&&member.squad_id!==undefined&&Number.isInteger(Number(member.squad_id))?Number(member.squad_id):null,
     squad_heroes:(Array.isArray(member.squad_heroes)?member.squad_heroes:[]).map(clean).filter(Boolean).slice(0,5),
    confirmed_participations:attended,confirmed_absences:absent,reliability,
    availability_source:row.source||null,availability_at:row.updated_at||null,
    registration_only:row.source==="explicit_registration"};
}
function opponentContext(raw,nowMs,eventInstance){
  const ts=stamp(raw?.updated_at),age=ts===null?null:(nowMs-ts)/864e5;
  const known=raw?.confirmed===true&&clean(raw?.source)&&age!==null&&age>=0&&age<=1&&["stronger","similar","weaker"].includes(raw?.strength)&&
    (!raw.event_instance||raw.event_instance===eventInstance);
  return {strength:known?raw.strength:"unknown",source:known?raw.source:null,updated_at:known?raw.updated_at:null,
    conditional:!known,roster_inferred:false};
}
export function buildEventStrategy({event_type="other",members=[],availability=[],event_instance="current",slot=null,nowMs=Date.now(),opponent=null,faction=null,context={}}={}){
  const def=eventDefinition(event_type),type=def.id,knowledge=eventKnowledge(type,{nowMs});
  const people=[...new Map((Array.isArray(members)?members:[]).filter(active).filter(m=>identity(m)).map((m,i)=>[
    clean(m.canonical_member_key||m.lifecycle_key||m.member_key||m.player_id)||`unresolved:${i}`,m])).values()];
  const rows=normalizeEventAvailabilities(availability).filter(r=>r.event_type===type&&(r.event_instance||"current")===event_instance&&(!slot||!r.time_slot||r.time_slot===slot));
  const selected=[],bench=[],confirmation=[],excluded=[];
  for(const member of people){
    const memberKeys=new Set(keys(member));
    // An alias is usable only when it identifies this one roster member.
    const matches=rows.filter(r=>{
      const observed=stamp(r.updated_at);
      // An unsourced cloud placeholder or impossible future date cannot erase a declaration.
      if(!r.source||r.source==="legacy"||observed===null||observed>nowMs+300000)return false;
      const canonical=clean(r.canonical_member_key||r.lifecycle_key||r.member_key);
      if(canonical)return memberKeys.has(canonical)&&people.filter(p=>keys(p).includes(canonical)).length===1;
      return keys(r).some(k=>memberKeys.has(k)&&people.filter(p=>keys(p).includes(k)).length===1);
    })
      .sort((a,b)=>(stamp(b.updated_at)||0)-(stamp(a.updated_at)||0));
    const row=matches[0]||{status:"unknown"},data=evidence(member,row,type,nowMs);
    data.registration_only=context.attendance_basis==="registration_only";
    const item={member_key:identity(member),name:clean(member.name),attendance_status:row.status||"unknown",evidence:data};
    const sourced=Boolean(row.source&&row.source!=="legacy"&&stamp(row.updated_at)!==null);
    const observed=stamp(row.updated_at),tooOld=observed!==null&&(nowMs-observed>14*864e5||observed>nowMs+300000);
    if(!sourced||tooOld||!["present","absent","substitute"].includes(row.status))confirmation.push(item);
    else if(row.status==="absent")excluded.push(item);
    else if(row.status==="substitute"&&def.substitutes)bench.push(item);
    else if(row.status==="present")selected.push(item);
    else confirmation.push(item);
  }
  const quality=p=>p.evidence.power_kind==="squad"?(p.evidence.stale?2:3):
    ["account_fallback","hq_fallback"].includes(p.evidence.power_kind)?1:0;
  const strengthValue=p=>p.evidence.power_kind==="hq_fallback"?p.evidence.hq_level||0:p.evidence.power_m||0;
  const rank=(a,b)=>quality(b)-quality(a)||
    (a.evidence.power_kind===b.evidence.power_kind?strengthValue(b)-strengthValue(a):0)||
    b.evidence.confirmed_participations-a.evidence.confirmed_participations||
    (b.evidence.reliability??.5)-(a.evidence.reliability??.5)||a.name.localeCompare(b.name);
  const opponentInfo=opponentContext(opponent,nowMs,event_instance);
  const organization=organizeEventWar({pool:selected,bench,excluded,prior:context.previous_participants,
    def,opponent:opponentInfo,knowledge,rank,research:context.research,nowMs});
  const {participants,substitutes,assignments,substitute_assignments,replacement_proposals,withdrawn_assignments,role_coverage}=organization;
  const used=new Set([...participants,...substitutes].map(p=>p.member_key));
  const overflow=[...selected,...bench].filter(p=>!used.has(p.member_key));
  const coverage=participants.filter(p=>p.evidence.power_kind==="squad"&&!p.evidence.stale).length;
  const confidence=participants.length?Math.round(35+50*coverage/participants.length):0;
  let phases=type==="desert_storm"
    ?[{id:"preparation",objectives:["attendance","current_rules","groups"]},{id:"opening",objectives:["oil_refineries","science_hub","info_center","field_hospitals"]},{id:"center_open",objectives:["nuclear_silo","arsenal","mercenary_factory"]},{id:"late",objectives:["hold_objectives","oil_wells_if_stable"]}]
    :type==="canyon_storm"
    ?[{id:"preparation",objectives:["attendance","faction","current_rules"]},{id:"opening",objectives:["data_centers","sample_warehouses","power_tower"]},{id:"center_open",objectives:["virus_lab","power_tower"]},{id:"late",objectives:["hold_objectives","relief"]}]
    :[{id:"preparation",objectives:["attendance","visible_tasks","resource_reserve"]},{id:"active",objectives:[type==="vs"?"today_scoring_tasks":type==="season"?"confirmed_active_season":"confirmed_event_objectives"]},{id:"review",objectives:["record_actual_outcomes"]}];
  const refreshRequired=context.stale===true||context.refresh_required===true||
    (type==="vs"&&(!Number.isInteger(Number(context.day))||context.day===null||context.day===undefined||Number(context.day)<0||Number(context.day)>6||
      (Number(context.day)>0&&!vsSnapshotFreshness(context,{now:new Date(nowMs)}).current)));
  const ended=context.time_remaining_seconds!==null&&context.time_remaining_seconds!==undefined&&Number(context.time_remaining_seconds)<=0;
  if((type==="season"&&context.lifecycle!=="active")||(type==="vs"&&
    (Number(context.day)===0||ended||refreshRequired))){
    phases=phases.filter(p=>p.id!=="active");
  }
  const warnings=[];
  if(!participants.length)warnings.push("no_confirmed_participants");
  if(confirmation.length)warnings.push("availability_to_confirm");
  if(overflow.length)warnings.push("capacity_overflow_not_substitutes");
  if(coverage<participants.length)warnings.push("incomplete_or_stale_squad_data");
  if(knowledge.rules.some(r=>!r.planning_allowed))warnings.push("rules_need_review");
  if(type==="canyon_storm"&&!["instigators","scouts"].includes(faction))warnings.push("faction_to_confirm");
  return {event_type:type,generated_at:new Date(nowMs).toISOString(),event_instance,
    capacity:{participants:def.capacity??people.length,substitutes:def.substitutes,open_roster:def.capacity===null},
    participants,substitutes,confirmation,excluded,overflow,assignments,substitute_assignments,replacement_proposals,withdrawn_assignments,role_coverage,phases,
    opponent:opponentInfo,faction:faction||null,
    context:{day:context.day??null,theme:clean(context.theme)||null,lifecycle:context.lifecycle||null,
      refresh_required:refreshRequired,
      ended,attendance_basis:context.attendance_basis||"explicit_availability"},
    data_confidence:confidence,confidence_kind:"input_coverage_not_win_probability",coverage:{fresh_squad:coverage,total:participants.length},
    priorities:def.mode==="battlefield"?["confirm_attendance_and_rules","coordinate_objectives","preserve_reserve"]:
      type==="vs"?["confirm_visible_daily_tasks",...(!refreshRequired&&!ended&&Number(context.day)>0?["visible_daily_tasks"]:[]),"preserve_unrelated_resources"]:
      type==="season"?["confirm_active_season",...(context.lifecycle==="active"?["confirmed_active_season"]:[])]:["confirm_event_objectives"],
    plan_b:{trigger:"opponent_stronger_or_objectives_lost",action:"concentrate_on_fewer_defendable_objectives",mobile_action:organization.plan_b_mobile_action},
    plan_c:{trigger:"late_deficit_or_missing_players",action:"reassign_confirmed_players_and_reassess_visible_score"},
    knowledge,tactics:organization.tactics_basis||null,warnings};
}
export function eventStrategyFromState(state={},event_type="other",options={}){
  const members=currentActiveRosterMembers(state.alliance?.members||[],state.alliance?.roster_review||[],state.alliance?.former_members||[],state.alliance?.removal_tombstones||[]);
  return buildEventStrategy({event_type,members,
    availability:[...(state.alliance?.event_availability||[]),...members.flatMap(m=>m.event_availability||[])],
    context:event_type==="vs"?state.vs:event_type==="season"?state.season:{},
    opponent:state.alliance?.event_opponents?.[event_type]||null,
    faction:state.alliance?.canyon?.faction,...options});
}