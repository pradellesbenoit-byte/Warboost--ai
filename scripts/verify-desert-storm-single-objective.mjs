import assert from "node:assert/strict";
import {buildDesertStormPlan,desertStormMissionPlan,upgradeDesertStormPlanMissions,validateDesertStormMissions,
  DESERT_STORM_PRIMARY_OBJECTIVES} from "../lib/desert-storm-plan.js";
import {desertStormMissionLabel,desertStormFollowupLabel} from "../lib/desert-storm-labels.js";
import {renderDesertStormPlanInto} from "../lib/desert-storm-plan-ui.js";
import {buildCanyonPlan} from "../lib/canyon-storm-plan.js";
import {translator} from "../i18n.js";

const nowMs=Date.parse("2026-12-05T12:00:00Z"),fresh=new Date(nowMs-86400000).toISOString(),old=new Date(nowMs-40*86400000).toISOString();
const member=(i,extra={})=>({name:`Joueur${i}`,role:i===1?"R5":i<4?"R4":"R3",lifecycle_key:`member|884|ALL4|${i}`,
  warboost_linked:true,power_m:120-i,hq_level:30,squad_power_m:40-i/2,squad_power_updated_at:fresh,...extra});
const PHASES=["opening","center","late"];
let checks=0;const test=(name,fn)=>{fn();checks++;console.log("PASS",name)};
const fr=translator("fr"),frLabel=(key,params)=>fr(`ds_${key}`,params);

function assertSinglePrimary(plan,label){
  const result=validateDesertStormMissions(plan);
  assert.equal(result.ok,true,`${label}: ${JSON.stringify(result.problems)}`);
  const assignedMembers=plan.groups.flatMap(group=>group.members.map(member=>member.lifecycle_key||member.canonical_member_key||member.name));
  assert.equal(new Set(assignedMembers).size,assignedMembers.length,`${label}: each player belongs to one group and gets one primary per phase`);
  for(const group of plan.groups)for(const phase of PHASES){
    const code=group.mission[phase];
    assert.equal(typeof code,"string",`${label} G${group.id} ${phase}`);
    assert.ok(DESERT_STORM_PRIMARY_OBJECTIVES[code],`${label} G${group.id} ${phase} known primary ${code}`);
    const text=desertStormMissionLabel(code,{translate:frLabel,groupIndex:group.id-1});
    assert.doesNotMatch(text,/ \+ | \/ |→/,`${label} G${group.id} ${phase} has one target: ${text}`);
    const f=group.mission.followups?.[phase];
    if(f){
      assert.equal(f.after,code,"follow-up is sequential after this group's own primary");
      assert.equal(f.order,2);assert.equal(f.trigger,"after_primary_garrisoned_if_free");
      const others=plan.groups.filter(g=>g!==group).map(g=>DESERT_STORM_PRIMARY_OBJECTIVES[g.mission[phase]]);
      assert.equal(others.includes(DESERT_STORM_PRIMARY_OBJECTIVES[f.target]),false,"follow-up never targets another group's primary");
    }
  }
}

test("capture : G1/G2 n'ont plus deux cibles au départ et G5 n'a plus Silo / Groupe mobile",()=>{
  const members=Array.from({length:20},(_,i)=>member(i+1));
  const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs});
  assert.equal(plan.groups.length,5);assertSinglePrimary(plan,"20 starters");
  const labels=plan.groups.map((g,i)=>PHASES.map(p=>desertStormMissionLabel(g.mission[p],{translate:frLabel,groupIndex:i})));
  assert.equal(labels[0][0],"Raffinerie de Pétrole 1");
  assert.equal(labels[1][0],"Raffinerie de Pétrole 2");
  assert.notEqual(labels[4][1],"Silo nucléaire / Groupe mobile");
  assert.equal(plan.groups.every(g=>g.mission.opening!=="refinery_science"&&g.mission.opening!=="refinery_info"),true);
  // The science hub and info center now have their own groups.
  const openingObjectives=plan.groups.map(g=>DESERT_STORM_PRIMARY_OBJECTIVES[g.mission.opening]);
  assert.ok(openingObjectives.includes("science_hub"));assert.ok(openingObjectives.includes("info_center"));
  const followup=desertStormFollowupLabel(plan.groups[4].mission.followups.opening,{translate:frLabel,groupIndex:4});
  assert.equal(followup,"Ensuite, seulement quand Pôle scientifique est pris et garni : Hôpital de Front 2 (s’il est encore libre).");
  assert.deepEqual(plan.uncovered_objectives.opening,["hospital_3","hospital_4"]);
});

