import {stormPlanText} from "./storm-plan-copy.js";

const positive=value=>{
  const number=Number(value);
  return Number.isFinite(number)&&number>0?number:null;
};
const stamp=value=>{
  const parsed=Date.parse(value||"");
  return Number.isFinite(parsed)?parsed:null;
};

export function stormStrengthEvidence(member={},nowMs=Date.now()){
  const squad=member.warboost_linked===true
    ?positive(member.squad_power_m??member.main_squad_power_m)
    :null;
  const updatedAt=member.squad_power_updated_at||member.updated_at||null;
  const updated=stamp(updatedAt);
  const stale=updated===null||updated>nowMs+300000||nowMs-updated>14*864e5;
  const hq=positive(member.hq_level);
  if(squad!==null)return {
    source:"squad",value:squad,unit:"M",stale,updated_at:updatedAt,
    hq_level:hq
  };
  if(hq!==null)return {
    source:"hq_fallback",value:hq,unit:"HQ",stale:false,updated_at:null,
    hq_level:hq
  };
  return {source:"unknown",value:null,unit:null,stale:false,updated_at:null,hq_level:null};
}

const tier=strength=>strength.source==="squad"?(strength.stale?2:3):
  strength.source==="hq_fallback"?1:0;

export function compareStormStrength(a={},b={},nowMs=Date.now()){
  const left=a.source?a:stormStrengthEvidence(a,nowMs);
  const right=b.source?b:stormStrengthEvidence(b,nowMs);
  const tierDifference=tier(right)-tier(left);
  if(tierDifference)return tierDifference;
  if(left.source===right.source&&Number.isFinite(left.value)&&Number.isFinite(right.value))
    return right.value-left.value;
  return String(a.name||"").localeCompare(String(b.name||""));
}

export function stormStrengthSummary(member={},locale="en-GB",nowMs=Date.now()){
  const strength=member.strength||member.plan_evidence?.strength||member.evidence?.strength||
    stormStrengthEvidence(member,nowMs);
  if(strength.source==="squad")
    return stormPlanText(locale,"squad",{value:new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(strength.value),stale:strength.stale});
  if(strength.source==="hq_fallback")
    return stormPlanText(locale,"hq",{level:strength.value});
  return stormPlanText(locale,"unknown");
}

function desertWindow(phase){
  const offset={opening:0,center:10,late:20}[phase];
  if(offset===undefined)return {start_minute:null,end_minute:null,status:"unknown"};
  return {start_minute:offset,end_minute:offset+10,status:"community_estimate"};
}

const DESERT_BACKUP_OBJECTIVES=Object.freeze({
  opening:["oil_refinery#1","oil_refinery#2","field_hospital#1","info_center","science_hub","field_hospital#2","field_hospital#3","field_hospital#4"],
  center:["arsenal","mercenary_factory"],
  late:["oil_well"]
});

export function buildDesertBuildingOperations(groups=[],substitutes=[],uncovered={},nowMs=Date.now()){
  const operations=[];
  for(const phase of ["opening","center","late"]){
    const usedBackup=new Set();
    const availableBackups=Array.isArray(uncovered?.[phase])?uncovered[phase]:[];
    for(const [index,group] of groups.entries()){
      const objective=group.mission?.[phase];
      if(!objective)continue;
      const followup=group.mission?.followups?.[phase];
      let backup=followup?.target||null;
      if(backup)usedBackup.add(backup);
      if(!backup){
        backup=availableBackups.find(code=>!usedBackup.has(code))||
          DESERT_BACKUP_OBJECTIVES[phase]?.find(code=>code!==objective&&!usedBackup.has(code))||null;
        if(backup)usedBackup.add(backup);
      }
      const replacement=substitutes[index]||null;
      const window=desertWindow(phase);
      operations.push({
        event_type:"desert_storm",phase,group_id:group.id,objective,
        members:(group.members||[]).map(member=>({
          name:member.name||null,
          member_key:member.canonical_member_key||member.lifecycle_key||member.name||null,
          strength:member.plan_evidence?.strength||stormStrengthEvidence(member,nowMs)
        })),
        capture_window:window,capture_duration_minutes:null,
        capture_duration_status:"not_verified",
        recommended_hold_minutes:window.status==="community_estimate"?10:null,
        hold_until:"phase_transition",
        recommended_relief_after_minutes:window.status==="community_estimate"?5:null,
        relief_member:replacement?{
          name:replacement.name||null,
          member_key:replacement.canonical_member_key||replacement.lifecycle_key||replacement.name||null,
          strength:replacement.plan_evidence?.strength||stormStrengthEvidence(replacement,nowMs)
        }:null,
        fallback_condition:"objective_lost_or_confirmed_losses_make_holding_unsafe",
        backup_objective:backup,
        score_state:"unknown",loss_state:"unknown",
        timing_source:window.status==="community_estimate"?"community_phase_guide":"unknown",
        recommendation_only:true,
        sequential_backup:Boolean(backup)
      });
    }
  }
  return operations;
}

