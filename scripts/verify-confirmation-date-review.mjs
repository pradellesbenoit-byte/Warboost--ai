import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {translator} from "../i18n.js";
import {projectSquads,compareSquadProjections} from "../lib/squad-comparison.js";
import {createSquadReviewResolveHandler} from "../lib/squad-review-resolve-handler.js";
import {applySquadReviewReceipt,isConfirmationDateOnlyReview,reviewStatesEqual} from "../lib/squad-review-resolution.js";
import {normalizeSquadSlots,mergeSquadIdentityHistory} from "../lib/squad-identity.js";
import {hasCurrentUpgradePlanConflict,upgradeReminderForSquad,snoozeUpgradeReminder} from "../lib/player-upgrade-plan.js";

const localAt="2026-11-28T13:27:01.123Z",cloudAt="2026-11-28T13:28:03.456Z";
const revision="2026-11-29T15:03:00.000Z",savedRevision="2026-11-29T15:04:00.000Z";
const marker={reason:"squad_freshness_ambiguous",status:"needs_verification",identity_history:[{reason:"previous-history",keep:true}]};
const formations=[["Carlie","Lucius","Morrison","DVA","Skyler"],["Murphy","Williams","Marshall","Kimberly","Stetmann"]];
function fixture(){
  const squads=formations.map((names,index)=>({id:index+1,power:index?37.02:46.91,needs_rescan:true,
    composition_source:"explicit_confirmation",composition_confirmed_at:localAt,composition_changed_at:localAt,
    last_confirmed_scan_at:localAt,
    confirmed_composition:[...names],composition_conflict:structuredClone(marker),
    heroes:names.map((name,slot)=>({name,power:slot+4,level:150,stars:5,exclusive:slot===0?0:7,
      field_source:{level:"confirmed_scan",stars:"confirmed_scan",...(index===1&&slot===2?{}:{exclusive:"confirmed_scan"})},
      field_updated_at:{level:localAt,stars:localAt,...(index===1&&slot===2?{}:{exclusive:localAt})}}))}));
  squads.push({id:3,heroes:[],composition_conflict:null},{id:4,heroes:[]});
  const local={player_id:"owner",squads,plans:{1:{at:localAt,title:"keep"},2:{at:localAt,title:"keep too"}}};
  const cloud=structuredClone(local);
  cloud.squads[0].composition_confirmed_at=cloudAt;cloud.squads[1].composition_confirmed_at=cloudAt;
  return {local,cloud};
}
const compare=(a,b,id)=>compareSquadProjections(projectSquads([a]),projectSquads([b]))[id-1];
async function run({id=1,data=fixture(),revisionOverride=revision,bodyOverride={},owner="owner",consent="V1",saveMode="ok",authError}={}){
  const {local,cloud}=data;let writes=0,reads=0,candidate;
  const body={squad_id:id,local_squad:structuredClone(local.squads[id-1]),expected_revision:revisionOverride,
    review_mode:"confirmation_date",reviewed_fields:[],acknowledgement:"I_REVIEWED_CONFIRMATION_DATE_ONLY",...bodyOverride};
  const handler=createSquadReviewResolveHandler({consentVersion:"V1",
    requireUser:async()=>{if(authError)throw authError;return {id:owner};},
    readForUser:async(who,token)=>{assert.equal(who,owner);assert.equal(token,"synthetic");reads++;return {state:structuredClone(cloud),updated_at:revision};},
    saveForUser:async(who,state,token,expected)=>{
      assert.equal(who,owner);assert.equal(token,"synthetic");assert.equal(expected,revision);writes++;candidate=structuredClone(state);
      if(saveMode==="race")throw {status:409,code:"profile_write_conflict"};
      if(saveMode==="denied")throw {status:403,code:"42501"};
      if(saveMode==="missing")return null;
      if(saveMode==="tampered")state.squads[id-1].heroes[0].power=999;
      return {state,updated_at:saveMode==="old"?revision:savedRevision};
    }});
  const res={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(body){this.body=body;return this;}};
  await handler({method:"POST",body,headers:{authorization:"Bearer synthetic","x-warboost-beta-consent":consent}},res);
  return {res,local,cloud,body,writes,reads,candidate};
}
const apply=(x,id,overrides={})=>applySquadReviewReceipt({json:x.res.body,localSquad:x.local.squads[id-1],
  squadId:id,revision,reviewedFields:[],reviewMode:"confirmation_date",compare,...overrides});

