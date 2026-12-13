import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {readFile} from "node:fs/promises";
import {
  confirmedUpgradePlanComposition,hasCurrentUpgradePlanConflict,makePlayerUpgradePlan,
  playerUpgradePlanContextSignature,playerUpgradePlanViewState,readPlayerUpgradePlan,
  recordConfirmedUpgradeScan,snoozeUpgradeReminder,upgradeReminderForSquad,writePlayerUpgradePlan
} from "../lib/player-upgrade-plan.js";
import {translator} from "../i18n.js";
import {GEAR_PROMOTION_REFERENCE,gearRoleForHero} from "../lib/gear-progression-reference.js";

const DAY=24*60*60*1000,now=Date.now(),recent=new Date(now-DAY).toISOString();
const lineups=[
  ["Murphy","Kimberly","Williams","Marshall","Stetmann"],
  ["DVA","Lucius","Carlie","Morrison","Schuyler"],
  ["Adam","McGregor","Tesla","Fiona","Swift"],
  ["Mason","Violet","Scarlett","Monica","Richard"]
];
class MemoryStorage{
  values=new Map();
  getItem(key){return this.values.has(key)?this.values.get(key):null}
  setItem(key,value){this.values.set(key,String(value))}
  removeItem(key){this.values.delete(key)}
}
let checks=0;
function test(name,fn){fn();checks++;console.log("PASS",name)}
function stateFor(id,owner="owner-A",names=lineups[id-1],scanAt=recent){
  const squads=Array.from({length:4},(_,index)=>({id:index+1,name:`Squad ${index+1}`,heroes:[]}));
  squads[id-1]={
    id,name:`Squad ${id}`,composition_confirmed_at:scanAt,last_confirmed_scan_at:scanAt,
    confirmed_composition:[...names],composition_conflict:null,composition_changed_at:null,
    heroes:names.map((name,index)=>({name,level:index===0?0:150,stars:4,power:null,exclusive:null,gear:null,
      updated_at:scanAt,field_updated_at:{level:scanAt,stars:scanAt},field_source:{level:"confirmed_scan",stars:"confirmed_scan"}}))
  };
  return {player_id:owner,diagnostic_squad_id:id,squads,player:{hq_level:33,hq_level_source:"confirmed_scan"},
    player_context:{objective:"balanced"},technology:{branches:{tank:{name:"Tank",state:"percent",percent:0,updated_at:recent}}},
    drone:{level:20,components:[],skill_chips:[]},shop:{offers:[],updated_at:recent},resources:{updated_at:recent}};
}
function analysisFor(id,{stale=false,conflict=false}={}){
  const source={kind:"level",hero:lineups[id-1][0],target:lineups[id-1][0],current:0,current_label:"Lv.0",
    next_target:"Lv.10",resource_family:"hero_xp",source_updated_at:stale?new Date(now-14*DAY).toISOString():recent,
    data_freshness:{status:stale?"stale":"fresh",blocks_paid:stale}};
  return {
    focus_squad:id,generated_at:new Date(now).toISOString(),composition:{complete:true,main_type:"Tank"},
    squad_review:{active_conflict:conflict,stale_composition:false},
    priorities:[source],
    global_diagnostic:{priorities:[{domain:`hero:${lineups[id-1][0].toLowerCase()}:level`,
      title:`Level · ${lineups[id-1][0]}`,action:`Improve ${lineups[id-1][0]}`,why:"Confirmed next priority."}]},
    technology_advice:{status:"ready",main:{key:"tank",name:"Tank research",state:"percent",percent:0}},
  };
}
const acquisition=()=>({known:true,resourceFamily:"hero_xp",focus:"Hero",options:[
  {type:"internal",item:"Hero EXP chest",store:"Campaign Store",observed:true,referenceDate:recent,referenceSource:"dated catalog"},
  {type:"internal",item:"Unverified offer",store:"Alliance Store",observed:false},
  {type:"paid",item:"Paid pack",store:"Shop",observed:true,referenceDate:recent}
]});