const CANYON_PHASES=Object.freeze([
  {phase:"phase_1",objectives:["data_center_i","sample_warehouse_i","power_tower"]},
  {phase:"phase_2",objectives:["defense_system_i","serum_factory_i","power_tower","power_plant","point_supply_box"]},
  {phase:"phase_3",objectives:["virus_lab"]}
]);

export function buildCanyonTaskForces(participants=[],faction=null,nowMs=Date.now()){
  const forceCount=faction==="instigators"?1:faction==="scouts"?2:null;
  if(!forceCount)return {task_force_count:null,forces:[],requires_faction_confirmation:true};
  const ranked=[...participants].sort((a,b)=>compareStormStrength(
    stormStrengthEvidence(a,nowMs),stormStrengthEvidence(b,nowMs),nowMs));
  const forces=Array.from({length:forceCount},(_,index)=>({
    id:index+1,participants:[],strength:{known_squad_power_m:0,known_squad_members:0,
      total_members:0,hq_fallback_members:0,hq_levels:[],unknown_members:0,complete_squad_power:false}
  }));
  ranked.forEach((member,index)=>forces[index%forceCount].participants.push(member));
  for(const force of forces){
    const evidence=force.participants.map(member=>stormStrengthEvidence(member,nowMs));
    const squad=evidence.filter(row=>row.source==="squad");
    force.strength={
      known_squad_power_m:squad.reduce((sum,row)=>sum+row.value,0),
      known_squad_members:squad.length,
      total_members:force.participants.length,
      hq_fallback_members:evidence.filter(row=>row.source==="hq_fallback").length,
      hq_levels:evidence.filter(row=>row.source==="hq_fallback").map(row=>row.value),
      unknown_members:evidence.filter(row=>row.source==="unknown").length,
      complete_squad_power:evidence.length>0&&squad.length===evidence.length
    };
  }
  return {task_force_count:forceCount,forces,requires_faction_confirmation:false};
}

export function buildCanyonBuildingOperations(forces=[],substitutes=[],nowMs=Date.now()){
  const operations=[];
  for(const [phaseIndex,definition] of CANYON_PHASES.entries()){
    const primaryObjectives=forces.map((_,index)=>definition.objectives[index]||definition.objectives[0]||null);
    const assignedObjectives=new Set(primaryObjectives.filter(Boolean)),usedBackups=new Set();
    for(const [forceIndex,force] of forces.entries()){
      const primary=primaryObjectives[forceIndex];
      if(!primary)continue;
      const backup=definition.objectives.find(objective=>
        !assignedObjectives.has(objective)&&!usedBackups.has(objective)&&objective!==primary)||
        (phaseIndex>0&&!assignedObjectives.has("virus_lab")&&!usedBackups.has("virus_lab")?"virus_lab":null);
      if(backup)usedBackups.add(backup);
      const substitute=substitutes[force.id-1]||null;
      operations.push({
        event_type:"canyon_storm",phase:definition.phase,force_id:force.id,
        objective:primary,
        members:force.participants.map((member,index)=>({
          name:member.name||null,
          member_key:member.canonical_member_key||member.lifecycle_key||member.name||null,
          role:member.role||null,
          strength:member.plan_evidence?.strength||stormStrengthEvidence(member,nowMs),
          simultaneous_assignment_count:1
        })),
        capture_window:{phase:definition.phase,start_minute:null,end_minute:null,status:"phase_only"},
        capture_duration_minutes:null,capture_duration_status:"not_verified",
        recommended_hold_minutes:null,hold_until:"next_phase_or_score_review",
        recommended_relief_after_minutes:null,relief_trigger:"next_phase_or_score_review",
        relief_member:substitute?{
          name:substitute.name||null,
          member_key:substitute.canonical_member_key||substitute.lifecycle_key||substitute.name||null,
          strength:stormStrengthEvidence(substitute,nowMs)
        }:null,
        fallback_condition:"objective_lost_or_confirmed_losses_make_holding_unsafe",
        backup_objective:backup,
        score_state:"unknown",loss_state:"unknown",
        timing_source:"no_verified_phase_clock",
        recommendation_only:true,
        sequential_backup:Boolean(backup)
      });
    }
  }
  return operations;
}

