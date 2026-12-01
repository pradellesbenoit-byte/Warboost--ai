import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {createEndgameCoachReport,hasEndgameCoachProAccess} from "../lib/endgame-coach.js";
import {endgameCoachCopy,endgameCoachBranchName} from "../lib/endgame-coach-copy.js";
import {coachField} from "../lib/endgame-coach-evidence.js";
import {applyOwnedScanReview} from "../lib/scan-review.js";
import {TECHNOLOGY_NAMES} from "../lib/technology-scan.js";
import {applyReviewedSquad} from "../lib/squad-scan-review.js";
import {normalizeState,mergeNewest} from "../lib/normalize.js";
import {technologyBranchDisplayName} from "../lib/technology-display.js";
import {LANGUAGES,translator,localeFor} from "../i18n.js";
import {publicUiGroup} from "../lib/public-ui-copy.js";
import {confirmedProfile,AT,NAMES} from "./fixtures/qg35-confirmed-profile.mjs";

let passed=0;
const clone=x=>JSON.parse(JSON.stringify(x));
async function test(name,run){await run();passed++;console.log(`PASS ${name}`);}
const app=fs.readFileSync("app.js","utf8");
const functions=["qg35Text","qg35Value","qg35Facts","qg35DetailSection","qg35ScanType","renderEndgameCoachDrawer"];
const listenerStart=app.indexOf('$("#qg35CoachDrawer")?.addEventListener("click",event=>{');
const listener=app.slice(listenerStart,app.indexOf("\n});",listenerStart)+4);
function source(name){
  const start=app.indexOf(`function ${name}(`);
  const end=app.indexOf("\nfunction ",start+1);
  return app.slice(start,end>start?end:undefined);
}
export function renderCoach(state,{lang="fr",visible=true,pro=true}={}){
  const content={innerHTML:""};
  const esc=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const ctx={state,lang,t:translator(lang),localeFor,createEndgameCoachReport,endgameCoachCopy,endgameCoachBranchName,technologyBranchDisplayName,
    publicUiGroup,URL,esc,fmtPower:x=>String(x),betaPrivateDataVisible:()=>visible&&state.player_id==="synthetic-owner",
    betaAccessMessage:()=>translator(lang)("beta_signin_required"),qg35AdvancedAccess:()=>pro,
    renderQG35ResourceAcquisition:()=>"", $:()=>content};
  vm.createContext(ctx);
  for(const name of functions){
    // renderEndgameCoachDrawer ends before the next helper, including a source comment only.
    vm.runInContext(source(name),ctx);
  }
  ctx.renderEndgameCoachDrawer();return {html:content.innerHTML,ctx};
}
await test("A: real scan review, explicit squad confirmation, normalizer and merge feed all three troop types",()=>{
  for(const type of Object.keys(NAMES)){
    const {state}=confirmedProfile(type),before=JSON.stringify(state);
    const report=createEndgameCoachReport(state);
    assert.equal(report.squad1.main_type,type);
    assert.equal(report.squad1.identity_review_required,false);
    assert.equal(report.squad1.technology,"known");
    assert.equal(report.technology_route.branches.length,7);
    assert.equal(report.technology_route.mastery_pct,null,"branch completion is NOT troop mastery");
    assert.equal(report.top_priorities.length,3);
    assert.ok(report.top_priorities.every(x=>!x.action_key.includes("scan")&&!x.action_key.includes("review_composition")&&!x.action_key.includes("no_spend")));
    assert.equal(report.next_capture,null);
    assert.equal(report.confidence.score,100);
    assert.equal(report.confidence.expected_fields,8);
    assert.equal(report.confidence.known_fields,8);
    assert.equal(report.before_after.available,false);assert.deepEqual(report.resources,[]);
    assert.equal(report.hq_progression.current_hero_cap,175);
    assert.equal(JSON.stringify(state),before);
  }
});
await test("confirmed branch actions retain percent/max/locked and are type-relevant, no invented node or cost",()=>{
  for(const type of Object.keys(NAMES)){
    const {state}=confirmedProfile(type);
    for(const hero of state.squads[0].heroes){hero.level=175;hero.stars=5;hero.exclusive=10;}
    for(const hero of state.hero_profiles){hero.level=175;hero.stars=5;hero.exclusive=10;}
    const report=createEndgameCoachReport(state);
    assert.equal(report.top_priorities.length,3);
    assert.ok(report.top_priorities.every(x=>x.action_key==="qg35_action_branch"));
    assert.ok(report.top_priorities.some(x=>x.params.branch_key===`${type}_specialization`));
    assert.ok(report.top_priorities.every(x=>x.params.branch_key!=="development"&&x.params.branch_key!=="tactical_weapon"));
    assert.equal(report.technology_route.branches.find(x=>x.key==="development").state,"max");
    assert.equal(report.technology_route.branches.find(x=>x.key==="tactical_weapon").percent,undefined);
    assert.equal(report.technology_route.next_research,null);
  }
});
await test("B: actual identity ambiguity, shifted slots, duplicate and unconfirmed composition refuse unsafe advice",()=>{
  for(const alter of [
    s=>{s.squads[0].composition_conflict={reason:"squad_freshness_ambiguous",scan_pending:[{slot:1,field:"name",reason:"uncertain"}]};},
    s=>{s.squads[0].heroes.reverse();},
    s=>{s.squads[0].heroes[4].name=s.squads[0].heroes[0].name;},
    s=>{s.squads[0].composition_source="manual_confirmation";},
    s=>{s.squads[0].composition_conflict.unknown_active_marker=true;},
    s=>{s.squads[0].heroes[0].field_status={name:"resolving"};}
  ]){
    const {state}=confirmedProfile();alter(state);const before=JSON.stringify(state),report=createEndgameCoachReport(state);
    assert.equal(report.squad1.identity_review_required,true);
    assert.ok(report.top_priorities.some(x=>x.action_key==="qg35_action_review_composition"));
    assert.equal(report.top_priorities.some(x=>x.action_key==="qg35_action_review_hero_gap"||x.action_key==="qg35_action_branch"),false);
    assert.equal(JSON.stringify(state),before);
  }
});
await test("C: absent advanced facts never lower ordinary scan coverage or become default spending priority",()=>{
  const {state}=confirmedProfile();const base=createEndgameCoachReport(state);
  state.endgame={decorations:{level:1},overlord:{level:1},t11:{unlocked:true},rare_resources:[]};
  const optional=createEndgameCoachReport(state);
  assert.equal(base.confidence.score,optional.confidence.score);
  assert.ok(base.optional_missing.some(x=>x.id==="rare_resources"));
  assert.equal(base.scan_missing.length,0);
  assert.ok(base.top_priorities.every(x=>!x.action_key.includes("no_spend")));
});
await test("freshness is per field and identity; pending fields and draft technology never create confirmation",()=>{
  assert.equal(coachField({level:175,updated_at:AT,source:"ocr"},null,"level"),null);
  assert.equal(coachField({level:175,source:"confirmed_scan",updated_at:"2026-12-01",field_updated_at:{level:"2026-10-01"}},
    {level:165,source:"confirmed_manual",updated_at:"2026-11-01",field_updated_at:{level:"2026-11-01"}},"level"),165);
  const {state}=confirmedProfile();
  state.technology.review_state="draft";
  let report=createEndgameCoachReport(state);
  assert.equal(report.squad1.technology,"unknown");assert.equal(report.next_capture.scan_type,"technology");
  state.technology.review_state="confirmed";
  state.squads[0].composition_conflict.scan_pending=[{slot:3,field:"exclusive",reason:"uncertain"}];
  report=createEndgameCoachReport(state);
  assert.equal(report.squad1.identity_review_required,false);
  assert.equal(report.squad1.heroes[2].weapon_level,null);
  assert.ok(report.scan_missing.find(x=>x.id==="exclusive_weapons").hero_names.includes(NAMES.aircraft[2]));
  const recent=confirmedProfile().state;
  recent.exclusive_weapons=[{hero_name:NAMES.aircraft[0],level:1,source:"confirmed_scan",updated_at:"2026-10-01T12:00:00Z"}];
  assert.equal(createEndgameCoachReport(recent).squad1.heroes[0].weapon_level,10,"a legacy registry cannot outrank a newer confirmed hero field");
  state.drone={boostCombat:{level:400,source:"confirmed_scan",updated_at:AT}};
  report=createEndgameCoachReport(state);
  assert.equal(report.drone.level,null);
  assert.equal(report.drone.boost_combat_level,400);
  assert.equal(report.scan_missing.some(x=>x.id==="drone"),false,"a confirmed combat-boost scan is not an absent Drone scan");
});
await test("D: 30–34 remain ineligible, empty and HQ36 stay cautious; stable squad id survives array reorder",()=>{
  for(const level of [30,31,32,33,34]){
    const {state}=confirmedProfile();state.player.hq_level=level;
    const report=createEndgameCoachReport(state);assert.equal(report.eligibility.eligible,false);assert.equal(report.top_priorities.length,0);
  }
  const {state}=confirmedProfile();state.squads.reverse();
  assert.equal(createEndgameCoachReport(state).squad1.main_type,"aircraft");
  const empty=createEndgameCoachReport({});assert.equal(empty.eligibility.status,"unknown");
  state.player.hq_level=36;
  assert.notEqual(createEndgameCoachReport(state).hq_progression.current_hero_cap,180);
});
await test("all 23 locales render the actual drawer with confirmed branch evidence and separated coverage",()=>{
  for(const [lang] of LANGUAGES.filter(x=>x[0]!=="auto")){
    const {state}=confirmedProfile();const {html,ctx}=renderCoach(state,{lang});
    assert.ok(html.includes(endgameCoachCopy(lang,"qg35_scan_coverage",{score:100,known:8,total:8})),lang);
    assert.ok(html.includes(endgameCoachCopy(lang,"qg35_optional_title")),lang);
    assert.ok(html.includes(endgameCoachBranchName("heroes","Héros",lang)),lang);
    for(const key of Object.keys(TECHNOLOGY_NAMES)){
      const label=endgameCoachBranchName(key,"NOT_A_TRANSLATION",lang);
      assert.ok(label?.trim());assert.notEqual(label,"NOT_A_TRANSLATION");
    }
    const action=ctx.qg35Text("qg35_action_branch",{branch_key:"heroes",branch_name:"Héros",percent:65});
    assert.ok(action.includes(endgameCoachBranchName("heroes","Héros",lang)));
    if(lang!=="fr")assert.ok(!action.includes("Héros"));
    assert.doesNotMatch(html,/\{(?:score|branch_name|percent|known|total)\}/);
    assert.equal(ctx.qg35ScanType("qg35_action_scan_technology"),"technology");
    assert.doesNotMatch(html,/data-qg35-scan-type=/,"completed scans are not requested again");
    assert.ok(html.includes(new Intl.NumberFormat(localeFor(lang)).format(175)));assert.ok(html.includes("lastwar.wiki"));
  }
});
await test("actual private and PRO gates, owner-bound review and JSON save/reload preserve all data",()=>{
  const {state,reviewDraft}=confirmedProfile();const before=JSON.stringify(state);
  assert.equal(applyOwnedScanReview(reviewDraft,"other-owner",[]),null);
  assert.equal(renderCoach(state,{visible:false}).html.includes("qg35Priority"),false);
  const wrong=clone(state);wrong.player_id="other-owner";
  assert.equal(renderCoach(wrong).html.includes("qg35Priority"),false);
  assert.equal(renderCoach(state,{pro:false}).html.includes('id="qg35AdvancedSections"'),false);
  assert.equal(hasEndgameCoachProAccess({proActive:false}),false);
  const reopened=normalizeState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(createEndgameCoachReport(reopened),createEndgameCoachReport(state));
  const second=applyReviewedSquad(state,{squadId:2,heroes:NAMES.tank.map(name=>({name,level:150,stars:5})),
    updatedAt:AT,evidenceAt:AT,identityReviewConfirmed:true,powerConfirmed:true}).state;
  assert.deepEqual(second.squads[0],state.squads[0]);
  assert.equal(JSON.stringify(state),before);
});
if(process.argv.includes("--write-browser-fixture")){
  fs.mkdirSync("generated-artifacts",{recursive:true});
  fs.writeFileSync("generated-artifacts/qg35-confirmed-profile.json",JSON.stringify(confirmedProfile().state));
  fs.writeFileSync("generated-artifacts/qg35-render-functions.js",functions.map(source).join("\n"));
  const browser=`(async()=>{
    const [{createEndgameCoachReport},{endgameCoachCopy,endgameCoachBranchName},{technologyBranchDisplayName},{translator,localeFor},{publicUiGroup}]=await Promise.all([
      import('/lib/endgame-coach.js'),import('/lib/endgame-coach-copy.js'),import('/lib/technology-display.js'),import('/i18n.js'),import('/lib/public-ui-copy.js')]);
    document.getElementById('qg35TestRoot')?.remove();
    const root=document.createElement('section');root.id='qg35TestRoot';root.className='drawer open';
    root.style.cssText='position:fixed;inset:0;z-index:2147483647;width:100%;max-width:640px;height:100dvh;max-height:100dvh;overflow:auto;background:#080d17;color:#edf3ff;padding:16px;transform:none';
    document.body.append(root);
    const content=document.createElement('div');root.append(content);
    let state=${JSON.stringify(confirmedProfile().state)},lang='fr',t=translator(lang),privateVisible=true,pro=true;
    const $=selector=>selector==='#qg35CoachContent'?content:selector==='#qg35CoachDrawer'?root:root.querySelector(selector),
      esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const betaPrivateDataVisible=()=>privateVisible&&state.player_id==='synthetic-owner',betaAccessMessage=()=>t('beta_signin_required'),
      qg35AdvancedAccess=()=>pro,fmtPower=x=>String(x),renderQG35ResourceAcquisition=()=>'';
    ${functions.map(source).join("\n")}
    window.__qg35Test={get state(){return state},render:renderEndgameCoachDrawer,
      locale:code=>{lang=code;t=translator(code);root.dir=code==='ar'?'rtl':'ltr';renderEndgameCoachDrawer()},
      private:allowed=>{privateVisible=allowed;renderEndgameCoachDrawer()},
      pro:allowed=>{pro=allowed;renderEndgameCoachDrawer()},
      scanType:qg35ScanType,
      requests:[],close:()=>root.remove()};
    const openQuickScan=type=>window.__qg35Test.requests.push(type),requirePro=()=>pro;
    ${listener}
    renderEndgameCoachDrawer();
  })();`;
  fs.writeFileSync("generated-artifacts/qg35-browser-fixture.js",browser);
}
console.log(`PASS ${passed} QG35 scan-evidence integration groups; 23 locale renders; synthetic scanner/review/save-roundtrip only, no customer data, network or paid AI.`);
