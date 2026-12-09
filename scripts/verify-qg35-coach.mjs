import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createEndgameCoachReport,deriveEndgameCoachHomeState,hasEndgameCoachProAccess} from "../lib/endgame-coach.js";
import {LANGUAGES,translator} from "../i18n.js";
import {stampConfirmedRecord} from "../lib/field-freshness.js";
import {endgameCoachCopy} from "../lib/endgame-coach-copy.js";

const namesByType={
  aircraft:["Ambolt","Cage","Carlie","DVA","Lucius"],
  tank:["Farhad","Gump","Kimberly","Loki","Marshall"],
  missile:["Adam","Braz","Elsa","Fiona","Kane"]
};

function makeState(type="aircraft",{complete=false,levels=[175,175,175,175,120]}={}){
  const names=namesByType[type];
  const heroes=names.map((name,index)=>({
    name,level:levels[index]??175,stars:5,gear:complete?{weapon:2,armor:2}:null,
    skills:complete?{one:10,two:10}:null,awakening:complete?{level:1}:null,
    combat_role:index<2?"frontline":"dps"
  }));
  const state={
    version:"2.5.32",
    player:{name:"Test",hq_level:35,hq_level_source:"manual_profile",hq_level_confirmed_at:"2026-11-27T12:00:00Z"},
    squads:[{id:1,composition_source:"explicit_confirmation",composition_confirmed_at:"2026-09-25T10:00:00.000Z",confirmed_composition:[...names],heroes}],
    hero_profiles:[],
    exclusive_weapons:complete?names.map((hero_name,index)=>({hero_name,level:index+1,power:1000,updated_at:"2026-09-25T10:00:00.000Z"})):[],
    drone:complete?{level:180,power_m:25,components:{core:4},chips:{one:3}}:{level:null,power_m:null},
    technology:complete?{
      type_mastery_pct:60,hero_tech_pct:70,siege_to_seize_pct:80,
      defensive_fortification_pct:90,tactical_weapon_pct:50,
      mastery_by_type:{[type]:60}
    }:{type_mastery_pct:null,hero_tech_pct:null,siege_to_seize_pct:null,defensive_fortification_pct:null,tactical_weapon_pct:null},
    season:complete?{name:"S6",number:6,day:12,total_days:30,profession:"Engineer",progress_pct:40,resistance:20,focus:"tech",lifecycle:"active",awakening_swap:"confirmed"}:{},
    shop:{currency:"medals",currency_balance:99999,offers:[{name:"Crystal",price:1}]}
  };
  if(complete){
    state.endgame={
      armament_institute_t11:{unlocked:true},
      decorations:{one:{level:5,effect:"confirmed"}},
      overlord:{level:12,effect:"confirmed"},
      rare_resources:[{
        name:"Crystal",stock:120,usage_known:true,current_use:true,
        next_use:{cost:100,expected_gain:500,gain_source:"confirmed account screen"}
      }],
      technology_route:{type,next_research:"Recorded node",source:"confirmed technology screen"},
      before_after:{metric:"Formation size",unit:"members",before:100,after:120,source:"confirmed account comparison"}
    };
  }
  return stampConfirmedRecord(state,{at:"2026-11-27T12:00:00Z"});
}

const unknown=createEndgameCoachReport({player:{hq_level:null}});
assert.equal(unknown.eligibility.status,"unknown");
assert.equal(unknown.eligibility.eligible,false);
assert.deepEqual(unknown.top_priorities,[]);
assert.deepEqual(deriveEndgameCoachHomeState(unknown,{privateVisible:true}),{visible:true,state:"unknown",active:false,showProfileScan:true});
assert.equal(deriveEndgameCoachHomeState(unknown,{privateVisible:false}).visible,false);
const unconfirmed=createEndgameCoachReport({player:{hq_level:35}});
assert.equal(unconfirmed.eligibility.status,"unknown","An unconfirmed HQ number must not activate HQ-specific recommendations.");
assert.equal(unconfirmed.hq_progression.current_hero_cap,null);
assert.deepEqual(unconfirmed.top_priorities,[]);

