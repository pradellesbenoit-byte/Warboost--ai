import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {publicAccountSyncKind} from "../lib/account-sync-feedback.js";
import {translator} from "../i18n.js";

const app=fs.readFileSync("app.js","utf8");
function source(name){
  const start=app.search(new RegExp(`(?:async )?function ${name}\\(`));
  assert.ok(start>=0,name);
  const line=app.slice(start,app.indexOf("\n",start));
  return line.endsWith("}")?line:app.slice(start,app.indexOf("\n}",start)+2);
}
// Small DOM fixture: the production render/click functions are executed, not
// copied or replaced. No browser account, transport, or storage is involved.
class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.listeners={};this.textContent="";this.className="";this.id="";}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}
  insertAdjacentElement(position,node){assert.equal(position,"afterend");const p=this.parent,i=p.children.indexOf(this);node.parent=p;p.children.splice(i+1,0,node);}
  setAttribute(key,value){this.attrs[key]=value;}
  addEventListener(key,fn){this.listeners[key]=fn;}
  click(){return this.listeners.click?.({preventDefault(){}});}
  get classList(){return {add:(key)=>{this.className+=" "+key;},toggle:()=>{}};}
}
let count=0;
async function test(name,fn){await fn();count++;console.log("PASS "+name);}
const internalIds=["accountSquadReviewDiagnostic","accountSaveDiagnostic","accountSyncCheckBtn",
  "squadCompareControls","squadCompareResult","squadGearRepairControls"];