for(const id of [1,2])test(`S${id} date-only + missing power/EX proofs: selected marker removed, no gameplay/evidence/date changed`,async()=>{
  const data=fixture(),before=structuredClone(data);
  const row=compare(data.local.squads[id-1],data.cloud.squads[id-1],id);
  assert.equal(row.counts.different,1);assert.deepEqual(row.confirmationChanges,["at"]);
  assert.equal(row.counts.unknown,0);assert.equal(isConfirmationDateOnlyReview(row),true);
  const x=await run({id,data});assert.equal(x.res.statusCode,200);assert.equal(x.writes,1);
  assert.deepEqual(x.res.body.confirmed_fields,[]);
  const candidate=x.candidate.squads[id-1],restored=apply(x,id);
  for(const [actual,original] of [[candidate,before.cloud.squads[id-1]],[restored,before.local.squads[id-1]]]){
    const {composition_conflict,needs_rescan,...gameplay}=actual;
    const {composition_conflict:old,needs_rescan:oldRescan,...oldGameplay}=original;
    assert.deepEqual(gameplay,oldGameplay);
    assert.equal(needs_rescan,false);assert.equal(composition_conflict.reason,undefined);
    assert.deepEqual(composition_conflict.identity_history.slice(0,-1),old.identity_history);
    const entry=composition_conflict.identity_history.at(-1);
    assert.equal(entry.local.at,localAt);assert.equal(entry.cloud.at,cloudAt);
    assert.equal(entry.local.source,"explicit_confirmation");assert.equal(entry.cloud.source,"explicit_confirmation");
    assert.ok(entry.unconfirmed_fields.includes("power:0"));
    assert.ok(entry.unconfirmed_fields.includes("power:1"));
    if(id===2)assert.ok(entry.unconfirmed_fields.includes("weapons:3"));
    assert.equal(entry.cloud_revision,revision);
  }
  for(const index of [0,1,2,3].filter(i=>i!==id-1))assert.deepEqual(x.candidate.squads[index],before.cloud.squads[index]);
  assert.deepEqual(x.candidate.plans,before.cloud.plans);assert.deepEqual(data,before);
  const state={...x.local,squads:x.local.squads.map((s,i)=>i===id-1?restored:s)};
  assert.equal(hasCurrentUpgradePlanConflict(state,id),false);
  const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
  const reminderAt=Date.parse(localAt)+7*86400000;
  assert.deepEqual(upgradeReminderForSquad(storage,"owner",id,state,reminderAt),
    upgradeReminderForSquad(storage,"owner",id,before.local,reminderAt));
  assert.equal(upgradeReminderForSquad(storage,"owner",id,state,reminderAt).visible,true);
  snoozeUpgradeReminder(storage,"owner",id,reminderAt);
  assert.equal(upgradeReminderForSquad(storage,"owner",id,state,reminderAt+86400000).visible,false);
  assert.deepEqual(normalizeSquadSlots(restored,id).composition_conflict.identity_history,restored.composition_conflict.identity_history);
  assert.deepEqual(mergeSquadIdentityHistory(restored,restored).identity_history,restored.composition_conflict.identity_history);
});

