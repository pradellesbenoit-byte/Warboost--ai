import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import {createSquadReviewResolveHandler} from "../lib/squad-review-resolve-handler.js";
import {projectSquads,compareSquadProjections} from "../lib/squad-comparison.js";
import {applySquadReviewReceipt,isConfirmationDateOnlyReview} from "../lib/squad-review-resolution.js";
import {squadComparisonHtml} from "../lib/squad-comparison-view.js";
import {translator} from "../i18n.js";

const revision="2026-11-29T14:20:32.000Z",nextRevision="2026-11-29T14:22:00.000Z";
const names=["Adam","Violet","Tesla","Sarah","Mason"];
const marker={reason:"squad_freshness_ambiguous",status:"needs_verification"};
const squad=id=>({id,power:31.44,composition_source:"explicit_confirmation",
  composition_confirmed_at:revision,confirmed_composition:[...names],
  heroes:names.map((name,index)=>({name,level:150,stars:5,power:6.288,exclusive:index===0?0:null,
    field_source:Object.fromEntries(["level","stars","power","exclusive"].map(key=>[key,"confirmed_scan"])),
    field_updated_at:Object.fromEntries(["level","stars","power","exclusive"].map(key=>[key,revision]))})),
  field_source:{power:"confirmed_scan"},field_updated_at:{power:revision}});
const profile=()=>({player_id:"synthetic-owner",squads:[squad(1),squad(2),squad(3),{id:4,heroes:[]}],
  player:{name:"synthetic"},historical_plan:{priorities:["keep"]}});
