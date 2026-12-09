import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {scanSquadId} from "../lib/player-scan-types.js";
import {applyReviewedSquad,reviewedSquadPower,scanFieldDescription,squadPendingDescription,uniqueSquadPending} from "../lib/squad-scan-review.js";
import {publicUiCopy} from "../lib/public-ui-copy.js";
import {createScanReviewDraft,applyOwnedScanReview} from "../lib/scan-review.js";
import {buildScanReviewGroups} from "../lib/scan-review-presentation.js";
import {renderScanReviewMarkup} from "../lib/scan-review-markup.js";
import {stampConfirmedRecord} from "../lib/field-freshness.js";
import {confirmedHeroPower} from "../lib/hero-power.js";
import {normalizeState,mergeNewest} from "../lib/normalize.js";
import {repairLegacySquadIdentity} from "../lib/squad-identity.js";
import {catalogHeroName} from "../lib/heroes.js";
import {translator} from "../i18n.js";
import {recordConfirmedUpgradeScan} from "../lib/player-upgrade-plan.js";
import {reconcileCloudSquads} from "../lib/squad-freshness.js";
import {projectSquads,compareSquadProjections} from "../lib/squad-comparison.js";
import {planSquadReview} from "../lib/squad-review-resolution.js";

const clone=x=>JSON.parse(JSON.stringify(x));
const at="2026-10-07T12:00:00.000Z",old="2026-10-01T12:00:00.000Z";
const names=["Kimberly","Murphy","Marshall","DVA","Stetmann"].map(catalogHeroName);
const heroes=names.map(name=>({name,level:150,stars:5,power:5000000,exclusive:null,awakening:null,gear:"count=4;level=40",updated_at:old,source:"confirmed_manual"}));
const base={player_id:"fixture-a",player:{},squads:[{id:1,power:42,power_sync_status:"confirmed",heroes:clone(heroes),confirmed_composition:names,composition_confirmed_at:old,composition_source:"explicit_confirmation"}],sync:{sources:{}}};
let checks=0;
const check=(label,fn)=>{fn();checks++;console.log(`PASS ${label}`)};
check("partial scan preserves confirmed identities/fields and updates exact hero",()=>{
  const before=JSON.stringify(base),result=applyReviewedSquad(base,{squadId:1,heroes:[{name:names[0],level:155}],updatedAt:at});
  assert.equal(JSON.stringify(base),before);
  assert.equal(result.state.squads[0].heroes[0].level,155);
  assert.equal(result.state.squads[0].heroes[0].power,5000000);
  assert.equal(result.state.squads[0].power,42);
  assert.deepEqual(result.state.squads[0].confirmed_composition,names);
  assert.equal(result.state.squads[0].composition_confirmed_at,old);
  assert.ok(result.pending.some(x=>x.slot===2&&x.field==="name"));
  assert.equal(result.state.hero_profiles[0].level,155);
  assert.equal(result.state.squads[0].heroes[0].field_updated_at.power,old,"omitted confirmed power must not get a fresh scan timestamp");
  const reopened=normalizeState(result.state);
  assert.ok(reopened.squads[0].composition_conflict.scan_pending.length);
  assert.equal(reopened.squads[0].heroes[0].level,155);
});
for(const [label,scanned,reason] of [
  ["missing hero",[{level:170}],"missing"],
  ["unrecognized hero",[{name:"OCR ???",level:170}],"unknown"],
  ["duplicate hero",[{name:names[0],level:170},{name:names[0],power:9}],"duplicate"],
  ["new identity in partial scan",[{name:"Tesla",level:170}],"unlinked"]
]){
  check(label,()=>{
    const result=applyReviewedSquad(base,{squadId:1,heroes:scanned,updatedAt:at});
    assert.equal(result.complete,false);
    for(const [index,hero] of heroes.entries())for(const field of Object.keys(hero))assert.deepEqual(result.state.squads[0].heroes[index][field],hero[field]);
    assert.deepEqual(result.state.squads[0].confirmed_composition,names);
    assert.ok(result.pending.some(x=>x.reason===reason));
  });
}
check("complete composition merges missing secondary fields without erasing confirmations",()=>{
  const result=applyReviewedSquad(base,{squadId:1,heroes:names.map(name=>({name})),updatedAt:at});
  assert.equal(result.complete,true);
  assert.deepEqual(result.state.squads[0].confirmed_composition,names);
  assert.equal(result.state.squads[0].heroes[0].level,150);
  assert.equal(result.state.squads[0].heroes[0].power,5000000);
  assert.ok(result.pending.length);
});
check("zero/unreadable secondary values cannot replace saved fields",()=>{
  const result=applyReviewedSquad(base,{squadId:1,heroes:[{name:names[0],level:0,power:"?"}],updatedAt:at});
  assert.equal(result.state.squads[0].heroes[0].level,150);
  assert.equal(result.state.squads[0].heroes[0].power,5000000);
});
check("composition change keeps the previous total in history unless a new total is confirmed",()=>{
  const changed=names.map(name=>({name}));changed[0]={name:"Tesla"};
  const result=applyReviewedSquad(base,{squadId:1,heroes:changed,updatedAt:at});
  assert.equal(result.state.squads[0].power,null);
  assert.equal(result.state.squads[0].last_confirmed_power,42);
  assert.equal(result.state.squads[0].power_sync_status,"pending");
  const withPower=applyReviewedSquad({...clone(base),squads:[{...clone(base.squads[0]),power:44.43}]},{squadId:1,heroes:changed,updatedAt:at,powerConfirmed:true});
  assert.equal(withPower.state.squads[0].power,44.43);
});
check("older partial hero evidence cannot overwrite a newer manual confirmation",()=>{
  const result=applyReviewedSquad(base,{squadId:1,heroes:[{name:names[0],level:100}],updatedAt:"2026-09-01T00:00:00Z"});
  assert.equal(result.state.squads[0].heroes[0].level,150);
});
check("millions normalization and visible accessible M unit",()=>{
  for(const value of ["44,43","44.43","44,43 M",44430000])assert.equal(reviewedSquadPower(value),44.43);
  for(const value of ["",null,0,"?"])assert.equal(reviewedSquadPower(value),null);
  const groups=buildScanReviewGroups("squad1",{squads:[{power:44430000}]});
  assert.equal(groups[0].rows[0].value,44.43);
  const markup=renderScanReviewMarkup(groups,key=>key,String);
  assert.match(markup.html,/scan_review_label_power \(M\)/);
  assert.match(markup.html,/scanReviewPowerUnit[^>]*> M/);
  assert.match(markup.html,/value="44\.43"/);
  assert.match(markup.html,/type="text"[^>]*inputmode="decimal"/);
});
check("field/hero-specific descriptions",()=>{
  assert.equal(scanFieldDescription(["squads",0,"heroes",2,"level"]),"Escouade 1 · héros 3 · niveau");
  assert.match(squadPendingDescription({slot:2,field:"name",reason:"unknown",value:"OCR ???"}),/Héros 2.*non reconnu.*OCR/);
});
check("review pruning retains the target indices for squads 2, 3 and 4",()=>{
  for(let index=1;index<4;index++){
    const squads=Array.from({length:index+1},(_,i)=>i===index?{power:44.43}:null);
    const result=applyOwnedScanReview({owner:"fixture-a",patch:{squads}},"fixture-a",[{path:["squads",index,"power"],value:"44,43"}]);
    assert.equal(result.patch.squads[index].power,44.43);
    assert.equal(result.patch.squads[0],null);
  }
});