test("local-only/cloud-only markers both require a CAS receipt to preserve the two dates remotely",async()=>{
  for(const side of ["local","cloud"]){
    const data=fixture();delete data[side].squads[0].composition_conflict;data[side].squads[0].needs_rescan=false;
    const x=await run({data});assert.equal(x.res.statusCode,200);assert.equal(x.writes,1);
    assert.equal(x.res.body.write_confirmed,true);assert.equal(x.res.body.cloud_verified,undefined);
    const restored=apply(x,1);assert.equal(restored.composition_confirmed_at,localAt);
    assert.equal(restored.composition_conflict.identity_history.at(-1).cloud.at,cloudAt);
  }
});
test("date-specific explicit agreement, single squad selection and empty field attestations are mandatory",async()=>{
  for(const bodyOverride of [
    {acknowledgement:"I_REVIEWED_MY_SQUAD_FIELDS"},{acknowledgement:""},{squad_id:[1,2]},
    {review_mode:"unknown"},{reviewed_fields:[{category:"power",slot:1}]}
  ]){
    const x=await run({bodyOverride});assert.notEqual(x.res.statusCode,200);assert.equal(x.writes,0);
  }
  const strict=await run({bodyOverride:{review_mode:undefined,acknowledgement:"I_REVIEWED_MY_SQUAD_FIELDS"}});
  assert.equal(strict.res.statusCode,409,"date differences cannot slip through the strict route");
});
test("auth, consent, owner and expected revision guards remain mandatory",async()=>{
  for(const [options,status] of [
    [{authError:{status:401}},401],[{authError:{status:403}},403],[{consent:""},428],
    [{owner:"another-account"},403],[{revisionOverride:"older"},409]
  ]){
    const x=await run(options);assert.equal(x.res.statusCode,status);assert.equal(x.writes,0);
  }
});
test("all new gameplay/identity/noncomparable/source conflicts and pending scans refuse without changes",async()=>{
  for(const change of [
    s=>{s.heroes[0].name="Tesla";},
    s=>{s.heroes[0].level=151;},
    s=>{s.heroes[0].power=999;},
    s=>{s.heroes[0].exclusive=99;},
    s=>{s.heroes[0].gear="unreadable";},
    s=>{s.composition_source="explicit_swap";},
    s=>{s.composition_conflict.scan_pending=[{slot:1,field:"name"}];},
    s=>{s.composition_conflict.scan_pending={bad:"legacy"};},
    s=>{s.composition_conflict.heroes=[{name:"Carlie",positions:[1,2]}];},
    s=>{s.heroes[0].field_status={name:"pending"};},
    s=>{s.heroes[0].field_status={power:"conflict"};},
    s=>{s.power_sync_status="pending";},
    s=>{s.confirmed_composition[0]="Tesla";}
  ]){
    for(const side of ["local","cloud"]){
      const data=fixture();change(data[side].squads[0]);const before=structuredClone(data);
      const x=await run({data});assert.equal(x.res.statusCode,409);assert.equal(x.writes,0);assert.deepEqual(data,before);
    }
  }
});
test("no date-only review for identical dates, missing marker, or squads 3/4",async()=>{
  const data=fixture();data.cloud.squads[0].composition_confirmed_at=localAt;
  const same=await run({data});assert.equal(same.res.statusCode,409);assert.equal(same.writes,0);
  const none=fixture();delete none.local.squads[0].composition_conflict;delete none.cloud.squads[0].composition_conflict;
  const absent=await run({data:none});assert.equal(absent.res.statusCode,409);assert.equal(absent.writes,0);
  for(const id of [3,4]){const x=await run({id});assert.notEqual(x.res.statusCode,200);assert.equal(x.writes,0);}
});
test("CAS race, denied/missing/stale/tampered write receipt never produce a success",async()=>{
  for(const saveMode of ["race","denied","missing","old","tampered"]){
    const x=await run({saveMode});assert.notEqual(x.res.statusCode,200);assert.notEqual(x.res.body.ok,true);
    assert.equal(x.writes,1);
  }
});
test("client refuses forged audit records, wrong mode, missing write flag, or unrequested field proofs",async()=>{
  const x=await run();
  for(const change of [
    j=>{j.date_review.local.at=cloudAt;},j=>{j.date_review.cloud.source="scan";},
    j=>{j.review_mode="strict";},j=>{j.write_confirmed=false;j.cloud_verified=true;},
    j=>{j.date_review.cloud_revision="old";},j=>{j.confirmed_fields=["power:1"];},
    j=>{j.squad.composition_conflict.identity_history=[];},j=>{j.squad.heroes[0].level=999;}
  ]){
    const json=structuredClone(x.res.body);change(json);
    assert.throws(()=>apply(x,1,{json}));assert.equal(x.local.squads[0].composition_conflict.reason,marker.reason);
  }
});