function fixture({lang="fr",role="R1",logged=true,pro=false,expired=false,owner="fixture-owner"}={}){
  const root=new Element("main"),status=new Element("p");status.id="betaAccessStatus";root.append(status);
  const find=id=>{
    const walk=node=>node.id===id?node:node.children.map(walk).find(Boolean);
    return walk(root);
  };
  for(const id of internalIds){const node=new Element("details");node.id=id;node.textContent="INTERNAL_REVISION_SUPPORT_CODE";root.append(node);}
  let contacts=0;const support=new Element("button");support.id="supportBtn";
  support.addEventListener("click",()=>{contacts++;});root.append(support);
  let requests=0,finished=0;
  const ctx={
    cloudSession:logged?{user:{id:"fixture-owner"},access_token:"synthetic-not-a-token",expires_at:(Date.now()+(expired?-60000:3600000))/1000}:null,
    state:{player_id:owner,player:{role},sync:{},squads:[{composition_conflict:{reason:"squad_freshness_ambiguous"}}]},
    betaState:{enforced:true,access_status:"allowed",allowed:true},proState:{active:pro,beta:!pro},
    cloudRevision:"2026-11-29T12:00:00.000Z",accountSaveBusy:false,cloudDirty:false,
    accountSyncCheckBusy:false,cloudProfileVerified:true,cloudHydrationPending:false,
    accountSyncOperations:{snapshot:()=>({save:ctx.write})},
    confirmedWriteReceipt:operation=>operation?.receipt||null,
    sessionApplyKey:s=>s?.access_token||"",publicAccountSyncKind,
    currentAccountSyncView:()=>ctx.view,
    runtimeAccessState:()=>({phase:"ready",logged,consented:true}),
    betaAccessAllowed:()=>true,betaConsentAccepted:()=>true,betaCodeVisible:()=>false,betaPrivateDataVisible:()=>true,
    lastBootstrapFailure:()=>({stage:"INTERNAL_BOOTSTRAP_STAGE"}),t:translator(lang),
    $:selector=>find(selector.slice(1))||null,$$:()=>[],
    document:{createElement:tag=>new Element(tag)},
    squadCompareLoading:{finish:()=>{finished++;}},gearRepairLoading:{finish:()=>{finished++;}},
    fetchSessionCritical:async()=>{requests++;throw Error("must not request");},
    fetchJsonBounded:async()=>{requests++;throw Error("must not request");},
    localStorage:{getItem:()=>"admin",setItem(){throw Error("must not persist");}},
    location:{search:"?admin=1&diagnostics=1"},squadReviewPending:false,
    squadComparison:{view:()=>({})},syncSquadReviewUi:()=>({operations:{}}),
    squadReviewUi:{},squadReviewMessage:""
  };
  ctx.view={kind:"unknown",pending:false,localKind:"clear",lastConfirmedAt:"2020-01-01T00:00:00.000Z"};
  vm.createContext(ctx);
  const contextStart=app.indexOf("const squadReadContext="),contextEnd=app.indexOf("\nasync function readOwnSquadsForPreview",contextStart);
  vm.runInContext(["accountTechnicalToolsAllowed","betaAccessMessage","publicAccountSaveKind","renderPublicAccountSaveStatus",
    "accountSyncMessage","renderAccountSaveDiagnostic","renderGearRepairControls","renderSquadComparisonControls",
    "renderAccountSquadReviewDiagnostic","checkAccountCloudStatus","submitSquadConflictResolution","readOwnSquadsForPreview","renderBeta"
  ].map(source).join("\n")+"\n"+app.slice(contextStart,contextEnd),ctx);
  return {ctx,root,find,get requests(){return requests;},get contacts(){return contacts;},get finished(){return finished;}};
}
await test("public account DOM excludes all technical panels for guest, Free/PRO, R1–R5 and alleged client admin",()=>{
  for(const logged of [false,true])for(const pro of [false,true])for(const role of ["R1","R2","R3","R4","R5","admin","support"]){
    const f=fixture({logged,pro,role}),before=JSON.stringify(f.ctx.state);
    f.ctx.renderBeta();
    for(const id of internalIds)assert.equal(f.find(id),undefined,id);
    assert.ok(f.find("accountPublicSaveStatus"));
    assert.ok(f.find("accountPublicSupportLink"));
    assert.equal(JSON.stringify(f.ctx.state),before);assert.equal(f.requests,0);
    assert.equal(f.ctx.accountTechnicalToolsAllowed(),false);
    assert.equal(f.finished,2);
  }
});
await test("three public statuses render in FR/EN, only a verified current write can say saved",()=>{
  for(const lang of ["fr","en"]){
    const f=fixture({lang}),t=translator(lang);
    f.ctx.renderBeta();
    assert.equal(f.find("accountPublicSaveText").textContent,t("account_public_pending"));
    const revision=f.ctx.cloudRevision;
    f.ctx.view={kind:"verified",localKind:"clear",pending:false,confirmedAt:revision};
    f.ctx.renderBeta();
    assert.equal(f.find("accountPublicSaveText").textContent,t("account_public_pending"),"old confirmation is not current receipt");
    f.ctx.write={receipt:{revision}};f.ctx.renderBeta();
    assert.equal(f.find("accountPublicSaveText").textContent,t("account_public_confirmed"));
    f.ctx.state.sync.last_error="INTERNAL_SQL_FAILURE";f.ctx.renderBeta();
    assert.equal(f.find("accountPublicSaveText").textContent,t("account_public_review"));
    assert.ok(f.find("accountPublicSaveStatus").className.includes("warn"));
    assert.equal(f.ctx.accountSyncMessage(),t("account_public_review"));
    assert.doesNotMatch(f.find("accountPublicSaveHelp").textContent,/SQL|REVISION|support.code|2026/i);
    f.find("accountPublicSupportLink").click();assert.equal(f.contacts,1);
  }
});
await test("failures, offline, pending writes and historical receipts never produce false success",()=>{
  const f=fixture(),revision=f.ctx.cloudRevision;f.ctx.write={receipt:{revision}};
  for(const kind of ["auth","forbidden","network","timeout","server","unconfirmed","conflict","database_permissions","database_schema","database_sql"]){
    f.ctx.view={kind,localKind:kind,pending:false,confirmedAt:revision};
    assert.equal(f.ctx.publicAccountSaveKind(),"review");
  }
  f.ctx.view={kind:"verified",localKind:"clear",pending:false,confirmedAt:revision};
  f.ctx.cloudDirty=true;assert.equal(f.ctx.publicAccountSaveKind(),"pending");f.ctx.cloudDirty=false;
  f.ctx.accountSaveBusy=true;assert.equal(f.ctx.publicAccountSaveKind(),"pending");f.ctx.accountSaveBusy=false;
  f.ctx.write.receipt.revision="2020-01-01T00:00:00.000Z";assert.equal(f.ctx.publicAccountSaveKind(),"pending");
  f.ctx.state.sync.last_save_attempt={kind:"network"};assert.equal(f.ctx.publicAccountSaveKind(),"review");
});
await test("expired, missing and changed sessions cannot retain another account's success or diagnostics",()=>{
  const f=fixture(),revision=f.ctx.cloudRevision;
  f.ctx.view={kind:"verified",localKind:"clear",pending:false,confirmedAt:revision};f.ctx.write={receipt:{revision}};
  assert.equal(f.ctx.publicAccountSaveKind(),"confirmed");
  f.ctx.cloudSession.user.id="second-fixture";f.ctx.renderBeta();
  assert.equal(f.ctx.publicAccountSaveKind(),"review");
  f.ctx.cloudSession=null;f.ctx.renderBeta();assert.equal(f.ctx.publicAccountSaveKind(),"review");
  const expired=fixture({expired:true});assert.equal(expired.ctx.publicAccountSaveKind(),"review");
  f.ctx.cloudSession=undefined;f.ctx.renderBeta();
  for(const id of internalIds)assert.equal(f.find(id),undefined);
});
await test("restore warnings remain visible without disclosing internal bootstrap stages",()=>{
  const f=fixture();f.ctx.betaState.restore_error="INTERNAL_ERROR";f.ctx.cloudProfileVerified=false;
  f.ctx.renderBeta();
  assert.doesNotMatch(f.find("betaAccessStatus").textContent,/INTERNAL/);
  assert.equal(f.ctx.publicAccountSaveKind(),"review");
  assert.ok(f.find("accountPublicSaveHelp").textContent);
});
await test("detached or manually invoked technical handlers refuse without transport or profile writes",async()=>{
  const f=fixture(),before=JSON.stringify(f.ctx.state);
  await f.ctx.checkAccountCloudStatus();
  await assert.rejects(f.ctx.readOwnSquadsForPreview(),/account_diagnostics_unavailable/);
  await f.ctx.submitSquadConflictResolution(2);
  f.ctx.renderGearRepairControls();
  assert.equal(f.requests,0);assert.equal(JSON.stringify(f.ctx.state),before);
});
await test("existing server support-admin authorization and owner/RLS safeguards remain separate and intact",()=>{
  const support=fs.readFileSync("api/support.js","utf8"),server=fs.readFileSync("api/state.js","utf8");
  const adminEmails=support.match(/function adminEmails\(\)\{[^\n]+\}/)?.[0],
    isAdmin=support.match(/function isAdmin\(user\)\{[^\n]+\}/)?.[0];
  assert.ok(adminEmails&&isAdmin);
  const ctx=vm.createContext({process:{env:{WARBOOST_SUPPORT_ADMINS:"staff@example.test"}}});
  vm.runInContext(adminEmails+"\n"+isAdmin,ctx);
  assert.equal(ctx.isAdmin({email:"staff@example.test"}),true);
  assert.equal(ctx.isAdmin({email:"ordinary@example.test",role:"R5",admin:true}),false);
  assert.match(support,/await requireUser\(req\),admin=isAdmin\(user\)/);
  assert.match(support,/\(wantAdmin\|\|wantInvites\)&&!admin/);
  const status=server.slice(server.indexOf('req.query?.action==="sync_status"'),server.indexOf('req.query?.action==="sync_status"')+1100);
  assert.match(status,/await requireUser\(req\)/);assert.match(status,/BETA_CONSENT_VERSION/);
  assert.match(status,/getProfileForUser\(String\(user.id\),access/);
  assert.doesNotMatch(status,/\b(PATCH|POST|upsert|putProfile)\b/);
  const sql=fs.readFileSync("supabase/migration_v2_5_3.sql","utf8");
  assert.match(sql,/wb1_profiles_select_own[\s\S]*?player_id=auth.uid\(\)::text/);
});
console.log(`PASS ${count} public account UX/security groups; simulated DOM/sessions, no live data or writes.`);