// Only display an estimate as a time range when a Desert phase supports it.
// The Canyon has no verified minute-by-minute opening clock.
export function stormOccupationWindow(operation={},locale="en-GB"){
  const window=operation.capture_window||(operation.event_type==="desert_storm"?desertWindow(operation.phase):null);
  if(window?.status==="community_estimate"&&Number.isFinite(window.start_minute)&&Number.isFinite(window.end_minute)&&window.end_minute>window.start_minute){
    try{
      const f=new Intl.NumberFormat(locale,{style:"unit",unit:"minute",unitDisplay:"short"});
      if(typeof f.formatRange==="function")return f.formatRange(window.start_minute,window.end_minute).replace(/[\u00a0\u202f]/g," ");
    }catch{}
    return `${window.start_minute}–${window.end_minute} min`;
  }
  const n=String(operation.phase||"").match(/^phase_(\d+)$/)?.[1];
  return n?stormPlanText(locale,"compactPhase",{phase:n}):stormPlanText(locale,"compactUnconfirmed");
}

export function stormOperationDisplay(operation,locale="en-GB",objectiveLabel=value=>String(value||"—")){
  const phaseNumber=String(operation.phase||"").match(/(\d+)$/)?.[1]||"—";
  const window=operation.capture_window?.status==="community_estimate"
    ?stormPlanText(locale,"communityWindow",{
      start:operation.capture_window.start_minute,end:operation.capture_window.end_minute
    })
    :stormPlanText(locale,"phaseWindow",{phase:phaseNumber});
  const hold=operation.recommended_hold_minutes!==null
    ?stormPlanText(locale,"holdMinutes",{minutes:operation.recommended_hold_minutes})
    :stormPlanText(locale,"holdReview");
  const relief=operation.recommended_relief_after_minutes!==null
    ?stormPlanText(locale,"reliefMinutes",{minutes:operation.recommended_relief_after_minutes})
    :stormPlanText(locale,"reliefReview");
  const replacement=operation.relief_member
    ?stormPlanText(locale,"replacement",{name:operation.relief_member.name||"—"})
    :stormPlanText(locale,"noReplacement");
  return {
    captureWindow:window,
    captureDuration:stormPlanText(locale,"captureUnknown"),
    holdRecommendation:hold,
    relief,
    replacement,
    fallback:stormPlanText(locale,"fallback"),
    backup:operation.backup_objective
      ?stormPlanText(locale,"backup",{objective:objectiveLabel(operation.backup_objective)})
      :stormPlanText(locale,"backupUnknown"),
    conditional:stormPlanText(locale,"conditional"),
    objective:objectiveLabel(operation.objective)
  };
}

export function stormForceSummary(force={},locale="en-GB"){
  const value=force.strength||{},known=Number(value.known_squad_members)||0,total=Number(value.total_members)||0;
  return stormPlanText(locale,"forceEvidence",{
    known,total,hq:Number(value.hq_fallback_members)||0,unknown:Number(value.unknown_members)||0
  });
}