test("toutes tailles d'équipe (1 à 20 titulaires) : une cible principale par groupe et par phase",()=>{
  for(let n=1;n<=20;n++){
    const members=Array.from({length:n},(_,i)=>member(i+1));
    const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs});
    assertSinglePrimary(plan,`${n} starters`);
    assert.equal(plan.groups.reduce((s,g)=>s+g.members.length,0),n);
    const covered=new Set(plan.groups.flatMap(g=>PHASES.flatMap(p=>[g.mission[p],g.mission.followups?.[p]?.target]).filter(Boolean)));
    for(const code of Object.values(plan.uncovered_objectives).flat())assert.equal(covered.has(code),false,"uncovered objectives are reported, never silently assigned twice");
  }
});

test("petite équipe : objectifs non couverts explicites plutôt que des doubles missions",()=>{
  const members=Array.from({length:4},(_,i)=>member(i+1));
  const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs});
  assert.equal(plan.groups.length,1);
  assert.deepEqual(plan.uncovered_objectives.opening,["hospital_1","info_center","science_hub","hospital_2","hospital_3","hospital_4"]);
  assert.ok(plan.warnings.some(w=>w.code==="very_small_team"));
});

test("puissance manquante ou ancienne : plan valide, avertissements conservés",()=>{
  const members=Array.from({length:20},(_,i)=>member(i+1,i%3===0?{squad_power_m:null,power_m:null}:i%3===1?{squad_power_updated_at:old}:{}));
  const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs});
  assertSinglePrimary(plan,"missing power");
  assert.ok(plan.warnings.some(w=>w.code==="partial_player_data"));
  assert.ok(plan.warnings.some(w=>w.code==="stale_squad_data"));
});

test("20 titulaires + 10 remplaçants explicites : les remplaçants ne reçoivent aucune mission de groupe",()=>{
  const members=Array.from({length:30},(_,i)=>member(i+1));
  const subs=members.slice(20).map(m=>m.lifecycle_key);
  const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs,substituteKeys:subs});
  assert.equal(plan.starters.length,20);assert.equal(plan.substitutes.length,10);
  const grouped=new Set(plan.groups.flatMap(g=>g.members.map(m=>m.lifecycle_key)));
  assert.equal(subs.some(k=>grouped.has(k)),false);assertSinglePrimary(plan,"explicit substitutes");
});

test("ancien plan enregistré (codes composés) : missions reconstruites sans toucher aux membres",()=>{
  const members=Array.from({length:20},(_,i)=>member(i+1));
  const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs});
  const legacy=structuredClone(plan);delete legacy.mission_schema;delete legacy.uncovered_objectives;
  const table=[{opening:"refinery_science",center:"silo_anchor",late:"hold_silo"},{opening:"refinery_info",center:"silo_support",late:"hold_refinery"},
    {opening:"hospital_pair",center:"arsenal",late:"support_silo"},{opening:"hospital_pair",center:"mercenary_factory",late:"support_weak_side"},
    {opening:"mobile_capture",center:"silo_mobile",late:"oil_wells_if_stable"}];
  legacy.groups.forEach((g,i)=>{g.mission=table[i]});
  assert.equal(validateDesertStormMissions(legacy).ok,false,"legacy compound plan is detected");
  const upgraded=upgradeDesertStormPlanMissions(legacy);
  assertSinglePrimary(upgraded,"upgraded legacy");
  assert.deepEqual(upgraded.groups.map(g=>g.members.map(m=>m.name)),legacy.groups.map(g=>g.members.map(m=>m.name)));
  assert.deepEqual(upgraded.substitutes,legacy.substitutes);
  assert.equal(upgradeDesertStormPlanMissions(upgraded),upgraded,"current plans are returned unchanged");
});

