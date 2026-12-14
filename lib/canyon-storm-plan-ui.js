import {stormOccupationWindow,stormOperationDisplay,stormStrengthSummary,stormForceSummary} from "./storm-operations.js";
import {stormPlanText} from "./storm-plan-copy.js";

// Keep the force composition visible once; present only the occupation schedule
// by default. Detailed roles and conditional alternatives remain expandable.
export function renderCanyonOccupation(plan={},{
  locale="en-GB",escapeHtml=v=>String(v??""),objectiveLabel=v=>String(v??"—"),roleLabel=v=>String(v??"—")
}={}){
  const copy=(key,values)=>stormPlanText(locale,key,values);
  const esc=escapeHtml;
  const phases=Array.isArray(plan.phases)?plan.phases:[];
  const operations=Array.isArray(plan.building_operations)&&plan.building_operations.length
    ?plan.building_operations:phases.flatMap(p=>p.operations||[]);
  const forces=Array.isArray(plan.task_forces)?plan.task_forces:[];
  if(plan.faction_to_confirm||plan.faction_confirmation_required){
    return `<p class="notice">${esc(copy("compactUnconfirmed"))}</p>`;
  }
  if(forces.length&&operations.length){
    const cards=forces.map(force=>{
      const assigned=force.participants||[],items=operations.filter(op=>op.force_id===force.id);
      if(!assigned.length)return "";
      const schedule=items.map(op=>`<span class="dsPhase"><b class="stormTime">${esc(stormOccupationWindow(op,locale))}</b><strong class="dsPrimary">${esc(objectiveLabel(op.objective))}</strong></span>`).join("");
      const roles=assigned.map(m=>`<small>${esc(m.name||"—")} · ${esc(roleLabel(m.role))} · ${esc(stormStrengthSummary(m,locale))}</small>`).join("");
      const alternatives=items.map(op=>{
        const display=stormOperationDisplay(op,locale,objectiveLabel);
        return `<div class="stormDetailSection"><b>${esc(stormOccupationWindow(op,locale))}</b><small>${esc(display.replacement)}</small><small>${esc(display.backup)}</small></div>`;
      }).join("");
      return `<div class="dsPlanGroup"><div class="dsGroupHead"><b>${esc(copy("force",{id:force.id}))}</b><span>${esc(assigned.length)}</span></div><small class="dsGroupNames">${esc(assigned.map(m=>m.name||"—").join(" · "))}</small><div class="dsMission stormCompactSchedule">${schedule}</div><details class="stormExtra"><summary>${esc(copy("compactDetails"))}</summary><small class="dsGroupStrength">${esc(stormForceSummary(force,locale))}</small><div class="stormDetailSection">${roles}</div>${alternatives}</details></div>`;
    }).join("");
    return `<p class="activityNote stormScheduleNote">${esc(copy("compactCanyonNote"))}</p><div class="dsPlanGroups">${cards}</div>`;
  }
  // Old saved plans can lack task_forces. Preserve their assignments, without
  // inventing new time ranges or targets.
  const legacy=phases.filter(p=>p.assignments?.length).map((phase,index)=>{
    const label=stormOccupationWindow({event_type:"canyon_storm",phase:phase.phase||`phase_${index+1}`},locale);
    const assignments=phase.assignments.map(m=>`<div class="canyonAssignment"><b>${esc(m.name||"—")}</b><small>${esc(m.objective?objectiveLabel(m.objective):roleLabel(m.role))}</small></div>`).join("");
    return `<div class="canyonPhase"><h4>${esc(label)}</h4>${assignments}</div>`;
  }).join("");
  return legacy?`<p class="activityNote stormScheduleNote">${esc(copy("compactCanyonNote"))}</p><div class="canyonPhaseList">${legacy}</div>`:`<div class="notice">${esc(copy("compactUnconfirmed"))}</div>`;
}
