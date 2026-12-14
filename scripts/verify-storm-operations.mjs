import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {buildEventStrategy} from "../lib/event-strategy.js";
import {buildDesertStormPlan,DESERT_STORM_RULESET} from "../lib/desert-storm-plan.js";
import {buildCanyonPlan} from "../lib/canyon-storm-plan.js";
import {renderDesertStormPlanInto} from "../lib/desert-storm-plan-ui.js";
import {stormOccupationWindow,stormOperationDisplay,stormStrengthSummary} from "../lib/storm-operations.js";
import {renderCanyonOccupation,canyonWarSummary} from "../lib/canyon-storm-plan-ui.js";
import {stormPlanText} from "../lib/storm-plan-copy.js";
import {PUBLIC_UI_COPY_DATA} from "../lib/public-ui-copy-data.js";

const nowMs=Date.parse("2026-12-12T12:00:00.000Z"),updated_at=new Date(nowMs).toISOString();
const member=(index,extra={})=>({
  name:`Member ${index}`,canonical_member_key:`member-${index}`,lifecycle_key:`member-${index}`,
  role:index===0?"R5":"R3",warboost_linked:true,hq_level:30,power_m:500-index,
  squad_power_m:40-index,squad_power_updated_at:updated_at,squad_type:"tank",...extra
});
const people=[
  member(0,{squad_power_m:55,hq_level:32,power_m:900}),
  member(1,{squad_power_m:null,hq_level:35,power_m:1200}),
  member(2,{squad_power_m:null,hq_level:null,power_m:1500}),
  member(3,{warboost_linked:false,squad_power_m:99,hq_level:28,power_m:2000})
];
const availability=(event_type,rows)=>rows.map((row,index)=>({
  canonical_member_key:row.canonical_member_key,event_type,
  status:index<2?"present":"substitute",source:"alliance_manager_manual",updated_at
}));

for(const event_type of ["desert_storm","canyon_storm"]){
  const plan=buildEventStrategy({
    event_type,members:people,
    availability:availability(event_type,people),
    nowMs,faction:"scouts"
  });
  const evidence=new Map([...plan.participants,...plan.substitutes].map(row=>[row.member_key,row.evidence]));
  assert.equal(evidence.get("member-0").power_kind,"squad","confirmed linked squad power is primary");
  assert.equal(evidence.get("member-0").power_m,55);
  assert.equal(evidence.get("member-1").power_kind,"hq_fallback","HQ is a separately labelled fallback");
  assert.equal(evidence.get("member-1").power_m,null,"HQ level is never represented as combat power");
  assert.equal(evidence.get("member-2").power_kind,"unknown","account power is not used for storm plans");
  assert.equal(evidence.get("member-2").power_m,null);
  assert.equal(evidence.get("member-3").power_kind,"hq_fallback","unlinked squad data is not treated as confirmed");
}

const desertMembers=Array.from({length:22},(_,index)=>member(index,{
  squad_power_m:index<18?55-index:null,
  hq_level:index===19?null:30+index%6,
  power_m:900-index
}));
const desertKeys=desertMembers.map(row=>row.canonical_member_key);
const desertSubs=desertKeys.slice(20);
const desert=buildDesertStormPlan(desertMembers,desertKeys,{
  nowMs,substituteKeys:desertSubs,battleTime:"20:00"
});
assert.equal(desert.starters.length,20);
assert.equal(desert.substitutes.length,2);
assert.ok(desert.building_operations.length>0);
for(const operation of desert.building_operations){
  assert.equal(operation.capture_duration_minutes,null,"capture-rule duration stays unknown");
  assert.equal(operation.capture_duration_status,"not_verified");
  assert.equal(operation.capture_window.status,"community_estimate");
  assert.equal(operation.recommended_hold_minutes,10);
  assert.equal(operation.recommended_relief_after_minutes,5);
  assert.ok(operation.fallback_condition);
  assert.equal(operation.score_state,"unknown");
  assert.equal(operation.loss_state,"unknown");
}
assert.ok(desert.building_operations.some(row=>row.relief_member),"selected available substitutes are proposed for relief");
const desertDisplay=stormOperationDisplay(desert.building_operations[0],"fr",code=>code);
assert.match(desertDisplay.captureWindow,/estimation communautaire/);
assert.match(desertDisplay.relief,/T\+5 min/);
assert.match(desertDisplay.captureDuration,/non vérifiée/);
assert.match(stormStrengthSummary(desert.starters[0],"fr"),/Escouade/);
assert.match(stormStrengthSummary(desert.starters.find(row=>row.plan_evidence.strength.source==="hq_fallback"),"fr"),/QG de substitution/);