// Exercise the production confirm handler, not a reimplemented UI controller.
// Storage/rendering and generic merge are isolated; OCR, ownership, parsing,
// squad application, field stamping and normalization are the actual modules.
const app=fs.readFileSync("app.js","utf8");
const handler=app.slice(app.indexOf("function confirmScanReview(){"),app.indexOf('$("#confirmScanReviewBtn")?.addEventListener'));
const targetGuard=app.slice(app.indexOf("function requireScanSquadTarget("),app.indexOf("function updateScanCaptureMode("));
const statusHandler=app.slice(app.indexOf("function showSquadScanStatus("),app.indexOf("function confirmScanReview(){"));
function runHandler({patch,edits,owner="fixture-a",current=true,save=true}){
  const error={textContent:"",classList:{remove(){}}},status={textContent:"",dataset:{},replaceChildren(...nodes){this.textContent=nodes.map(node=>node.textContent).join("")}};
  const context=vm.createContext({
    state:clone(base),pendingScanReview:{owner:"fixture-a",type:"squad1",request:{},patch},
    pendingProfileAvatar:null,profileAvatarCropper:{clear(){}},cloudSession:null,
    lang:"fr",scanSquadId,applyOwnedScanReview,applyReviewedSquad,reviewedSquadPower,scanFieldDescription,squadPendingDescription,uniqueSquadPending,publicUiCopy,
    stampConfirmedRecord,confirmedHeroPower,repairLegacySquadIdentity,
    pendingScanOwner:()=>owner,scanRequestIsCurrent:()=>current,scanReviewFormEdits:()=>({edits,issues:[]}),
    $:selector=>selector==="#scanSquadTargetConfirmed"?{checked:true}:selector==="#scanReviewError"?error:selector==="#scanStatus"?status:{classList:{remove(){}}},
    t:translator("fr"),setScanReviewError:key=>{error.textContent=key},
    discardScanReviewDraft:()=>{context.pendingScanReview=null},
    safeClone:clone,emptySquad:()=>({heroes:[]}),
    mergeStateProtected:(previous,incoming)=>{
      const result=clone(previous),row=incoming.squads?.[0];
      if(row)result.squads[0]={...result.squads[0],...row};
      return result;
    },
    recordProgressionSnapshot:()=>{},saveState:()=>save,updateSquadCaptureHelp:()=>{},
    invalidatePlayerAdvice:()=>{},showConfirmedScanStatus:()=>{status.textContent="saved"},
    document:{createTextNode:text=>({textContent:text})},proFeatureAllowed:()=>false
    ,recordConfirmedUpgradeScan,localStorage:{getItem:()=>null,setItem(){}}
  });
  vm.runInContext(`${targetGuard}\n${statusHandler}\n${handler}\nconfirmScanReview()`,context);
  return {state:clone(context.state),pending:context.pendingScanReview,error:error.textContent,status:status.textContent};
}
check("real confirm handler accepts reliable power with missing heroes",()=>{
  const result=runHandler({patch:{squads:[{power:44.43,heroes:[]}]},edits:[{path:["squads",0,"power"],value:"44,43"}]});
  assert.equal(result.error,"");
  assert.equal(result.pending,null);
  assert.equal(result.state.squads[0].power,44.43);
  for(const [index,hero] of heroes.entries())for(const field of Object.keys(hero))assert.deepEqual(result.state.squads[0].heroes[index][field],hero[field]);
  assert.match(result.status,/Scan partiellement enregistré/);
  assert.match(result.status,/Éléments encore à confirmer/);
  assert.doesNotMatch(result.status,/Confirmé|fusionné/i);
});
check("invalid optional hero field stays pending while valid power saves",()=>{
  const patch={squads:[{power:44.43,heroes:[{name:names[0],level:170}]}]};
  const result=runHandler({patch,edits:[{path:["squads",0,"power"],value:"44,43"},{path:["squads",0,"heroes",0,"level"],value:"abc"}]});
  assert.equal(result.error,"");
  assert.equal(result.state.squads[0].power,44.43);
  assert.equal(result.state.squads[0].heroes[0].level,150);
  assert.match(result.status,/Héros 1.*nombre invalide/);
});
check("invalid squad power gives precise blocking error, no overwrite",()=>{
  for(const value of ["abc","0","-2"]){
    const result=runHandler({patch:{squads:[{power:44.43}]},edits:[{path:["squads",0,"power"],value}]});
    assert.match(result.error,/Escouade 1 · puissance/);
    assert.equal(result.state.squads[0].power,42);
    assert.ok(result.pending);
  }
});
check("localized squad input with M suffix safely normalizes before confirmation",()=>{
  const result=runHandler({patch:{squads:[{power:44.43}]},edits:[{path:["squads",0,"power"],value:"44,43 M"}]});
  assert.equal(result.error,"");
  assert.equal(result.state.squads[0].power,44.43);
});
check("individual hero power accepts a localized M unit without silently losing decimal separators",()=>{
  const result=runHandler({patch:{squads:[{power:44.43,heroes:[{name:names[0]}]}]},edits:[{path:["squads",0,"heroes",0,"power"],value:"5,65 M"}]});
  assert.equal(result.error,"");
  assert.equal(result.state.squads[0].heroes[0].power,5650000);
});
check("missing squad power preserves confirmed power",()=>{
  const result=runHandler({patch:{squads:[{power:0,heroes:[{name:names[0],level:155}]}]},edits:[{path:["squads",0,"power"],value:""}]});
  assert.equal(result.error,"");
  assert.equal(result.state.squads[0].power,42);
});
check("a scan with no reliable value remains open with a precise explanation",()=>{
  const result=runHandler({patch:{squads:[{heroes:[]}]},edits:[]});
  assert.match(result.error,/Aucune valeur fiable à confirmer/);
  assert.equal(result.state.squads[0].power,42);
  assert.ok(result.pending);
});
check("owner and capture guards still prevent confirmation",()=>{
  for(const options of [{owner:"fixture-b"},{current:false}]){
    const result=runHandler({patch:{squads:[{power:44.43}]},edits:[],...options});
    assert.equal(result.state.squads[0].power,42);
    assert.equal(result.pending,null);
  }
});
check("storage failure rolls back state and identifies storage",()=>{
  const result=runHandler({patch:{squads:[{power:44.43}]},edits:[],save:false});
  assert.match(result.error,/Enregistrement local impossible/);
  assert.equal(result.state.squads[0].power,42);
  assert.ok(result.pending);
});