test("les quatre escouades ont chacune un plan séparé et consultable après rechargement J+1",()=>{
  const storage=new MemoryStorage();
  for(let id=1;id<=4;id++){
    const state=stateFor(id),analysis=analysisFor(id),signature=playerUpgradePlanContextSignature(state,id);
    const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-A",locale:"fr",acquisitionForPriority:acquisition});
    assert.ok(plan);assert.equal(plan.squad_id,id);assert.equal(plan.improvements.length,1);
    assert.ok(writePlayerUpgradePlan(storage,"owner-A",id,plan));
    const restored=readPlayerUpgradePlan(storage,"owner-A",id);
    assert.ok(restored);assert.equal(restored.squad_id,id);
    const view=playerUpgradePlanViewState(restored,{ownerId:"owner-A",squadId:id,state:structuredClone(state),
      signature,locale:"fr",now:now+DAY});
    assert.equal(view.visible,true);assert.equal(view.historical,false);assert.equal(view.blocks_purchases,false);
    assert.equal(view.technology.branch.percent,0);
  }
  assert.equal(storage.values.size,4);
});

test("la sélection d’une escouade ne mélange pas les signatures des autres escouades",()=>{
  const first=stateFor(1),other=stateFor(2);
  other.squads[0]=structuredClone(first.squads[0]);
  other.squads[1].heroes[0].level=999;
  assert.equal(playerUpgradePlanContextSignature(first,1),playerUpgradePlanContextSignature(other,1));
  assert.notEqual(playerUpgradePlanContextSignature(first,2),playerUpgradePlanContextSignature(stateFor(2),2));
});

test("plans et rappels sont isolés entre propriétaires",()=>{
  const storage=new MemoryStorage(),state=stateFor(1),plan=makePlayerUpgradePlan({
    analysis:analysisFor(1),state,ownerId:"owner-A",acquisitionForPriority:acquisition
  });
  writePlayerUpgradePlan(storage,"owner-A",1,plan);
  assert.ok(readPlayerUpgradePlan(storage,"owner-A",1));
  assert.equal(readPlayerUpgradePlan(storage,"owner-B",1),null);
  assert.equal(upgradeReminderForSquad(storage,"owner-B",1,{...state,player_id:"owner-B"},now-DAY).visible,false);
});

test("un conflit réel garde le plan lisible mais bloque les achats; un ancien historique seul ne suffit pas",()=>{
  const storage=new MemoryStorage(),state=stateFor(1),plan=makePlayerUpgradePlan({
    analysis:analysisFor(1),state,ownerId:"owner-A",acquisitionForPriority:acquisition
  });
  writePlayerUpgradePlan(storage,"owner-A",1,plan);
  const conflict=structuredClone(state);
  conflict.squads[0].composition_conflict={status:"needs_verification",heroes:[{slot:1,expected:"Murphy",observed:"DVA"}]};
  assert.equal(hasCurrentUpgradePlanConflict(conflict,1),true);
  const conflictView=playerUpgradePlanViewState(plan,{ownerId:"owner-A",squadId:1,state:conflict,
    signature:playerUpgradePlanContextSignature(conflict,1),locale:"en"});
  assert.equal(conflictView.visible,true);assert.equal(conflictView.active_conflict,true);assert.equal(conflictView.blocks_purchases,true);
  const history=structuredClone(state);
  history.squads[0].composition_conflict={identity_history:[{status:"resolved"}],scan_evidence:[{reviewed_at:recent}]};
  history.squads[0].needs_rescan=true;
  assert.equal(hasCurrentUpgradePlanConflict(history,1),false);
});