const box={innerHTML:"",hidden:true,classList:{toggle(_name,force){box.hidden=force},contains(name){return name==="hidden"&&box.hidden}}};
const button={hidden:true,classList:{toggle(_name,force){button.hidden=force}}};
const rendered=renderDesertStormPlanInto(box,button,desert,{
  locale:"fr",translate:key=>({
    ds_plan_ready:"Plan prêt",ds_starters:"Participants",ds_substitutes:"Remplaçants",
    ds_confidence:"Confiance",ds_team:"Équipe",ds_captain:"Responsable",
    ds_opening:"Ouverture",ds_center:"Centre",ds_late:"Fin",
    ds_community_reference:"Référence communautaire",ds_community_note:"Estimation communautaire",
    ds_community_quantity:"Quantité",ds_community_points:"Points",ds_community_opening:"Ouverture",
    ds_opening_at_start:"Début",ds_opening_minute:"T+{minute} min",ds_late_guidance:"Fin"
  }[key]||key),
  escapeHtml:value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;"),
  missionLabel:value=>String(value||"—"),followupLabel:()=>"",
  uncoveredText:()=>"À confirmer",warningText:()=>"",copyText:()=>"Consignes",
  communityReference:DESERT_STORM_RULESET.community_reference
});
assert.equal(rendered.ok,true);
assert.match(box.innerHTML,/Référence communautaire/);
assert.match(box.innerHTML,/Estimation communautaire/);
assert.doesNotMatch(box.innerHTML,/https?:\/\/|<a\s/i,"no external link or raw URL in rendered plan");
assert.ok(DESERT_STORM_RULESET.community_reference.url.startsWith("https://"),"preserve source internally");
assert.match(box.innerHTML,/0–10 min/);
assert.match(box.innerHTML,/10–20 min/);
assert.match(box.innerHTML,/20–30 min/);
assert.doesNotMatch(box.innerHTML,/Durée réglementaire de capture : non vérifiée/);
assert.match(box.innerHTML,/Relève relative proposée : T\+5 min/);
assert.match(box.innerHTML,/Remplaçant disponible/);
assert.match(box.innerHTML,/Objectif de secours/);
assert.match(box.innerHTML,/QG de substitution|Puissance inconnue/);
const defaultDesert=box.innerHTML.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g,"");
assert.equal((defaultDesert.match(/class="stormTime"/g)||[]).length,15);
assert.doesNotMatch(defaultDesert,/Relève relative|Score et pertes|Objectif de secours|QG de substitution/);
assert.equal((defaultDesert.match(/class="dsGroupNames"/g)||[]).length,5);
assert.doesNotMatch(box.innerHTML,/<details\b[^>]*\bopen(?:\s|=|>)/);
assert.equal(stormOccupationWindow({event_type:"desert_storm",phase:"late"},"fr"),"20–30 min","old saved plan still displays the recommended window");


const canyonMembers=Array.from({length:12},(_,index)=>member(index,{
  squad_power_m:index<8?60-index*2:null,
  hq_level:index===11?null:31+index%4
}));
const canyonRows=canyonMembers.map((row,index)=>({
  canonical_member_key:row.canonical_member_key,lifecycle_key:row.lifecycle_key,
  event_type:"canyon_storm",status:index<8?"present":"substitute",
  time_slot:"20:00",source:"alliance_manager_manual",updated_at
}));
const scouts=buildCanyonPlan(canyonMembers,canyonRows,{
  faction:"scouts",time:"20:00",nowMs
});
assert.equal(scouts.task_force_count,2);
assert.equal(scouts.task_forces.length,2);
assert.ok(scouts.task_forces[0].participants.length);
assert.ok(scouts.task_forces[1].participants.length);
assert.equal(new Set(scouts.task_forces.flatMap(force=>force.participants.map(row=>row.member_key))).size,8);
assert.ok(scouts.building_operations.length>=6);
for(const phase of scouts.phases){
  assert.equal(new Set(phase.assignments.map(row=>row.member_key)).size,phase.assignments.length,
    "no participant is assigned to two simultaneous objectives in one phase");
  assert.ok(phase.operations.every(operation=>operation.capture_window.start_minute===null));
}
for(const operation of scouts.building_operations){
  assert.equal(operation.capture_duration_minutes,null);
  assert.equal(operation.recommended_hold_minutes,null,"Canyon has no invented hold timer");
  assert.equal(operation.recommended_relief_after_minutes,null,"Canyon has no invented rotation time");
  assert.equal(operation.timing_source,"no_verified_phase_clock");
  assert.ok(operation.relief_trigger);
  assert.ok(operation.fallback_condition);
  assert.ok(operation.members.every(row=>row.simultaneous_assignment_count===1));
}
assert.ok(scouts.building_operations.some(row=>row.relief_member),"available Canyon replacements are assigned by force");
const canyonDisplay=stormOperationDisplay(scouts.building_operations[0],"fr",value=>value);
assert.match(canyonDisplay.captureWindow,/ouverture exacte à confirmer/);
assert.match(canyonDisplay.holdRecommendation,/durée non vérifiée/);
assert.match(canyonDisplay.relief,/horaire relatif non vérifié/);