const uncertainNames=()=>[...[1,4,5].map(slot=>({slot,field:"name",reason:"uncertain"})),
  ...[1,4,5].map(slot=>({slot,field:"name",reason:"uncertain",value:names[slot-1]}))];
const nameEvidence=()=>names.map(name=>({identity:{candidate:name,requires_confirmation:true}}));
const reviewedHeroes=()=>names.map(name=>({name,level:150,stars:5}));
function datedPendingState(){
  const state=normalizeState(clone(base)),s=state.squads[0];
  s.needs_rescan=true;
  s.composition_conflict={reason:"squad_freshness_ambiguous",status:"needs_verification",
    scan_pending:uncertainNames(),scan_evidence:{observed_at:"2026-09-20T10:00:00.000Z",reviewed_at:"2026-09-20T12:00:00.000Z"},
    identity_history:[{reason:"keep-history"}]};
  return state;
}
const explicitlyReviewed=(input=base,extra={})=>applyReviewedSquad(input,{squadId:1,heroes:reviewedHeroes(),
  updatedAt:at,evidenceAt:at,evidence:nameEvidence(),issues:uncertainNames(),identityReviewConfirmed:true,powerConfirmed:true,...extra});
check("explicit five-name review archives corrected OCR name doubts, not power or EX proof",()=>{
  const input=clone(base);
  for(const h of input.squads[0].heroes){
    h.exclusive=7;h.source="unknown";h.field_source={level:"confirmed_scan",stars:"confirmed_scan"};
    h.field_updated_at={level:old,stars:old};
  }
  const before=JSON.stringify(input),issues=uncertainNames();issues[0].value="Tesla";
  const result=explicitlyReviewed(input,{issues});
  assert.equal(JSON.stringify(input),before);assert.equal(result.complete,true);
  assert.equal(result.pending.some(item=>item.field==="name"),false);
  assert.equal(result.state.squads[0].needs_rescan,false);
  const record=result.state.squads[0].composition_conflict.identity_history.find(r=>r.reason==="scan_identity_review");
  assert.deepEqual(record.alerts,issues);assert.deepEqual(record.names,names);
  const projected=projectSquads(result.state.squads).rows[0];
  assert.ok(projected.categories.power.heroes.every(row=>row.confirmed===false));
  assert.ok(projected.categories.weapons.every(row=>row.confirmed===false));
  assert.ok(result.state.squads[0].heroes.every(h=>h.field_updated_at?.power!==at&&h.field_updated_at?.exclusive!==at));
});
check("partial, unchecked, duplicate, discordant and invalid-slot identity issues remain active",()=>{
  for(const extra of [
    {identityReviewConfirmed:false},{heroes:reviewedHeroes().slice(0,4)},
    {heroes:reviewedHeroes().map((h,i)=>i===1?{...h,name:names[0]}:h)},
    {issues:[{slot:1,field:"name",reason:"conflicting_values",value:"Tesla"}]},
    {issues:[{slot:6,field:"name",reason:"uncertain"}]},
    {issues:[{slot:1,field:"name",reason:"uncertain",active:true}]}
  ]){
    const result=explicitlyReviewed(base,extra);
    assert.ok(result.pending.some(item=>item.field==="name"),JSON.stringify(extra));
    assert.equal(result.state.squads[0].needs_rescan,true);
  }
});
check("five confirmed names do not attest or discard pending levels, unlinked power or EX",()=>{
  const issues=[...uncertainNames(),{slot:2,field:"level",reason:"invalid_number"},
    {slot:3,field:"power",reason:"unlinked"},{slot:4,field:"exclusive",reason:"unreadable"}];
  const result=explicitlyReviewed(base,{issues});
  assert.deepEqual(result.pending,issues.filter(item=>item.field!=="name"));
  assert.equal(result.state.squads[0].needs_rescan,true);
  const original=datedPendingState();
  original.squads[0].composition_conflict.scan_pending.push({slot:3,field:"power",reason:"unlinked"});
  const withPrior=explicitlyReviewed(original);
  assert.ok(withPrior.pending.some(item=>item.field==="power"&&item.reason==="unlinked"));
});
check("reopen and a second confirmed scan do not resurrect corrected name doubts",()=>{
  const first=explicitlyReviewed(datedPendingState()).state,reopened=normalizeState(JSON.parse(JSON.stringify(first)));
  assert.equal(reopened.squads[0].composition_conflict.scan_pending,undefined);
  const second=explicitlyReviewed(reopened,{updatedAt:"2026-10-08T12:00:00.000Z",evidenceAt:"2026-10-08T11:59:00.000Z"});
  assert.equal(second.pending.some(item=>item.field==="name"),false);
  assert.ok(second.state.squads[0].composition_conflict.identity_history.length>=reopened.squads[0].composition_conflict.identity_history.length);
  const unchecked=explicitlyReviewed(reopened,{identityReviewConfirmed:false});
  assert.ok(unchecked.pending.some(item=>item.field==="name"));
});
check("new explicit same-slot composition beats proven older name alerts in either cloud merge direction",()=>{
  const stale=datedPendingState(),fresh=explicitlyReviewed(base).state;
  stale.updated_at="2030-01-01T00:00:00.000Z"; // Envelope age is not composition proof.
  const before=JSON.stringify({stale,fresh});
  for(const [a,b] of [[fresh,stale],[stale,fresh]]){
    const merged=mergeNewest(a,b),synced=reconcileCloudSquads(a,b,merged).state;
    for(const state of [merged,synced]){
      assert.equal(state.squads[0].composition_conflict.scan_pending,undefined);
      assert.equal(state.squads[0].composition_conflict.reason,undefined);
      assert.equal(state.squads[0].composition_confirmed_at,at);
      assert.equal(state.squads[0].needs_rescan,false);
      assert.ok(state.squads[0].composition_conflict.identity_history.some(r=>r.reason==="superseded_scan_name_alerts"));
      // Existing merge bookkeeping may materialize field_source for empty flags;
      // no gameplay, identities, conflicts or values in other squads may change.
      const withoutBookkeeping=rows=>rows.map(({field_source,...row})=>row);
      assert.deepEqual(withoutBookkeeping(state.squads.slice(1)),withoutBookkeeping(normalizeState(base).squads.slice(1)));
    }
    assert.equal(merged.squads[0].needs_rescan,false);
    assert.equal(mergeNewest(merged,stale).squads[0].composition_conflict.scan_pending,undefined);
  }
  assert.equal(JSON.stringify({stale,fresh}),before);
});
check("already receipted metadata-only resolution prevents an identical old marker from returning",()=>{
  const local=datedPendingState(),cloud=datedPendingState();
  cloud.squads[0].composition_confirmed_at="2026-10-02T12:00:00.000Z";
  for(const state of [local,cloud])for(const h of state.squads[0].heroes){
    h.gear=null;h.field_source={level:"confirmed_scan",stars:"confirmed_scan"};
    h.field_updated_at={level:old,stars:old};h.source="unknown";
  }
  const stale=clone(cloud),plan=planSquadReview({cloudState:cloud,owner:cloud.player_id,revision:at,expectedRevision:at,
    squadId:1,localSquad:local.squads[0],reviewedFields:[],now:"2026-10-09T12:00:00.000Z",reviewMode:"confirmation_date",
    compare:(a,b,id)=>compareSquadProjections(projectSquads([a]),projectSquads([b]))[id-1]});
  const reordered=value=>Array.isArray(value)?value.map(reordered):value&&typeof value==="object"
    ?Object.fromEntries(Object.entries(value).reverse().map(([key,v])=>[key,reordered(v)])):value;
  for(const [a,b] of [[stale,plan.candidate],[plan.candidate,stale],[reordered(stale),plan.candidate],[plan.candidate,reordered(stale)]]){
    const merged=mergeNewest(a,b),synced=reconcileCloudSquads(a,b,merged).state;
    for(const state of [merged,synced]){
      assert.equal(state.squads[0].composition_conflict.reason,undefined);
      assert.equal(state.squads[0].composition_conflict.scan_pending,undefined);
      assert.ok(state.squads[0].composition_conflict.identity_history.some(r=>r.reason==="confirmation_date_review"));
    }
  }
});
check("concurrent newer scans, partial/contradictory or undated alerts and another account never get silently cleared",()=>{
  const fresh=explicitlyReviewed(base).state;
  for(const change of [
    s=>{s.composition_conflict.scan_evidence.reviewed_at="2026-10-09T12:00:00.000Z";},
    s=>{delete s.composition_conflict.scan_evidence;},
    s=>{s.composition_conflict.scan_pending[0].value="Tesla";},
    s=>{s.composition_conflict.scan_pending.push({slot:2,field:"power",reason:"unlinked"});},
    s=>{s.composition_conflict.scan_pending[0].at="2026-10-09T12:00:00.000Z";},
    s=>{s.heroes[0].field_status={name:"pending"};},
    s=>{s.heroes[0].field_status={name:"resolving"};},
    s=>{s.heroes=s.heroes.slice(0,4);},
    s=>{s.heroes[0].name="Tesla";},
    s=>{s.composition_conflict.scan_evidence.active=true;},
    s=>{s.confirmed_composition[0]="Tesla";s.heroes[0].name="Tesla";},
    s=>{s.composition_conflict.scan_pending={unknown:"legacy"};}
  ]){
    const stale=datedPendingState();change(stale.squads[0]);
    for(const [a,b] of [[fresh,stale],[stale,fresh]]){
      const merged=mergeNewest(a,b);
      assert.ok(merged.squads[0].composition_conflict.scan_pending,`${change}`);
    }
  }
  const stale=datedPendingState();stale.player_id="another-fixture-owner";
  assert.ok(mergeNewest(fresh,stale).squads[0].composition_conflict.scan_pending);
});
check("a future concurrent scan retains its pending entries and original evidence clock",()=>{
  const input=datedPendingState(),future="2026-10-10T12:00:00.000Z";
  input.squads[0].composition_conflict.scan_evidence.reviewed_at=future;
  const result=explicitlyReviewed(input);
  assert.ok(result.pending.some(item=>item.field==="name"));
  assert.equal(result.state.squads[0].composition_conflict.scan_evidence.reviewed_at,future);
  for(const [a,b] of [[input,explicitlyReviewed(base).state],[explicitlyReviewed(base).state,input]]){
    const merged=mergeNewest(a,b);
    assert.ok(merged.squads[0].composition_conflict.scan_pending.length>=6);
    assert.equal(merged.squads[0].composition_conflict.scan_evidence.reviewed_at,future);
  }
});
check("evidence or a past archive alone cannot erase an unexplained new rescan flag",()=>{
  const stale=datedPendingState(),fresh=explicitlyReviewed(base).state;
  delete stale.squads[0].composition_conflict.scan_pending;
  delete stale.squads[0].composition_conflict.reason;
  delete stale.squads[0].composition_conflict.status;
  const merged=mergeNewest(fresh,stale);
  assert.equal(merged.squads[0].composition_conflict.identity_history.some(r=>r.reason==="superseded_scan_name_alerts"),false);
  const archived=mergeNewest(fresh,datedPendingState()),unknown=clone(archived);
  unknown.squads[0].needs_rescan=true;
  unknown.squads[0].field_updated_at={needs_rescan:"2026-10-11T12:00:00.000Z"};
  const restored=mergeNewest(archived,unknown);
  assert.equal(restored.squads[0].needs_rescan,true);
});
console.log(`PASS ${checks} squad review scenarios`);
