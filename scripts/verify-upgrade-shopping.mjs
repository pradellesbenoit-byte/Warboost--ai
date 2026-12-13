import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {buildPlayerAnalysis} from "../api/advice.js";
import {buildGlobalDiagnostic,actionableTechnologyPriority} from "../lib/player-global-diagnostic.js";
import {makePlayerUpgradePlan,playerUpgradePlanViewState} from "../lib/player-upgrade-plan.js";
import {resourceAcquisitionForPriority} from "../lib/resource-acquisition.js";
import {GEAR_PROMOTION_REFERENCE,gearRoleForHero,gearRoleReference} from "../lib/gear-progression-reference.js";
import {translator} from "../i18n.js";

const at=new Date().toISOString();
const names=["Carlie","Lucius","Morrison","DVA","Skyler"];
function fixture(){
  return {player_id:"owner-a",diagnostic_squad_id:1,player:{hq_level:33},
    squads:[{id:1,name:"Aircraft",composition_source:"explicit_confirmation",
      composition_confirmed_at:at,last_confirmed_scan_at:at,confirmed_composition:names,
      heroes:names.map((name,index)=>({name,level:150,stars:5,rarity:"UR",power:null,
        exclusive:name==="Lucius"?7:index===4?5:10,gear:"Lv.40",
        updated_at:at,field_updated_at:{level:at,stars:at,exclusive:at,gear:at},
        field_source:{level:"confirmed_scan",stars:"confirmed_scan",exclusive:"confirmed_scan",gear:"confirmed_scan"}}))}],
    technology:{branches:{siege_to_seize:{name:"Siège et conquête",state:"percent",percent:0,
      confirmed:true,updated_at:at}}},
    resources:{},shop:{offers:[]}};
}
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
function renderer(state,language){
  const start=app.indexOf("function upgradePlanGearReferenceHtml(");
  const end=app.indexOf("function renderPlayerUpgradePlan(",start);
  const escape=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const context=vm.createContext({state,t:translator(language),esc:escape,resourceAcquisitionForPriority,
    GEAR_PROMOTION_REFERENCE,gearRoleForHero,gearRoleReference,lang:language,locale:language});
  vm.runInContext(app.slice(start,end),context);
  return context;
}
for(const language of ["fr","en-GB"]){
  test(`${language}: 0% is preserved but is not a technology-first priority; EX milestones survive`,()=>{
    const state=fixture(),analysis=buildPlayerAnalysis(state,language);
    assert.notEqual(analysis.priorities[0]?.kind,"technology");
    assert.ok(analysis.priorities.some(row=>row.kind==="exclusive"&&row.next_target));
    assert.equal(state.technology.branches.siege_to_seize.percent,0);
    for(const row of analysis.priorities.filter(row=>row.kind==="exclusive"))
      assert.ok(!new RegExp(`${row.hero}.*(?:derrière|behind).*${row.hero}`,"i").test(row.action));
    assert.throws(()=>buildGlobalDiagnostic(state,{...analysis,priorities:[
      {kind:"technology",target:"Siège et conquête",hero:"Siège et conquête",current:0,
        technology_evidence:"named_reviewed_branch",action:"Invest if marginal return",title:"Technology"},
      ...analysis.priorities]},language),error=>error.code==="translation_unavailable");
    const diagnostic=buildGlobalDiagnostic(state,analysis,language);
    assert.ok(diagnostic.priorities.every(row=>!row.domain.startsWith("technology")));
    assert.equal(analysis.priorities.some(row=>row.presentation?.hero==="Siège et conquête"),false);
  });
  test(`${language}: no shop scan still renders a visible, non-live resource and relevant stores`,()=>{
    const state=fixture(),analysis=buildPlayerAnalysis(state,language);
    analysis.global_diagnostic=buildGlobalDiagnostic(state,analysis,language);
    const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-a",locale:language,
      acquisitionForPriority:p=>resourceAcquisitionForPriority(p,analysis,state)});
    assert.ok(plan);
    const view=playerUpgradePlanViewState(plan,{state,ownerId:"owner-a",locale:language});
    const html=renderer(state,language).upgradePlanShoppingHtml(view);
    assert.match(html,language==="fr"?/Quoi acheter dans Last War/:/What to buy in Last War/);
    assert.match(html,language==="fr"?/Fragments universels d’arme exclusive/:/Universal exclusive-weapon shards/);
    assert.match(html,language==="fr"?/Campagne/:/Campaign Store/);
    assert.match(html,language==="fr"?/Honneur/:/Honor Store/);
    assert.match(html,language==="fr"?/pas des offres en direct/:/not live offers/);
    assert.doesNotMatch(html,/€|17[.,]00|2000|70 fragments|Acheter maintenant|Buy now|acq_resource_|upgrade_plan_store_/);
    assert.ok(html.indexOf(translator(language)("upgrade_plan_free_first"))<html.indexOf(translator(language)("upgrade_plan_paid_optional")));
  });
}
test("a real costed technology node remains eligible, unlike a bare 0% branch",()=>{
  assert.equal(actionableTechnologyPriority({kind:"technology",current:0}),false);
  const node={kind:"technology",technology_evidence:"confirmed_node_cost",cost_confirmed:true,
    next_target:"2",source_updated_at:at,title:translator("fr")("scan_technology"),action:"2"};
  assert.equal(actionableTechnologyPriority(node),true);
  assert.equal(buildGlobalDiagnostic(fixture(),{priorities:[node]}).priorities[0].domain,"technology");
});
test("legacy v2 technology hero pollution is removed in view and renderer",()=>{
  const state=fixture(),analysis=buildPlayerAnalysis(state,"fr");
  analysis.global_diagnostic={priorities:[{domain:"technology",title:"Siège et conquête",action:"Vérifier le prochain nœud"}]};
  analysis.priorities=[{kind:"technology",target:"Siège et conquête",hero:"Siège et conquête"}];
  const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-a",locale:"fr"});
  assert.equal(plan.improvements[0].hero,"");
  plan.improvements[0].hero="Siège et conquête"; // Old v2 snapshot.
  const view=playerUpgradePlanViewState(plan,{ownerId:"owner-a",state,locale:"fr"});
  assert.equal(view.improvements[0].hero,"");
  assert.doesNotMatch(renderer(state,"fr").upgradePlanCardHtml(plan.improvements[0],0,false),/Héros/);
});
test("stale and conflicting plans stay readable as discovery only; prices and paid offers are absent",()=>{
  const state=fixture(),analysis=buildPlayerAnalysis(state,"fr");
  analysis.global_diagnostic=buildGlobalDiagnostic(state,analysis,"fr");
  const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-a",locale:"fr"});
  for(const item of plan.improvements){item.source_updated_at="2020-01-01";item.blocks_paid=false;item.data_freshness_status="fresh";}
  state.squads[0].composition_conflict={status:"needs_verification"};
  const view=playerUpgradePlanViewState(plan,{ownerId:"owner-a",state,locale:"fr"});
  assert.equal(view.blocks_purchases,true);assert.equal(view.active_conflict,true);
  const html=renderer(state,"fr").upgradePlanShoppingHtml(view);
  assert.match(html,/découverte uniquement/);assert.match(html,/Campagne/);
  assert.doesNotMatch(html,/Acheter maintenant|€|Buy now/);
});
test("locked EX never suggests universal fragments; UR and EXP expose only relevant candidate stores",()=>{
  const state=fixture(),render=renderer(state,"en-GB");
  const locked=render.upgradePlanShoppingHtml({blocks_purchases:true,improvements:[
    {kind:"exclusive",hero:"Lucius",current_label:"EX0",title:"Lucius",action:"Confirm unlock"}]});
  assert.match(locked,/not confirmed as unlocked/);assert.doesNotMatch(locked,/Universal exclusive/);
  const stars=render.upgradePlanShoppingHtml({blocks_purchases:false,improvements:[
    {kind:"stars",hero:"Lucius",title:"Stars",action:"Improve stars"}]});
  for(const name of ["Alliance Store","Honor Store","VIP Store","Campaign Store"])assert.ok(stars.includes(name));
  const level=render.upgradePlanShoppingHtml({blocks_purchases:false,improvements:[
    {kind:"level",hero:"Lucius",title:"Level",action:"Improve level"}]});
  assert.match(level,/Hero EXP chests/);assert.doesNotMatch(level,/Look for[^<]*Alliance Store/);
});
test("rendering escapes untrusted plan content and keeps shopping outside accordions immediately after cards",()=>{
  const context=renderer(fixture(),"fr"),payload='<img src=x onerror="alert(1)">';
  const html=context.upgradePlanShoppingHtml({blocks_purchases:true,improvements:[
    {kind:"level",hero:payload,title:payload,action:payload}]});
  assert.doesNotMatch(html,/<img|<script/);assert.match(html,/&lt;img/);
  assert.match(app,/<div class="upgradePlanCards">\$\{cards\}<\/div>\$\{upgradePlanShoppingHtml\(view\)\}/);
  assert.doesNotMatch(html,/<details|hidden/);
});