const instigators=buildCanyonPlan(canyonMembers,canyonRows,{faction:"instigators",time:"20:00",nowMs});
assert.equal(instigators.task_force_count,1);
assert.equal(instigators.task_forces.length,1);
assert.ok(instigators.participants.some(row=>row.role==="adjudicator"));
const unconfirmed=buildCanyonPlan(canyonMembers,canyonRows,{faction:"unknown",time:"20:00",nowMs});
assert.equal(unconfirmed.task_force_count,null);
assert.equal(unconfirmed.building_operations.length,0,"no faction-specific force plan is asserted before faction confirmation");
for(const [variant,count] of [[scouts,2],[instigators,1]]){
  const html=renderCanyonOccupation(variant,{locale:"fr",escapeHtml:x=>String(x),objectiveLabel:x=>x});
  const visible=html.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g,"");
  assert.equal((visible.match(/class="dsGroupNames"/g)||[]).length,count,"members shown once per force");
  assert.match(visible,/Résumé du plan de guerre/);
  assert.match(visible,/data-canyon-summary-copy/);
  const summary=canyonWarSummary(variant,{locale:"fr",objectiveLabel:x=>x});
  assert.equal(summary.split("\n").length,3,"one concise line per phase");
  for(const op of variant.building_operations){
    const line=summary.split("\n").find(x=>x.startsWith(`Phase ${op.phase.at(-1)} ·`));
    assert.ok(line.includes(op.objective),"briefing retains every assigned objective in its phase");
    assert.ok(line.includes(`Force ${op.force_id}`),"briefing identifies assigned force");
  }
  assert.doesNotMatch(summary,/T\+|\d+ min|https?:\/\//);
  if(count===1)assert.doesNotMatch(summary,/Force 2/);
  else assert.match(summary,/Force 1 \/ Force 2 : virus_lab/,"shared final objective is only shown once");
  assert.equal((visible.match(/class="stormTime"/g)||[]).length,3*count);
  assert.match(visible,/Phase 1/);assert.match(visible,/Phase 2/);assert.match(visible,/Phase 3/);
  assert.doesNotMatch(visible,/0–10 min|10–20 min|20–30 min|Durée réglementaire|Score et pertes/,"Canyon does not invent a minute clock");
  assert.doesNotMatch(html,/<details\b[^>]*\bopen(?:\s|=|>)/);
}
assert.doesNotMatch(renderCanyonOccupation(unconfirmed,{locale:"fr"}),/class="stormTime"/);
assert.equal(canyonWarSummary(unconfirmed,{locale:"fr"}),"");
assert.doesNotMatch(renderCanyonOccupation(unconfirmed,{locale:"fr"}),/data-canyon-summary-copy/);
const tiny=buildCanyonPlan(canyonMembers.slice(0,1),canyonRows.slice(0,1),{faction:"scouts",time:"20:00",nowMs});
assert.doesNotMatch(canyonWarSummary(tiny,{locale:"fr"}),/Force 2/,"do not imply an empty force covers an objective");
const legacy={phases:[{phase:"phase_1",assignments:[{name:"A",objective:"data_center_i",force_id:1},{name:"B",objective:"data_center_i",force_id:1}]}]};
assert.equal(canyonWarSummary(legacy,{locale:"fr"}),"Phase 1 · Force 1 : data_center_i");
assert.equal(canyonWarSummary({phases:[]},{locale:"fr"}),"");
// Verify the app's real delegated copy handler, not just the generated markup.
const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const handlerStart=app.lastIndexOf('document.addEventListener("click",async event=>{',app.indexOf('[data-canyon-summary-copy]'));
const handlerEnd=app.indexOf('\nasync function getAdvice',handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart);
let clickHandler,clipboard,fail=false;
vm.runInNewContext(app.slice(handlerStart,handlerEnd),{
  document:{addEventListener:(type,fn)=>{assert.equal(type,"click");clickHandler=fn}},
  navigator:{clipboard:{writeText:async text=>{if(fail)throw Error("blocked");clipboard=text}}},
  publicUiCopy:(_locale,key)=>key,lang:"fr"
});
const sample=canyonWarSummary(scouts,{locale:"fr"});
const elements={"pre":{textContent:sample},".dsGroupHead b":{textContent:"Résumé du plan"},".stormScheduleNote":{textContent:"Horaires à confirmer en jeu."}};
const copyButton={textContent:"Copier",hasAttribute:key=>key==="data-canyon-summary-copy",closest:()=>({querySelector:selector=>elements[selector]})};
await clickHandler({target:{closest:()=>copyButton}});
assert.equal(clipboard,`Résumé du plan\n${sample}\nHoraires à confirmer en jeu.`);
assert.equal(copyButton.textContent,"public.copied");
fail=true;await clickHandler({target:{closest:()=>copyButton}});assert.equal(copyButton.textContent,"public.selectCopy");



for(const locale of Object.keys(PUBLIC_UI_COPY_DATA)){
  for(const key of ["captureUnknown","holdReview","reliefReview","sampleWarehouse","defenseSystem","powerPlant","supplyBox","compactDetails","compactDesertNote","compactCanyonNote","compactPhase","compactUnconfirmed","compactCanyonSummary"]){
    assert.notEqual(stormPlanText(locale,key),key,`${locale} has translated ${key}`);
  }
}

console.log("Storm operations: squad/HQ/unknown evidence, estimated Desert schedule, conditional Canyon schedule, faction forces, non-overlap, relief and locale coverage PASS");