const below=createEndgameCoachReport({player:{hq_level:34,hq_level_source:"manual_profile",hq_level_confirmed_at:"2026-11-27T12:00:00Z"},exclusive_weapons:[{hero_name:"DVA",level:9}]});
assert.equal(below.eligibility.status,"below_threshold");
assert.equal(below.eligibility.eligible,false);
assert.deepEqual(below.top_priorities,[]);
assert.deepEqual(deriveEndgameCoachHomeState(below,{privateVisible:true}),{visible:true,state:"locked",active:false,showProfileScan:false});

const threshold=createEndgameCoachReport({player:{hq_level:35,hq_level_source:"manual_profile",hq_level_confirmed_at:"2026-11-27T12:00:00Z"}});
assert.equal(threshold.eligibility.eligible,true);
assert.equal(threshold.top_priorities.length,3);
assert.equal(new Set(threshold.top_priorities.map(item=>item.action_key)).size,3);
assert.equal(threshold.next_capture.scan_type,"squad1","The next useful capture should start with the formation.");
assert.equal(threshold.seven_day_plan.length,7,"A seven-day plan should be shown only when it has three actual priorities.");
assert.deepEqual(deriveEndgameCoachHomeState(threshold,{privateVisible:true}),{visible:true,state:"eligible",active:true,showProfileScan:false});

for(const type of Object.keys(namesByType)){
  const typed=createEndgameCoachReport(makeState(type));
  assert.equal(typed.squad1.main_type,type,`Squad 1 should identify ${type}`);
  assert.equal(typed.technology_route.main_type,type);
}

const incomplete=makeState("aircraft");
const before=JSON.stringify(incomplete);
const incompleteReport=createEndgameCoachReport(incomplete);
assert.equal(JSON.stringify(incomplete),before,"The report must not mutate player state.");
assert.equal(incompleteReport.top_priorities.length,3);
assert.equal(incompleteReport.next_capture.scan_type,"drone","A confirmed formation is not rescanned for optional or missing secondary fields.");
assert.equal(incompleteReport.resources.length,0,"Shop currency and offers are not player rare-resource stock.");
assert.equal(incompleteReport.missing_data.some(item=>item.id==="rare_resources"),true);
assert.equal(incompleteReport.before_after.available,false);
assert.equal(incompleteReport.technology_route.next_research,null);
assert.equal(incompleteReport.confidence.band,"low");
assert.ok(incompleteReport.top_priorities.some(item=>item.action_key==="qg35_action_scan_technology"));

const duplicate=makeState("aircraft");
duplicate.squads[0].confirmed_composition[4]="Carlie";
duplicate.squads[0].heroes[4].name="Carlie";
const duplicateReport=createEndgameCoachReport(duplicate);
assert.equal(duplicateReport.squad1.identity_review_required,true);
assert.equal(duplicateReport.squad1.main_type,null,"Duplicate hero slots must not distort troop-type inference.");
assert.ok(duplicateReport.missing_data.some(item=>item.id==="squad1_identity_review"));
assert.ok(duplicateReport.top_priorities.some(item=>item.action_key==="qg35_action_review_composition"));

const complete=makeState("aircraft",{complete:true});
const completeReport=createEndgameCoachReport(complete);
assert.equal(completeReport.confidence.score,100,"Complete explicit coverage should produce full confidence.");
assert.equal(completeReport.squad1.main_type,"aircraft");
assert.equal(completeReport.technology_route.mastery_type_confirmed,true);
assert.equal(completeReport.technology_route.next_research.name,"Recorded node");
assert.equal(completeReport.resources[0].recommendation,"UTILISER");
assert.equal(completeReport.before_after.available,true);
assert.equal(completeReport.before_after.after,120);
assert.equal(completeReport.before_after.metric,"Formation size");
assert.equal(completeReport.missing_data.length,0);
assert.ok(completeReport.seven_day_plan.length<7,"A partial priority set must not be padded into a seven-day plan.");