test("un scan incomplet ou une composition changée n’efface pas le plan et désactive les achats",()=>{
  const storage=new MemoryStorage(),state=stateFor(1),plan=makePlayerUpgradePlan({
    analysis:analysisFor(1),state,ownerId:"owner-A",acquisitionForPriority:acquisition
  });
  writePlayerUpgradePlan(storage,"owner-A",1,plan);
  const changed=stateFor(1,"owner-A",["DVA","Kimberly","Williams","Marshall","Stetmann"],new Date(now).toISOString());
  const view=playerUpgradePlanViewState(readPlayerUpgradePlan(storage,"owner-A",1),{
    ownerId:"owner-A",squadId:1,state:changed,signature:playerUpgradePlanContextSignature(changed,1),locale:"en"
  });
  assert.equal(view.visible,true);assert.equal(view.composition_changed,true);assert.equal(view.blocks_purchases,true);
  assert.equal(readPlayerUpgradePlan(storage,"owner-A",1).improvements[0].title,plan.improvements[0].title);
  const oldTechnology=stateFor(1);
  oldTechnology.technology.branches.tank.updated_at=new Date(now-14*DAY).toISOString();
  oldTechnology.technology.updated_at=oldTechnology.technology.branches.tank.updated_at;
  const oldTechnologySignature=playerUpgradePlanContextSignature(oldTechnology,1);
  const oldTechnologyView=playerUpgradePlanViewState(plan,{ownerId:"owner-A",squadId:1,state:oldTechnology,
    signature:oldTechnologySignature,locale:"en"});
  assert.equal(oldTechnologyView.stale_technology,true);
  assert.equal(oldTechnologyView.blocks_purchases,true);
});

test("les doublons créent un conflit actuel et une branche inconnue ne devient pas 0 %",()=>{
  const state=stateFor(1),duplicate=structuredClone(state);
  duplicate.squads[0].confirmed_composition[4]=duplicate.squads[0].confirmed_composition[0];
  assert.equal(hasCurrentUpgradePlanConflict(duplicate,1),true);
  assert.equal(hasCurrentUpgradePlanConflict({...state,squads:[]},1),false);
  const analysis=analysisFor(1);analysis.technology_advice.main.percent=null;
  const plan=makePlayerUpgradePlan({analysis,state,ownerId:"owner-A",acquisitionForPriority:acquisition});
  assert.equal(plan.technology.branch.percent,null);
});

test("les pistes boutique non live restent visibles sans prix ni packs payants",()=>{
  const state=stateFor(1),plan=makePlayerUpgradePlan({analysis:analysisFor(1),state,ownerId:"owner-A",acquisitionForPriority:acquisition});
  assert.equal(plan.improvements[0].shop.options.length,2);
  assert.equal(plan.improvements[0].shop.options[0].item,"Hero EXP chest");
  assert.equal(JSON.stringify(plan).includes("Paid pack"),false);
  assert.equal(JSON.stringify(plan).includes('"amount"'),false);
  assert.equal(plan.improvements[0].shop.options.every(option=>option.live===false),true);
  const restored=playerUpgradePlanViewState(plan,{ownerId:"owner-A",squadId:1,state});
  assert.equal(restored.improvements[0].shop.options.length,2,"saved v2 references survive normalization");
  assert.match(plan.composition_key,/^[a-f0-9]{16}$/);
  assert.equal(JSON.stringify(plan).includes(lineups[0].join("|")),false,"composition is represented by a fingerprint, not a saved roster");
});

test("un plan ne se génère pas sur une identité incomplète, un conflit ou des données de priorité périmées",()=>{
  const state=stateFor(1);
  const partial=structuredClone(state);partial.squads[0].confirmed_composition.pop();
  assert.equal(confirmedUpgradePlanComposition(partial,1),null);
  assert.equal(makePlayerUpgradePlan({analysis:analysisFor(1),state:partial,ownerId:"owner-A"}),null);
  assert.equal(makePlayerUpgradePlan({analysis:analysisFor(1,{conflict:true}),state,ownerId:"owner-A"}),null);
  assert.equal(makePlayerUpgradePlan({analysis:analysisFor(1,{stale:true}),state,ownerId:"owner-A"}).improvements[0].blocks_paid,true);
  const noEvidence=analysisFor(1);noEvidence.priorities[0].source_updated_at=null;noEvidence.priorities[0].data_freshness=null;
  const unknownPlan=makePlayerUpgradePlan({analysis:noEvidence,state,ownerId:"owner-A"});
  assert.equal(unknownPlan.improvements[0].data_freshness_status,"unknown");
  assert.equal(unknownPlan.improvements[0].blocks_paid,true);
});