test("conflit d'affectation : un objectif non partagé assigné deux fois est rejeté",()=>{
  const plan={groups:desertStormMissionPlan(5).missions.map((mission,i)=>({id:i+1,mission}))};
  plan.groups[3].mission={...plan.groups[3].mission,opening:"refinery_1"};
  assert.equal(validateDesertStormMissions(plan).problems.some(p=>p.code==="duplicate_primary"),true);
  const contradiction={groups:desertStormMissionPlan(5).missions.map((mission,i)=>({id:i+1,mission:structuredClone(mission)}))};
  contradiction.groups[4].mission.followups.opening.target="refinery_2";
  assert.equal(validateDesertStormMissions(contradiction).problems.some(p=>p.code==="followup_contradicts_primary"),true);
});

test("rendu mobile : une cible principale en gras et la suite conditionnelle sur une ligne séparée",()=>{
  const members=Array.from({length:20},(_,i)=>member(i+1));
  const plan=buildDesertStormPlan(members,members.map(m=>m.lifecycle_key),{nowMs});
  const box={innerHTML:"",hidden:true,classList:{set:new Set(["hidden"]),toggle(c,v){v?this.set.add(c):this.set.delete(c)},contains(c){return this.set.has(c)}}};
  const result=renderDesertStormPlanInto(box,null,plan,{translate:(k,p)=>fr(k,p),escapeHtml:v=>String(v??"").replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`),
    missionLabel:(code,ctx)=>desertStormMissionLabel(code,{...ctx,translate:frLabel}),
    followupLabel:(f,ctx)=>desertStormFollowupLabel(f,{...ctx,translate:frLabel}),uncoveredText:()=>""});
  assert.equal(result.ok,true);
  assert.equal((box.innerHTML.match(/class="dsPrimary"/g)||[]).length,15);
  assert.equal((box.innerHTML.match(/class="dsFollowup"/g)||[]).length,1);
  assert.doesNotMatch(box.innerHTML,/Raffinerie de Pétrole 1 \+|Silo nucléaire \/ Groupe mobile/);
});

test("libellés de suite et de non-couverture complets dans les 22 langues",()=>{
  const langs=["fr","en-GB","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"];
  const english=translator("en-GB")("ds_followup",{primary:"P",target:"T"});
  for(const lang of langs){
    const t=translator(lang),text=t("ds_followup",{primary:"P",target:"T"}),missing=t("ds_uncovered",{targets:"X"});
    assert.ok(text.includes("P")&&text.includes("T")&&!/[{}]/.test(text),`${lang} follow-up`);
    assert.ok(missing.includes("X")&&!/[{}]/.test(missing),`${lang} uncovered`);
    if(!lang.startsWith("en"))assert.notEqual(text,english,`${lang} translated`);
  }
});

test("Canyon Storm : chaque participant a un seul rôle par phase",()=>{
  const members=Array.from({length:24},(_,i)=>({...member(i+1),canonical_member_key:`c${i+1}`}));
  const availability=members.map(m=>({canonical_member_key:m.canonical_member_key,name:m.name,event_type:"canyon_storm",status:"present",source:"player_declaration",updated_at:fresh}));
  for(const faction of ["instigators","scouts",null]){
    const plan=buildCanyonPlan(members,availability,{faction});
    assert.ok(plan.participants.length>0&&plan.participants.length<=20,`${faction} participants ${plan.participants.length}`);
    for(const phase of plan.phases){
      const keys=phase.assignments.map(a=>a.member_key);
      assert.equal(new Set(keys).size,keys.length,`${faction} ${phase.phase}: one role per participant`);
      assert.equal(phase.assignments.every(a=>typeof a.role==="string"&&a.role),true);
    }
  }
});

console.log(`PASS desert storm single objective: ${checks} checks`);
