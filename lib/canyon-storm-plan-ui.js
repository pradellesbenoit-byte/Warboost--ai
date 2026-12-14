import {stormOccupationWindow,stormOperationDisplay,stormStrengthSummary,stormForceSummary} from "./storm-operations.js";
import {stormPlanText} from "./storm-plan-copy.js";

// A short briefing derived only from the saved plan. A force without players
// must not appear as covering an objective; unknown faction stays unassigned.
export function canyonWarSummary(plan={}, {locale="en-GB",objectiveLabel=v=>String(v??"—")}={}){
  if(plan.faction_to_confirm||plan.faction_confirmation_required)return "";
  const phases=Array.isArray(plan.phases)?plan.phases:[];
  const forces=Array.isArray(plan.task_forces)?plan.task_forces:[];
  const operations=Array.isArray(plan.building_operations)&&plan.building_operations.length
    ?plan.building_operations:phases.flatMap(p=>p.operations||[]);
  const rows=[];
  for(const phase of ["phase_1","phase_2","phase_3"]){
    const matching=operations.filter(op=>op.phase===phase&&op.objective&&
      (Array.isArray(op.members)?op.members.length>0:forces.some(f=>f.id===op.force_id&&f.participants?.length)));
    // Legacy plans retain their real assignments; do not generate missing ones.
    const assigned=operations.length?matching:(phases.find(p=>p.phase===phase)?.assignments||[]).filter(m=>m.objective);
    const objectives=new Map();
    for(const row of assigned){
      if(!objectives.has(row.objective))objectives.set(row.objective,new Set());
      if(row.force_id!=null)objectives.get(row.objective).add(row.force_id);
    }
    if(!objectives.size)continue;
    const targets=[...objectives].map(([objective,ids])=>{
      const groups=[...ids].map(id=>stormPlanText(locale,"force",{id})).join(" / ");
      return `${groups?groups+" : ":""}${objectiveLabel(objective)}`;
    });
    rows.push(`${stormOccupationWindow({event_type:"canyon_storm",phase},locale)} · ${targets.join(" ; ")}`);
  }
  return rows.join("\n");
}

function renderCanyonBriefing(plan,options){
  const {locale,escapeHtml:esc,copyLabel}=options;
  const summary=canyonWarSummary(plan,options);
  if(!summary)return "";
  const title=stormPlanText(locale,"compactCanyonSummary");
  const note=stormPlanText(locale,"compactCanyonNote");
  return `<section class="dsPlanGroup canyonCompactSummary"><div class="dsGroupHead"><b>${esc(title)}</b></div><pre class="canyonSummaryText">${esc(summary)}</pre><p class="activityNote stormScheduleNote">${esc(note)}</p><button class="smallBtn" type="button" data-canyon-summary-copy>${esc(copyLabel)}</button></section>`;
}

// Keep the force composition visible once; present only the occupation schedule
// by default. Detailed roles and conditional alternatives remain expandable.
export function renderCanyonOccupation(plan={},{
  locale="en-GB",escapeHtml=v=>String(v??""),objectiveLabel=v=>String(v??"—"),roleLabel=v=>String(v??"—"),copyLabel="Copy"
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
  const briefing=renderCanyonBriefing(plan,{locale,escapeHtml,objectiveLabel,copyLabel});
  const notice=briefing||`<p class="activityNote stormScheduleNote">${esc(copy("compactCanyonNote"))}</p>`;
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
    return `${notice}<div class="dsPlanGroups">${cards}</div>`;
  }
  // Old saved plans can lack task_forces. Preserve their assignments, without
  // inventing new time ranges or targets.
  const legacy=phases.filter(p=>p.assignments?.length).map((phase,index)=>{
    const label=stormOccupationWindow({event_type:"canyon_storm",phase:phase.phase||`phase_${index+1}`},locale);
    const assignments=phase.assignments.map(m=>`<div class="canyonAssignment"><b>${esc(m.name||"—")}</b><small>${esc(m.objective?objectiveLabel(m.objective):roleLabel(m.role))}</small></div>`).join("");
    return `<div class="canyonPhase"><h4>${esc(label)}</h4>${assignments}</div>`;
  }).join("");
  return legacy?`${notice}<div class="canyonPhaseList">${legacy}</div>`:`<div class="notice">${esc(copy("compactUnconfirmed"))}</div>`;
}