const equalProgression=makeState("aircraft",{complete:true,levels:[175,175,175,175,175]});
equalProgression.exclusive_weapons=namesByType.aircraft.map(hero_name=>({hero_name,level:5,power:1000,source:"confirmed_scan",updated_at:"2026-11-27T12:00:00Z"}));
const noActionReport=createEndgameCoachReport(equalProgression);
assert.deepEqual(noActionReport.top_priorities,[],"Confirmed, even progression must not receive generic filler priorities.");
assert.equal(noActionReport.bottleneck,null);
assert.equal(noActionReport.next_capture,null);
assert.equal(noActionReport.seven_day_plan.length,0);

const modulesOnly=makeState("aircraft",{complete:true,levels:[175,175,175,175,175]});
delete modulesOnly.drone.components;
delete modulesOnly.drone.chips;
modulesOnly.exclusive_weapons=namesByType.aircraft.map(hero_name=>({hero_name,level:5,power:1000,source:"confirmed_scan",updated_at:"2026-11-27T12:00:00Z"}));
const modulesOnlyReport=createEndgameCoachReport(modulesOnly);
assert.ok(modulesOnlyReport.missing_data.some(item=>item.id==="drone_modules"));
assert.equal(modulesOnlyReport.next_capture,null,"A drone scan must not be recommended when only unsupported module fields are missing.");
assert.equal(completeReport.hq_progression.current_hero_cap,175,"HQ35 uses the sourced level cap without changing stored hero values.");

const held=makeState("tank",{complete:true});
held.endgame.rare_resources=[{name:"Crystal",stock:10,usage_known:true,current_use:true,next_use:{cost:100,expected_gain:20,gain_source:"confirmed screen"}}];
assert.equal(createEndgameCoachReport(held).resources[0].recommendation,"CONSERVER");
const lowPriority=makeState("missile",{complete:true});
lowPriority.endgame.rare_resources=[{name:"Crystal",stock:500,usage_known:true,current_use:false}];
assert.equal(createEndgameCoachReport(lowPriority).resources[0].recommendation,"PRIORITÉ FAIBLE");
const antiWaste=makeState("tank",{complete:true});
antiWaste.endgame.rare_resources=[{
  name:"Crystal",stock:70,usage_known:true,current_use:true,
  next_use:{name:"Exclusive tier",cost:100,expected_gain:500,gain_unit:"confirmed points",gain_source:"confirmed tier table"},
  low_priority_use:{name:"Decoration level",cost:40,expected_gain:40,gain_unit:"confirmed points",gain_source:"confirmed decoration table"}
}];
const antiWasteReport=createEndgameCoachReport(antiWaste);
assert.equal(antiWasteReport.anti_waste.length,1,"Only like-for-like sourced costs and gains can produce an anti-waste comparison.");
assert.equal(antiWasteReport.anti_waste[0].params.preferred,"Exclusive tier");

const reloaded=createEndgameCoachReport(JSON.parse(JSON.stringify(complete)));
assert.deepEqual(reloaded,completeReport,"Recalculation after a reload must be deterministic and read-only.");

assert.equal(hasEndgameCoachProAccess({proActive:false}),false);
assert.equal(hasEndgameCoachProAccess({proActive:true}),true);
assert.equal(hasEndgameCoachProAccess({betaMode:true,betaAllowed:true,betaConsentAccepted:true}),true);
assert.equal(hasEndgameCoachProAccess({betaMode:true,betaAllowed:true,betaConsentAccepted:false,proActive:true}),false);
assert.equal(hasEndgameCoachProAccess({betaMode:true,betaAllowed:false,betaConsentAccepted:true}),false);