const compare=(a,b,id)=>compareSquadProjections(projectSquads([a]),projectSquads([b]))[id-1];
async function exercise({local=profile(),cloud=profile(),bodyChanges={},error,save,owner="synthetic-owner",consent="V1"}={}){
  let reads=0,writes=0;
  const localSquad=local.squads[2];
  const body={squad_id:3,expected_revision:revision,local_squad:localSquad,reviewed_fields:[],
    acknowledgement:"I_REVIEWED_MY_SQUAD_FIELDS",...bodyChanges};
  const handler=createSquadReviewResolveHandler({consentVersion:"V1",
    requireUser:async()=>{if(error)throw error;return {id:owner};},
    readForUser:async(id,token)=>{reads++;assert.equal(id,owner);assert.equal(token,"synthetic-bearer");
      return {state:structuredClone(cloud),updated_at:revision};},
    saveForUser:async(id,state,token,expected)=>{writes++;assert.equal(id,owner);assert.equal(expected,revision);
      assert.equal(token,"synthetic-bearer");return save?save(state):{state,updated_at:nextRevision};}});
  const response={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(json){this.body=json;return this;}};
  await handler({method:"POST",body,headers:{authorization:"Bearer synthetic-bearer","x-warboost-beta-consent":consent}},response);
  return {response,reads,writes,local,cloud,body};
}
test("real S3 projection: 23 equal values, local-only marker, absent cloud property => verified no-op, zero writes",async()=>{
  const local=profile(),cloud=profile();local.squads[2].composition_conflict=marker;local.squads[2].needs_rescan=true;
  // S1/S2 metadata differ but must remain pending and untouched.
  for(const id of [0,1]){local.squads[id].composition_conflict=marker;local.squads[id].composition_confirmed_at="2026-11-28T14:20:32.000Z";}
  const before=structuredClone(local),cloudBefore=structuredClone(cloud);
  const rows=compareSquadProjections(projectSquads(local.squads),projectSquads(cloud.squads));
  assert.equal(rows[2].counts.same,23);assert.equal(rows[2].counts.different,0);assert.equal(rows[2].counts.unknown,0);
  assert.deepEqual(rows[0].confirmationChanges,["at"]);assert.deepEqual(rows[1].confirmationChanges,["at"]);
  const x=await exercise({local,cloud});assert.equal(x.response.statusCode,200);assert.equal(x.writes,0);
  assert.equal(x.response.body.cloud_verified,true);assert.equal(x.response.body.write_confirmed,false);
  const restored=applySquadReviewReceipt({json:x.response.body,localSquad:local.squads[2],squadId:3,
    revision,reviewedFields:[],compare});
  const expected=structuredClone(before.squads[2]);expected.composition_conflict=null;expected.needs_rescan=false;
  assert.deepEqual(restored,expected);assert.deepEqual(local,before);assert.deepEqual(cloud,cloudBefore);
});
test("cloud-only marker: a single CAS write, other squads/profile/history unchanged",async()=>{
  const cloud=profile(),local=profile();cloud.squads[2].composition_conflict=marker;cloud.squads[2].needs_rescan=true;
  const original=structuredClone(cloud);
  const x=await exercise({cloud,local,save:state=>{
    assert.deepEqual(state.squads.filter(s=>s.id!==3),original.squads.filter(s=>s.id!==3));
    assert.deepEqual(state.historical_plan,original.historical_plan);
    const expected=structuredClone(original.squads[2]);expected.composition_conflict=null;expected.needs_rescan=false;
    assert.deepEqual(state.squads[2],expected);return {state,updated_at:nextRevision};
  }});
  assert.equal(x.response.statusCode,200);assert.equal(x.writes,1);assert.equal(x.response.body.write_confirmed,true);
});
test("JSONB object-key reordering is a valid receipt, but array/value changes are not",async()=>{
  const reorder=value=>Array.isArray(value)?value.map(reorder):value&&typeof value==="object"?
    Object.fromEntries(Object.keys(value).reverse().map(key=>[key,reorder(value[key])])):value;
  const cloud=profile();cloud.squads[2].composition_conflict=marker;
  const success=await exercise({cloud,save:state=>({state:reorder(state),updated_at:nextRevision})});
  assert.equal(success.response.statusCode,200);assert.equal(success.response.body.write_confirmed,true);
  const changed=await exercise({cloud,save:state=>{state.squads[2].heroes.reverse();return {state:reorder(state),updated_at:nextRevision};}});
  assert.equal(changed.response.statusCode,503);assert.equal(changed.response.body.error,"review_write_not_confirmed");
});
test("revision mismatch and CAS race are refused without a success receipt",async()=>{
  const local=profile();local.squads[2].composition_conflict=marker;
  const x=await exercise({local,bodyChanges:{expected_revision:"old"}});
  assert.equal(x.response.statusCode,409);assert.equal(x.response.body.error,"review_revision_changed");assert.equal(x.writes,0);
  const cloud=profile();cloud.squads[2].composition_conflict=marker;
  const race=await exercise({local,cloud,save:()=>{throw Object.assign(new Error("private details"),{status:409,code:"profile_write_conflict"});}});
  assert.equal(race.response.statusCode,409);assert.equal(race.response.body.ok,undefined);
});
test("real differing power or identity/pending evidence on either side blocks cleanup",async()=>{
  for(const change of [
    s=>{s.power=30;},
    s=>{s.heroes[0].name="Lucius";},
    s=>{s.composition_conflict={...marker,scan_pending:[{slot:1}]};},
    s=>{s.composition_conflict={...marker,heroes:[{slot:1}]};}
  ]){
    const local=profile();local.squads[2].composition_conflict=marker;change(local.squads[2]);
    const before=structuredClone(local),x=await exercise({local});
    assert.equal(x.response.statusCode,409);assert.equal(x.writes,0);assert.deepEqual(local,before);
  }
});
test("auth, permissions, missing consent/ack and cross-owner reads refuse safely",async()=>{
  for(const [options,status,code] of [
    [{error:{status:401}},401,"AUTH_REQUIRED"],
    [{error:{status:403}},403,"review_forbidden"],
    [{error:{code:"42501"}},403,"review_forbidden"],
    [{error:{status:428}},428,"BETA_CONSENT_REQUIRED"],
    [{consent:""},428,"BETA_CONSENT_REQUIRED"],
    [{bodyChanges:{acknowledgement:""}},400,"review_invalid_request"],
    [{owner:"other-owner"},403,"review_owner_mismatch"]
  ]){
    const x=await exercise(options);assert.equal(x.response.statusCode,status);assert.equal(x.response.body.error,code);
    assert.equal(x.writes,0);if(status!==403)assert.equal(x.reads,0);
  }
});
test("invalid write receipt, tampered response and changed confirmation metadata never overwrite local data",async()=>{
  const cloud=profile(),local=profile();cloud.squads[2].composition_conflict=marker;
  const failed=await exercise({cloud,local,save:state=>({state,updated_at:revision})});
  assert.equal(failed.response.statusCode,503);assert.equal(failed.response.body.error,"review_write_not_confirmed");
  local.squads[2].composition_conflict=marker;
  const ok=await exercise({local});
  const json=structuredClone(ok.response.body);json.squad.heroes[0].exclusive=99;
  assert.throws(()=>applySquadReviewReceipt({json,localSquad:local.squads[2],squadId:3,revision,reviewedFields:[],compare}),
    {code:"review_comparison_incomplete"});
  const changed=profile();changed.squads[2].composition_confirmed_at="2026-11-28T14:20:32.000Z";
  const x=await exercise({local,cloud:changed});assert.equal(x.response.statusCode,409);assert.equal(x.writes,0);
});
test("confirmation subfields are explicit and safely rendered in FR/EN, not auto-accepted as hero conflict",()=>{
  const a=profile(),b=profile();
  b.squads[0].composition_confirmed_at="2026-11-28T14:20:32.000Z";
  b.squads[0].composition_source="explicit_swap";
  b.squads[0].power_sync_status="pending";
  const rows=compareSquadProjections(projectSquads(a.squads),projectSquads(b.squads));
  assert.deepEqual(rows[0].confirmationChanges,["at","source","powerStatus"]);
  for(const language of ["fr","en"]){
    const html=squadComparisonHtml({kind:"result",at:revision,rows},translator(language));
    assert.match(html,/<code>at<\/code>/);assert.match(html,/<code>source<\/code>/);
    assert.match(html,language==="fr"?/pas automatiquement un conflit de héros/:/not automatically a hero conflict/);
  }
});
test("client refuses safely with localized messages for known status/codes, never raw backend details",()=>{
  const source=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
  const start=source.indexOf("function squadReviewFailureText("),end=source.indexOf("\nfunction requireBetaAccess",start);
  for(const lang of ["fr","en"]){
    const ctx=vm.createContext({t:translator(lang)});vm.runInContext(source.slice(start,end),ctx);
    const messages=new Set();
    for(const error of [{status:401},{status:403},{status:428},{status:400},{status:409,code:"review_revision_changed"},
      {status:409,code:"review_identity_evidence_pending"},{status:409},{code:"review_write_not_confirmed"},
      {status:409,code:"review_obsolete_name_alerts_unproven"},{status:409,code:"review_name_alerts_already_archived"},
      {code:"review_local_storage"},{code:"request_timeout"},{}]){
      ctx.error={...error,message:"SECRET-INTERNAL-OWNER"};const message=vm.runInContext("squadReviewFailureText(error)",ctx);
      assert.doesNotMatch(message,/SECRET|squad_review_error_/);messages.add(message);
    }
    assert.equal(messages.size,13);
  }
});
test("actual app submit + endpoint preserve other squads/plans; storage failure and session switch never apply receipt",async()=>{
  const source=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
  const start=source.indexOf("async function submitSquadConflictResolution("),end=source.indexOf("\nfunction requireBetaAccess",start);
  for(const location of ["local","cloud","storage","session"]){
    const local=profile(),cloud=profile();
    (location==="cloud"?cloud:local).squads[2].composition_conflict=marker;
    local.squads[2].device_history={keep:"local-only history"};
    for(const i of [0,1]){
      local.squads[i].composition_conflict=marker;
      local.squads[i].composition_confirmed_at="2026-11-28T14:20:32.000Z";
    }
    const before=structuredClone(local),view={kind:"result",cloudRevision:revision,
      rows:compareSquadProjections(projectSquads(local.squads),projectSquads(cloud.squads))};
    let writes=0,savedLocal,rereads=0,liveOwner=local.player_id;
    const handler=createSquadReviewResolveHandler({consentVersion:"V1",requireUser:async()=>({id:local.player_id}),
      readForUser:async()=>({state:structuredClone(cloud),updated_at:revision}),
      saveForUser:async(owner,state,token,expected)=>{writes++;assert.equal(expected,revision);return {state,updated_at:nextRevision};}});
    const context=vm.createContext({state:local,cloudRevision:revision,cloudDirty:false,squadReviewPending:false,
      squadReviewMessage:"",STORE_KEY:"synthetic",applySquadReviewReceipt,isConfirmationDateOnlyReview,projectSquads,compareSquadProjections,
      t:translator("fr"),renderSquadComparisonControls(){},render(){},
      squadReadContext:()=>({allowed:true,owner:liveOwner,session:"synthetic-session"}),
      squadComparison:{view:()=>view,run:async()=>{rereads++;}},
      authHeaders:extra=>({...extra,authorization:"Bearer synthetic","x-warboost-beta-consent":"V1"}),
      fetchSessionCritical:async(url,init)=>{
        assert.equal(url,"/api/state?action=squad_review_resolve");
        const res={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(body){this.body=body;return this;}};
        await handler({method:init.method,headers:init.headers,body:JSON.parse(init.body)},res);
        if(location==="session")liveOwner="another-owner";
        return {ok:res.statusCode===200,status:res.statusCode,json:async()=>res.body};
      },
      safeLocalSet:(key,value)=>{if(location==="storage")return false;savedLocal=JSON.parse(value);return true;},
      rememberLastGoodState(){},rememberAccountState(){}
    });
    vm.runInContext(source.slice(source.indexOf("function squadReviewEscape("),source.indexOf("function squadReviewLabel(")),context);
    vm.runInContext(source.slice(start,end),context);
    await vm.runInContext("submitSquadConflictResolution(3)",context);
    assert.equal(writes,location==="cloud"?1:0);
    const actual=JSON.parse(JSON.stringify(context.state));
    if(["storage","session"].includes(location)){
      assert.deepEqual(actual,before);assert.equal(savedLocal,undefined);assert.equal(rereads,0);
      if(location==="storage")assert.match(context.squadReviewMessage,/stockage/);
      else{
        assert.equal(context.squadReviewMessage,"","no old-owner operation message in the next account");
        assert.equal(vm.runInContext("Object.keys(squadReviewUi.operations).length",context),0);
      }
      continue;
    }
    assert.equal(rereads,1);
    assert.deepEqual(actual.squads.filter(s=>s.id!==3),before.squads.filter(s=>s.id!==3));
    const expectedSquad=structuredClone(before.squads[2]);
    if(location==="local")expectedSquad.composition_conflict=null;
    assert.deepEqual(actual.squads[2],expectedSquad);
    assert.deepEqual(actual.historical_plan,before.historical_plan);assert.deepEqual(savedLocal,actual);
    assert.equal(actual.sync.last_error,"squad_freshness_ambiguous","S1/S2 remain pending");
    assert.match(context.squadReviewMessage,location==="local"?/sans écriture cloud/:/confirmée par le cloud/);
  }
});