const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const helpers=app.slice(app.indexOf("function squadReviewEscape("),app.indexOf("\nfunction renderSquadComparisonControls("));
const submit=app.slice(app.indexOf("async function submitSquadConflictResolution("),app.indexOf("\nfunction requireBetaAccess("));
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
test("real FR/EN UI shows both dates/provenance, missing evidence and separate unchecked agreements; history remains visible",async()=>{
  for(const lang of ["fr","en"]){
    const {local,cloud}=fixture();
    const view={kind:"result",at:revision,cloudRevision:revision,localProjection:projectSquads(local.squads),
      cloudProjection:projectSquads(cloud.squads),rows:compareSquadProjections(projectSquads(local.squads),projectSquads(cloud.squads))};
    const ctx=vm.createContext({state:local,view,lang,locale:lang==="fr"?"fr-FR":"en-US",esc,t:translator(lang),
      squadReviewPending:false,squadReviewMessage:"",isConfirmationDateOnlyReview});
    vm.runInContext(helpers,ctx);const html=vm.runInContext("squadConflictResolutionHtml(view)",ctx);
    assert.match(html,/data-squad-review-ack="1"/);assert.match(html,/data-squad-review-ack="2"/);
    assert.doesNotMatch(html,/data-squad-review-ack="[34]"/);assert.doesNotMatch(html,/<input[^>]*checked/);
    assert.match(html,/2026-11-28T13:27:01.123Z/);assert.match(html,/2026-11-28T13:28:03.456Z/);
    assert.match(html,lang==="fr"?/resteront non confirmées/:/will remain unconfirmed/);
    const x=await run();ctx.state={squads:[apply(x,1)]};
    const history=vm.runInContext("squadDateReviewHistoryHtml()",ctx);
    assert.match(history,/2026-11-28T13:27:01.123Z/);assert.match(history,/2026-11-28T13:28:03.456Z/);
  }
});
test("real app submit sends date-only acknowledgement and stores receipt without changing any scan date; storage/session failures do not apply it",async()=>{
  for(const failure of ["none","storage","session"]){
    const data=fixture(),before=structuredClone(data.local),x=await run({data});
    const {local,cloud}=data,rows=compareSquadProjections(projectSquads(local.squads),projectSquads(cloud.squads));
    let liveOwner="owner",stored,runs=0;
    const ctx=vm.createContext({state:local,cloudRevision:revision,cloudDirty:false,squadReviewPending:false,squadReviewMessage:"",
      t:translator("fr"),STORE_KEY:"fixture",isConfirmationDateOnlyReview,applySquadReviewReceipt,projectSquads,compareSquadProjections,
      squadReadContext:()=>({owner:liveOwner,session:"session",allowed:true}),
      squadComparison:{view:()=>({kind:"result",cloudRevision:revision,rows}),run:async()=>{runs++;}},
      renderSquadComparisonControls(){},render(){},authHeaders:()=>({}),rememberLastGoodState(){},rememberAccountState(){},
      safeLocalSet:(key,value)=>{if(failure==="storage")return false;stored=JSON.parse(value);return true;},
      fetchSessionCritical:async(url,init)=>{
        const body=JSON.parse(init.body);assert.equal(body.review_mode,"confirmation_date");
        assert.equal(body.acknowledgement,"I_REVIEWED_CONFIRMATION_DATE_ONLY");assert.deepEqual(body.reviewed_fields,[]);
        assert.equal(body.squad_id,1);if(failure==="session")liveOwner="different-owner";
        return {ok:true,status:200,json:async()=>x.res.body};
      }});
    vm.runInContext(helpers.slice(0,helpers.indexOf("function squadReviewLabel(")),ctx);
    vm.runInContext(submit,ctx);await vm.runInContext("submitSquadConflictResolution(1)",ctx);
    const actual=JSON.parse(JSON.stringify(ctx.state));
    if(failure!=="none"){
      assert.deepEqual(actual,before);assert.equal(stored,undefined);assert.equal(runs,0);
    }else{
      assert.deepEqual(actual.squads.slice(1),before.squads.slice(1));assert.deepEqual(actual.plans,before.plans);
      assert.equal(actual.squads[0].composition_confirmed_at,localAt);
      assert.equal(actual.squads[0].composition_changed_at,localAt);
      assert.deepEqual(actual.squads[0].heroes,before.squads[0].heroes);
      assert.ok(reviewStatesEqual(actual,stored));assert.equal(runs,1);
    }
  }
});