test("rappel J+7, report de 3 jours persistant et réinitialisation seulement après scan confirmé",()=>{
  const storage=new MemoryStorage(),state=stateFor(3,"owner-A",lineups[2],new Date(now-6*DAY).toISOString());
  const unscanned=structuredClone(state);delete unscanned.squads[2].last_confirmed_scan_at;
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,unscanned,now+30*DAY).visible,false);
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,state,now).visible,false);
  state.squads[2].last_confirmed_scan_at=new Date(now-7*DAY).toISOString();
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,state,now).visible,true);
  assert.equal(snoozeUpgradeReminder(storage,"owner-A",3,now),true);
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,state,now+2*DAY).visible,false);
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,state,now+3*DAY).visible,true);
  assert.equal(snoozeUpgradeReminder(storage,"owner-A",3,now+3*DAY),true);
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,state,now+4*DAY).visible,false);
  assert.equal(recordConfirmedUpgradeScan(storage,"owner-A",3,new Date(now+4*DAY).toISOString()),true);
  state.squads[2].last_confirmed_scan_at=new Date(now+4*DAY).toISOString();
  assert.equal(upgradeReminderForSquad(storage,"owner-A",3,state,now+4*DAY).visible,false);
});

test("les actions UI ciblent le sélecteur, le stockage par escouade et les deux boutons de rappel",async()=>{
  const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
  const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
  assert.match(app,/from "\.\/lib\/player-upgrade-plan\.js\?v=upgrade-plan-r1"/);
  assert.match(app,/playerUpgradeSquadSelect[\s\S]*?state\.diagnostic_squad_id=id/);
  assert.match(app,/makePlayerUpgradePlan\(/);
  assert.match(app,/writePlayerUpgradePlan\(localStorage,owner,selected,plan\)/);
  assert.match(app,/readPlayerUpgradePlan\(localStorage,owner,id\)/);
  assert.match(app,/data-upgrade-reminder-scan/);
  assert.match(app,/openQuickScan\(`squad\$\{id\}`\)/);
  assert.match(app,/data-upgrade-reminder-snooze/);
  assert.match(app,/snoozeUpgradeReminder\(localStorage,owner,id\)/);
  assert.match(app,/recordConfirmedUpgradeScan\(localStorage/);
  assert.match(html,/id="playerUpgradeSquadSelect"/);
  assert.match(html,/id="playerUpgradePlan"/);
});

test("les libellés français, anglais et espagnols restent dans la langue sélectionnée",()=>{
  assert.equal(translator("fr")("upgrade_plan_title"),"Mon plan d’évolution");
  assert.equal(translator("en-GB")("upgrade_plan_title"),"My upgrade plan");
  assert.equal(translator("fr")("upgrade_plan_squad_4"),"Escouade 4");
  assert.match(translator("es")("upgrade_plan_reminder"),/escaneo confirmado/);
  assert.doesNotMatch(translator("es")("upgrade_plan_reminder"),/last confirmed scan/);
  assert.match(translator("fr")("upgrade_plan_reminder"),/dernier scan confirmé/);
});

test("les coûts d’armement restent une référence datée, par pièce, avec rôles prudents et coûts de niveau disputés omis",()=>{
  assert.equal(GEAR_PROMOTION_REFERENCE.star_costs.length,5);
  assert.deepEqual(GEAR_PROMOTION_REFERENCE.star_costs.map(row=>row.gold_m),[93.6,121.6,150,178,206]);
  assert.equal(GEAR_PROMOTION_REFERENCE.star_costs[4].blueprint_kind,"Mythic");
  assert.equal(GEAR_PROMOTION_REFERENCE.unit,"one Legendary gear piece");
  assert.equal(gearRoleForHero("Kimberly"),"damage");
  assert.equal(gearRoleForHero("Williams"),"frontline");
  assert.equal(gearRoleForHero("Marshall"),"support");
  assert.equal(gearRoleForHero("Unknown hero"),"unknown");
  const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
  assert.match(app,/upgradePlanGearReferenceHtml/);
  assert.match(app,/GEAR_PROMOTION_REFERENCE\.star_costs/);
  for(const locale of ["fr","en-GB","en-US","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"])
    assert.notEqual(translator(locale)("upgrade_plan_gear_reference"),"upgrade_plan_gear_reference");
});

console.log(`PASS player upgrade plan: ${checks} checks`);
