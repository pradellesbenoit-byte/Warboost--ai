import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {buildPlayerAnalysis,buildScopedPlayerAdviceState} from "../api/advice.js";
import {buildGlobalDiagnostic} from "../lib/player-global-diagnostic.js";
import {adviceLanguage} from "../lib/advice-language.js";
import {makePlayerUpgradePlan,playerUpgradePlanViewState,upgradePlanJustification} from "../lib/player-upgrade-plan.js";
import {translator} from "../i18n.js";
import {GEAR_PROMOTION_REFERENCE,gearRoleForHero,gearRoleReference} from "../lib/gear-progression-reference.js";

// Synthetic reproduction of the reported capture: air squad 1, Lucius and
// Skyler at EX7 → EX10, with the Air community context appended to the reason.
const LANGS=["fr","en-GB","en-US","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"];
const names=["Carlie","Lucius","Morrison","DVA","Skyler"],now=new Date().toISOString();
const stale=new Date(Date.now()-40*86400000).toISOString();
function stateFor(at=now){
  return {player_id:"owner-1",diagnostic_squad_id:1,player:{name:"Joueur",hq_level:33,hq_level_source:"confirmed_scan",hq_level_confirmed_at:now},
    player_context:{objective:"balanced"},squads:Array.from({length:4},(_,i)=>({id:i+1,name:`Squad ${i+1}`,
      composition_source:"explicit_confirmation",composition_confirmed_at:now,last_confirmed_scan_at:now,
      confirmed_composition:[...names],power:40,updated_at:now,needs_rescan:false,
      heroes:names.map(name=>({name,level:150,stars:5,exclusive:7,gear:null,updated_at:at,
        field_updated_at:{level:at,stars:at,exclusive:at},field_source:{level:"confirmed_scan",stars:"confirmed_scan",exclusive:"confirmed_scan"}}))})),
    technology:{branches:{}},shop:{offers:[]},resources:{},drone:{}};
}
function analysisFor(state,locale){
  const scoped=buildScopedPlayerAdviceState(state,1,state.player_id);
  const analysis=buildPlayerAnalysis(scoped.state,locale,scoped.reviewContext);
  analysis.global_diagnostic=buildGlobalDiagnostic(scoped.state,analysis,locale);
  analysis.locale=adviceLanguage(locale);return analysis;
}
// Card renderer extracted from app.js with its real globals stubbed.
const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const start=app.indexOf("function upgradePlanGearReferenceHtml(");
const end=app.indexOf("function upgradePlanShoppingHtml(",start);
assert.ok(start>=0&&end>start,"actual gear and card renderers found");
const cardSource=app.slice(start,end);
function cardRenderer(locale){
  const context={state:stateFor(),GEAR_PROMOTION_REFERENCE,gearRoleForHero,gearRoleReference,t:translator(locale),lang:locale,locale,esc:v=>String(v??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`)};
  vm.createContext(context);vm.runInContext(`${cardSource};this.render=upgradePlanCardHtml;`,context);
  return context.render;
}
const lossless=(item,label)=>{
  assert.ok(item.why.startsWith(item.why_summary),`${label} summary is the start of the text`);
  assert.ok(item.why.endsWith(item.why_details),`${label} details are the end of the text`);
  assert.ok(item.why.length-item.why_summary.length-item.why_details.length<=1,`${label} nothing dropped`);
};
const ends=/[.!?。！？؟)»”"]$|[\u0E00-\u0E7F]$/u;
let checks=0;const test=(name,fn)=>{fn();checks++;console.log("PASS",name)};

test("les explications EX7 → EX10 ne sont plus tronquées en français (Lucius, Skyler)",()=>{
  const state=stateFor(),analysis=analysisFor(state,"fr");
  const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-1",locale:"fr"});
  assert.ok(plan,"plan generated");
  const view=playerUpgradePlanViewState(plan,{ownerId:"owner-1",squadId:1,state,locale:"fr"});
  // Ranking preserved: same order as the diagnostic priorities.
  assert.deepEqual(view.improvements.map(i=>i.title),analysis.global_diagnostic.priorities.slice(0,3).map(p=>p.title));
  for(const hero of ["Lucius","Skyler"]){
    const item=view.improvements.find(i=>i.title.includes(hero));assert.ok(item,hero);
    const source=analysis.global_diagnostic.priorities.find(p=>p.title.includes(hero));
    assert.equal(item.why,source.why.replace(/\s+/g," ").trim(),"full justification preserved");
    assert.doesNotMatch(item.why_summary,/comme\s*$/);assert.doesNotMatch(item.why_details,/comme\s*$/);
    assert.match(item.why_summary,ends);assert.match(item.why_details,ends);
    lossless(item,hero);
    assert.ok(item.why_summary.length<=240);
    assert.match(item.why_details,new RegExp(`mentionnent ${hero} comme une option de progression pertinente\\.`));
    assert.equal(item.current_label,"EX7");assert.equal(item.next_target,"EX10");
    const html=cardRenderer("fr")(item,1,view.blocks_purchases,"Escouade 1");
    assert.match(html,/Niveau vérifié : EX7 · Prochain palier : EX10/);
    assert.match(html,/<details class="upgradePlanDetails"><summary>Détails<\/summary>/);
    assert.doesNotMatch(html,/comme <\/p>|comme<\/p>/);
    assert.doesNotMatch(html,/upgradePlanFreshness/,"fresh data shows no stale warning");
  }
});

test("les 23 locales du plan joueur produisent des textes complets et des cartes concises",()=>{
  for(const locale of LANGS){
    const state=stateFor(),analysis=analysisFor(state,locale);
    const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-1",locale});
    assert.ok(plan,`${locale} plan`);
    const view=playerUpgradePlanViewState(plan,{ownerId:"owner-1",squadId:1,state,locale});
    assert.equal(view.language_mismatch,undefined,`${locale} language`);
    assert.equal(view.improvements.length,3,locale);
    const render=cardRenderer(locale);
    for(const [index,item] of view.improvements.entries()){
      const source=analysis.global_diagnostic.priorities[index];
      assert.equal(item.why,source.why.replace(/\s+/g," ").trim(),`${locale} why intact`);
      assert.equal(item.action,source.action.replace(/\s+/g," ").trim(),`${locale} action intact`);
      lossless(item,locale);
      assert.match(item.why_summary,ends,`${locale} summary ends on a sentence: ${item.why_summary}`);
      if(item.why_details)assert.match(item.why_details,ends,`${locale} details end on a sentence`);
      const html=render(item,index,view.blocks_purchases,"S1");
      assert.ok(html.includes(translator(locale)("upgrade_plan_verified",{current:"EX7"})),`${locale} verified level`);
      assert.doesNotMatch(html,/\{[a-z_]+\}/,`${locale} no raw placeholder`);
    }
  }
});

test("données anciennes : champ signalé, rescan indiqué, aucun achat affirmatif",()=>{
  const state=stateFor(stale),analysis=analysisFor(state,"fr");
  const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-1",locale:"fr"});
  assert.ok(plan);
  const view=playerUpgradePlanViewState(plan,{ownerId:"owner-1",squadId:1,state,locale:"fr"});
  assert.equal(view.blocks_purchases,true);
  for(const item of view.improvements){
    assert.equal(item.blocks_paid,true);
    const html=cardRenderer("fr")(item,0,view.blocks_purchases,"Escouade 1");
    assert.match(html,/upgradePlanFreshness/);assert.match(html,/rescanne Escouade 1 avant toute dépense/);
    assert.match(item.action,/^Actualiser les données /,"stale action starts with a refresh request before any spending");
  }
  const unknown=structuredClone(view.improvements[0]);unknown.data_freshness_status="unknown";unknown.source_updated_at=null;
  assert.match(cardRenderer("fr")(unknown,0,true,"Escouade 1"),/Date de scan inconnue : rescanne Escouade 1/);
});

test("le découpage ne produit jamais de fragment, même sur un texte long ou sans ponctuation",()=>{
  const long=`${"Phrase complète numéro un. ".repeat(20)}Dernière phrase.`;
  const parts=upgradePlanJustification(long,"fr");
  assert.equal(`${parts.summary} ${parts.details}`.trim(),long.trim());
  assert.match(parts.summary,/\.$/);
  const single="Une seule phrase très longue ".repeat(20).trim();
  assert.equal(upgradePlanJustification(single,"fr").summary,single,"one sentence is never cut");
  assert.deepEqual(upgradePlanJustification("","fr"),{summary:"",details:""});
});

console.log(`PASS upgrade plan text: ${checks} checks`);