const fr=translator("fr"),en=translator("en-GB"),es=translator("es");
assert.equal(fr("qg35_title"),"🏆 QG35+ · Coach IA");
assert.equal(en("qg35_title"),"🏆 HQ35+ · AI Coach");
assert.equal(fr("qg35_analyze_button"),"🧠 Analyser mon QG35");
assert.equal(fr("qg35_locked_status"),"Disponible à partir du QG35");
assert.equal(fr("qg35_unknown_status"),"QG non renseigné");
assert.notEqual(es("qg35_title"),en("qg35_title"),"Spanish coach copy must now be translated, not silently fall back to English.");
assert.equal(translator("unsupported-language")("qg35_title"),en("qg35_title"),"Unsupported locales still have a safe English fallback.");
for(const [code] of LANGUAGES.filter(([locale])=>locale!=="auto")){
  const t=translator(code);
  for(const key of ["qg35_summary_title","qg35_next_capture","qg35_no_safe_action"])
    assert.notEqual(t(key),key,`${code} is missing ${key}`);
}
for(const [path,source] of [
  ["app.js",await readFile(new URL("../app.js",import.meta.url),"utf8")],
  ["index.html",await readFile(new URL("../index.html",import.meta.url),"utf8")],
  ["lib/endgame-coach.js",await readFile(new URL("../lib/endgame-coach.js",import.meta.url),"utf8")]
]){
  const refs=new Set([...source.matchAll(/["'](qg35_[A-Za-z0-9_]+)["']/g)].map(match=>match[1]));
  const dictionary=await readFile(new URL("../i18n.js",import.meta.url),"utf8");
  for(const key of refs)assert.ok(dictionary.includes(`${key}:`)||endgameCoachCopy("fr",key)!==null,`${path} references untranslated key ${key}`);
}

const appSource=await readFile(new URL("../app.js",import.meta.url),"utf8");
assert.match(appSource,/if\(requirePro\(\)\)\{renderEndgameCoachDrawer\(\)/,"Advanced details must pass through requirePro().");
assert.match(appSource,/if\(!betaPrivateDataVisible\(\)\)\{hideEndgameCoach\(\);return\}/,"Private-data masking must also hide the QG35 module.");
assert.match(appSource,/card\.classList\.remove\("hidden"\)/,"Authorized users should see the home card for every HQ state.");
assert.match(appSource,/card\.disabled=!homeState\.active/,"The home card should only open the diagnosis for eligible HQ.");
assert.match(appSource,/unknown\.classList\.toggle\("hidden",!homeState\.showProfileScan\)/,"Unknown HQ should reveal the profile-scan action.");
assert.match(appSource,/const priorities=report\.top_priorities\.map/,"The drawer must render the report's actual priorities.");
assert.match(appSource,/data-qg35-scan-type="\$\{esc\(report\.next_capture\.scan_type\)\}"/,"Only the report's next useful capture should be offered as a QG35 scan CTA.");
assert.match(appSource,/if\(betaPrivateDataVisible\(\)&&name==="qg35Coach"\)safeRenderStep\("QG35_COACH_OPEN",renderEndgameCoachDrawer\)/,"Opening QG35+ should render the drawer after refreshing the current state.");
assert.match(appSource,/openDrawer\("qg35Coach"\)/,"The active home card must open the QG35+ drawer.");
assert.match(appSource,/shop-observations-v2-5-32-hf8-6-34-r1/,"The Coach module import must use the current cache-busting release.");
const packageJson=JSON.parse(await readFile(new URL("../package.json",import.meta.url),"utf8"));
assert.equal(packageJson.version,"2.5.32");
const indexHtml=await readFile(new URL("../index.html",import.meta.url),"utf8");
assert.match(indexHtml,/id="qg35CoachCard"[^>]*class="moduleCard qg35HomeCard hidden"/);
assert.match(appSource,/shop-catalog\.js\?v=shop-observations-v2-5-32-hf8-6-34-r2/);
assert.match(appSource,/resource-acquisition\.js\?v=shop-observations-v2-5-32-hf8-6-34-r2/);
assert.match(indexHtml,/styles\.css\?v=scan-review-human-r1/);
assert.match(indexHtml,/app\.js\?v=player-hq-confirmation-r1/);
assert.match(indexHtml,/warboost-build" content="2\.5\.32-HF8\.6\.34-shop-observations-r2"/);
const swSource=await readFile(new URL("../sw.js",import.meta.url),"utf8");
assert.match(swSource,/\/loading-screen\.css\?v=warboost-startup-screen-r2/);
assert.match(swSource,/shop-observations-2026-09-28\.js/);

console.log("QG35+ Coach eligibility, report completeness, privacy, access gating, translations, and read-only stability verified.");