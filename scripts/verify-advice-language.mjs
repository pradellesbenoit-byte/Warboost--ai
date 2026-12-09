import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {renderAccountDeletionCopy} from "../lib/account-deletion-ui.js";
import {adviceLanguage,adviceLanguageCopy,adviceTextLanguageMatches,adviceResponseLanguageMatches,hqPrerequisiteLabel} from "../lib/advice-language.js";
import {resolveLanguage,localeFor,dirFor,translator,LANGUAGES} from "../i18n.js";
import {createAdviceHandler,buildPlayerAnalysis,buildShopAdvice,buildScopedPlayerAdviceState,buildSevenDayPlan,buildCrossDomain} from "../api/advice.js";
import {buildGlobalDiagnostic} from "../lib/player-global-diagnostic.js";
import {renderGlobalDiagnostic} from "../lib/player-global-diagnostic-ui.js";
import {renderDiagnosticShop} from "../lib/diagnostic-shop-ui.js";
import {buildDiagnosticShop} from "../lib/diagnostic-shop.js";
import {buildTechnologyAdvice} from "../lib/technology-advisor.js";
import {buildHqProgressionIntel} from "../lib/hq-progression-reference.js";
import {publicUiCopy,publicUiGroup} from "../lib/public-ui-copy.js";
import {resourceAcquisitionForPriority} from "../lib/resource-acquisition.js";
import {makePlayerUpgradePlan,writePlayerUpgradePlan,readPlayerUpgradePlan,playerUpgradePlanViewState,
  playerUpgradePlanContextSignature,confirmedUpgradePlanComposition,hasCurrentUpgradePlanConflict} from "../lib/player-upgrade-plan.js";
import {playerAdviceInputSignature} from "../lib/player-advice-signature.js";
import {withAdviceCopyScope} from "../server/advice-copy-context.js";
import {adviceRequestFailure,adviceRequestFailureMessage} from "../lib/advice-request.js";
import {lastWarRuleContext} from "../lib/last-war-rules.js";
import {verifyLocalizedManifest} from "../lib/localized-message.js";
import {renderKnowledgeGuidance} from "../lib/knowledge-guidance-ui.js";
import {buildKnowledgeGuidance,presentKnowledgeGuidance} from "../lib/knowledge-guidance.js";
import {createLocalizedMessages} from "../lib/localized-message.js";
import {adviceVariants} from "./fixtures/advice-variants.mjs";

const app=fs.readFileSync("app.js","utf8"),api=fs.readFileSync("api/advice.js","utf8"),now=new Date().toISOString();
const names=["Carlie","Lucius","Morrison","DVA","Skyler"];
function stateFor(owner="fixture-owner"){
  return {player_id:owner,diagnostic_squad_id:1,player:{name:"山田",hq_level:33,hq_level_source:"confirmed_scan",hq_level_confirmed_at:now},
    player_context:{objective:"balanced"},squads:Array.from({length:4},(_,i)=>({id:i+1,name:`Squad ${i+1}`,
      composition_source:"explicit_confirmation",composition_confirmed_at:now,last_confirmed_scan_at:now,
      confirmed_composition:[...names],power:40,updated_at:now,needs_rescan:false,
      heroes:names.map(name=>({name,level:150,stars:5,exclusive:7,gear:null,updated_at:now,
        field_updated_at:{level:now,stars:now,exclusive:now},field_source:{level:"confirmed_scan",stars:"confirmed_scan",exclusive:"confirmed_scan"}}))})),
    technology:{branches:{}},shop:{offers:[]},resources:{},drone:{}};
}
const memory=()=>{
  const values=new Map();return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))};
};
function analysisFor(state,locale){
  const scoped=buildScopedPlayerAdviceState(state,state.diagnostic_squad_id,state.player_id);
  const analysis=buildPlayerAnalysis(scoped.state,locale,scoped.reviewContext);
  analysis.global_diagnostic=buildGlobalDiagnostic(scoped.state,analysis,locale);
  analysis.locale=adviceLanguage(locale);return analysis;
}
function responseFor(state,locale){const analysis=analysisFor(state,locale);return {ok:true,locale:analysis.locale,analysis};}
function source(name){
  const start=app.search(new RegExp(`(?:async )?function ${name}\\(`));assert.ok(start>=0,name);
  const line=app.slice(start,app.indexOf("\n",start));
  return line.endsWith("}")?line:app.slice(start,app.indexOf("\n}",start)+2);
}
let checks=0;
async function check(label,fn){await fn();checks++;console.log("PASS "+label);}

await check("all 23 explicit choices retain their codes and ignore the player's name",()=>{
  assert.equal(resolveLanguage("fr"),"fr");assert.equal(resolveLanguage("en-GB"),"en-GB");assert.equal(resolveLanguage("ja"),"ja");
  assert.equal(adviceLanguage("fr-FR"),"fr");assert.equal(adviceLanguage("en-US"),"en-US");
  for(const [code]of LANGUAGES)if(code!=="auto")assert.equal(adviceLanguage(code),code);
  assert.match(adviceLanguageCopy("ja").unavailable,/[ぁ-んァ-ン]/);
  assert.equal(adviceTextLanguageMatches({title:"専用武器 · Lucius"},"fr"),false);
  assert.equal(adviceTextLanguageMatches({action:"Refresh Lucius data before: 選択されたTOP 3"},"en"),false);
  assert.equal(adviceTextLanguageMatches({title:"Universal exclusive-weapon shards"},"fr"),false);
  assert.equal(adviceTextLanguageMatches({title:"Exclusive weapon · Lucius"},"fr"),false);
});
await check("FR and EN diagnostics/shop output remain monolingual without changing hero identities or selected squad",()=>{
  const state=stateFor(),before=JSON.stringify(state);
  for(const locale of ["fr","en-GB"]){
    const reply=responseFor(state,locale),analysis=reply.analysis;
    assert.equal(adviceResponseLanguageMatches(reply,locale,state),true);
    assert.ok(analysis.global_diagnostic.priorities.length);
    const html=renderGlobalDiagnostic(analysis.global_diagnostic,{locale})+
      renderDiagnosticShop(buildDiagnosticShop(analysis,state,locale),{locale});
    assert.doesNotMatch(html,/[\u3040-\u30ff\u3400-\u9fff]/u);
    assert.match(html,locale==="fr"?/Priorités|priorités/:/Your priorities/);
    if(locale==="fr")assert.doesNotMatch(html,/Your priorities|PLAYER GUIDE|What to buy in Last War/);
    assert.deepEqual(state.squads[0].heroes.map(h=>h.name),names);
  }
  const ja=renderGlobalDiagnostic(responseFor(state,"fr").analysis.global_diagnostic,{locale:"ja"})+
    renderDiagnosticShop([{title:"English offer"}],{locale:"ja"});
  assert.match(ja,/[ぁ-んァ-ン]/);assert.doesNotMatch(ja,/English offer|Your priorities|PLAYER GUIDE/);
  assert.equal(JSON.stringify(state),before);
});
const apiReplies=new Map();
await check("metadata accepts only closed engine codes, never arbitrary advice disguised as missing fields or prerequisites",()=>{
  const state=stateFor(),messages=createLocalizedMessages("ja");
  const data=buildKnowledgeGuidance(state,{});
  assert.ok(presentKnowledgeGuidance(data,messages).missing_fields.length);
  for(const missing of [["UNTRANSLATED ADVICE"],["gear:Unknown Hero"],["gear:"],["level:wrong"]])
    assert.throws(()=>presentKnowledgeGuidance({...data,missing},messages),/untyped_message_text/);
  assert.throws(()=>presentKnowledgeGuidance({...data,recommendations:[
    {prerequisite:"UNTRANSLATED ENGLISH ADVICE"}
  ]},messages),/untyped_message_text/);
});
await check("the complete authenticated API handler, real rules/knowledge and serialized manifest work in all 23 locales",async()=>{
  for(const locale of LANGUAGES.map(([code])=>code).filter(code=>code!=="auto")){
    const state=stateFor(),before=JSON.stringify(state);let result,status=0,authCalls=0;
    const res={status:n=>{status=n;return res;},json:value=>{result=value;return value;}};
    const handler=createAdviceHandler({authenticate:async(_req,options)=>{
      authCalls++;assert.deepEqual(options,{consent:true,pro:true});return {user:{id:state.player_id}};
    }});
    await handler({method:"POST",body:{scope:"player",state,locale,squad_id:1}},res);
    assert.equal(status,200,`${locale}: ${JSON.stringify(result)}`);
    assert.equal(authCalls,1);
    result=JSON.parse(JSON.stringify(result)); // Match the actual HTTP boundary.
    assert.equal(adviceResponseLanguageMatches(result,locale,state),true);
    assert.equal(verifyLocalizedManifest(result.analysis,locale),true);
    assert.ok(result.analysis.knowledge_guidance.missing_fields.length);
    assert.ok(result.analysis.knowledge_guidance.discoveries.length);
    assert.ok(result.analysis.last_war_rules.rules.ammo_bonanza.facts.supporting_source.source_title);
    assert.equal(result.analysis.last_war_rules.rules.crystal_shop.provenance.source_title,
      lastWarRuleContext().rules.crystal_shop.provenance.title);
    const guidanceHtml=renderKnowledgeGuidance(result.analysis.knowledge_guidance,{locale});
    for(const row of result.analysis.knowledge_guidance.discoveries)
      assert.ok(!guidanceHtml.includes(row.original_title)||row.original_title===row.title);
    for(const field of ["shop","seven_day_plan","hq_progression_reference","knowledge_guidance"]){
      const tampered=structuredClone(result);
      tampered.analysis[field]={...tampered.analysis[field],action:"UNTRANSLATED ENGLISH ADVICE"};
      assert.equal(adviceResponseLanguageMatches(tampered,locale,state),false,field);
    }
    apiReplies.set(locale,result);
    assert.equal(JSON.stringify(state),before);
  }
});
await check("legacy v2 plans in another/mixed/unknown language are preserved byte-for-byte and purchases remain blocked",()=>{
  for(let id=1;id<=4;id++){
    const state=stateFor(),storage=memory();state.diagnostic_squad_id=id;
    const plan=makePlayerUpgradePlan({analysis:analysisFor(state,"fr"),state,ownerId:state.player_id,locale:"fr"});
    assert.ok(plan);assert.equal(writePlayerUpgradePlan(storage,state.player_id,id,plan),true);
    const before=[...storage.values.entries()];
    for(const locale of ["en-GB","ja"]){
      const view=playerUpgradePlanViewState(readPlayerUpgradePlan(storage,state.player_id,id),{ownerId:state.player_id,squadId:id,state,locale});
      assert.equal(view.language_mismatch,true);assert.equal(view.blocks_purchases,true);assert.equal(view.improvements.length,0);
    }
    const mixed=structuredClone(plan);mixed.improvements[0].action="Refresh Lucius data before: 選択されたTOP 3";
    assert.equal(playerUpgradePlanViewState(mixed,{ownerId:state.player_id,squadId:id,state,locale:"fr"}).language_mismatch,true);
    const old=structuredClone(plan);delete old.locale;
    assert.equal(playerUpgradePlanViewState(old,{ownerId:state.player_id,squadId:id,state,locale:"fr"}).language_mismatch,true);
    assert.deepEqual([...storage.values.entries()],before);
    assert.equal(readPlayerUpgradePlan(storage,"second-owner",id),null);
    assert.equal(playerUpgradePlanViewState(plan,{ownerId:"second-owner",squadId:id,state,locale:"fr"}).visible,false);
  }
});
await check("explicit successful regeneration archives the exact previous-language plan, without changing scan/reminder dates",()=>{
  const state=stateFor(),storage=memory(),owner=state.player_id,before=JSON.stringify(state);
  const old=makePlayerUpgradePlan({analysis:analysisFor(state,"en-GB"),state,ownerId:owner,locale:"en-GB"});
  assert.ok(writePlayerUpgradePlan(storage,owner,1,old));
  const raw=[...storage.values.values()][0];
  const fresh=makePlayerUpgradePlan({analysis:analysisFor(state,"fr"),state,ownerId:owner,locale:"fr"});
  assert.ok(writePlayerUpgradePlan(storage,owner,1,fresh));
  assert.equal(readPlayerUpgradePlan(storage,owner,1).locale,"fr");
  assert.equal([...storage.values.entries()].filter(([key])=>key.includes(":language-archive:")).length,1);
  assert.ok([...storage.values.values()].includes(raw));
  assert.equal(JSON.stringify(state),before);
});
await check("actual plan DOM renderer offers a localized AI-only refresh, never a forced FR/EN choice",()=>{
  const state=stateFor(),storage=memory(),owner=state.player_id,before=JSON.stringify(state);
  const old=makePlayerUpgradePlan({analysis:analysisFor(state,"en-GB"),state,ownerId:owner,locale:"en-GB"});
  assert.ok(writePlayerUpgradePlan(storage,owner,1,old));
  const original=[...storage.values.entries()];
  for(const lang of ["fr","ja"]){
    const nodes=new Map(),node=()=>({innerHTML:"",textContent:"",value:"1",classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,replaceChildren(){this.innerHTML="";}});
    for(const id of ["playerUpgradePlan","playerUpgradePlanContent","playerUpgradePlanStatus","playerUpgradeReminder",
      "playerUpgradeSquadSelect","playerUpgradePlanTitle","proPriorityPanel"])nodes.set(id,node());
    let labels,click,refreshes=0,preferenceWrites=0;
    nodes.get("playerUpgradePlan").addEventListener=(_event,handler)=>{click=handler;};
    const ctx={lang,state,localStorage:storage,cloudSession:{user:{id:owner}},document:{activeElement:null},
      adviceLanguage,adviceLanguageCopy,t:translator(lang),locale:localeFor(lang),esc:String,
      playerUpgradeDisclosure:{refresh(value){labels=value;}},betaPrivateDataVisible:()=>true,proFeatureAllowed:()=>true,playerAdvicePendingSignature:"",
      readPlayerUpgradePlan,playerUpgradePlanContextSignature,playerUpgradePlanViewState,confirmedUpgradePlanComposition,
      hasCurrentUpgradePlanConflict,upgradeReminderForSquad:()=>({visible:false}),$:key=>nodes.get(key.slice(1))||null,
      requirePro:()=>true,runPlayerAdvice:()=>{refreshes++;},LANG_KEY:"fixture-language",
      safeLocalSet:(key,value)=>{assert.equal(key,"fixture-language");assert.equal(value,"fr");preferenceWrites++;}};
    ctx.applyLanguage=()=>{ctx.lang=ctx.languageChoice;ctx.t=translator(ctx.lang);ctx.renderPlayerUpgradePlan();};
    // The real page applies data-i18n before rendering the dynamic plan.
    nodes.get("playerUpgradePlanTitle").textContent=translator(lang)("upgrade_plan_title");
    vm.createContext(ctx);vm.runInContext(source("renderPlayerUpgradePlan"),ctx);
    const start=app.indexOf('$("#playerUpgradePlan")?.addEventListener("click",event=>{');
    assert.ok(start>=0);
    vm.runInContext(app.slice(start,app.indexOf("\n});",start)+4),ctx);
    ctx.renderPlayerUpgradePlan();
    const html=nodes.get("playerUpgradePlanContent").innerHTML;
    assert.doesNotMatch(html,/Refresh Lucius|Next move|Exclusive weapon|What to buy/);
    if(lang==="fr"){assert.match(html,/plan enregistré est dans une autre langue/);assert.match(html,/aucun nouveau scan/);assert.match(html,/data-upgrade-plan-regenerate/);assert.match(labels.open,/Ouvrir/);}
    else{assert.match(html,/[ぁ-んァ-ン]/);assert.doesNotMatch(html,/data-advice-language=/);assert.match(nodes.get("playerUpgradePlanTitle").textContent,/[ァ-ン]/);assert.match(labels.open,/開く/);}
    click({target:{closest:selector=>selector==="[data-upgrade-plan-regenerate]"?{}:null}});
    assert.equal(refreshes,1);
    assert.equal(preferenceWrites,0);
    assert.equal(ctx.lang,lang);
  }
  assert.deepEqual([...storage.values.entries()],original);assert.equal(JSON.stringify(state),before);
});
function uiFixture(selected=1,activeLocale="fr",inputState=null){
  const state=inputState?structuredClone(inputState):stateFor(),storage=memory();state.diagnostic_squad_id=selected;let resolve,requests=0,writes=0,renders=0;
  const deferred=new Promise(r=>{resolve=r;}),nodes=new Map();
  const node=(text="")=>({textContent:text,dataset:{},disabled:false,innerHTML:"",
    classList:{add(){},remove(){},contains(){return false;}},setAttribute(){}});
  for(const id of ["playerAdviceBtn","shopAdviceBtn","proPriorityPanel","playerSyncInfo"])nodes.set(id,node());
  nodes.set("playerUpgradeSquadSelect",{value:String(selected)});
  const ctx={state,lang:activeLocale,locale:localeFor(activeLocale),languageChoice:activeLocale,t:translator(activeLocale),LANGUAGES,resolveLanguage,localeFor,dirFor,translator,
    cloudSession:{user:{id:state.player_id},access_token:"synthetic"},sessionApplyKey:s=>s?.access_token||"",
    localStorage:storage,structuredClone,requirePro:()=>true,confirmedUpgradePlanComposition,hasCurrentUpgradePlanConflict,
    playerAdvicePendingSignature:"",playerAdviceRenderedSignature:"",playerAdviceGeneration:0,playerAdviceHasRun:false,
    playerAdviceInputSignature,playerUpgradePlanContextSignature,adviceLanguage,adviceLanguageCopy,adviceResponseLanguageMatches,
    adviceRequestFailure,adviceRequestFailureMessage,
    currentPlayerAdviceAnalysis:null,currentAcquisitionViews:[],activeAcquisitionShopView:null,
    beginActiveLoadingOperation:()=>()=>{},authHeaders:()=>({}),
    fetchJsonBounded:async(url,options)=>{assert.equal(url,"/api/advice");assert.equal(JSON.parse(options.body).locale,activeLocale);assert.equal(JSON.parse(options.body).squad_id,selected);requests++;return deferred;},
    renderProPriority:()=>{renders++;},renderPlayerUpgradePlan(){},resourceAcquisitionForPriority,makePlayerUpgradePlan,
    writePlayerUpgradePlan:(...args)=>{writes++;return writePlayerUpgradePlan(...args);},playerUpgradeDisclosure:{openResult(){}},
    $:selector=>nodes.get(selector.slice(1))||null,$$:()=>[],renderAccountDeletionCopy,document:{documentElement:{},getElementById:id=>nodes.get(id)},
    analysisIndicator:{cancel(){}},diagnosticDisclosures:{capture(){}},queueMicrotask:fn=>{throw Error("No automatic extra analysis");},
    renderScanTypeOptions(){},renderClock(){},render(){},renderAuth(){},renderBeta(){},renderPro(){},renderVoiceSettings(){},renderSupportAccess(){},renderSupportTickets(){}
  };
  vm.createContext(ctx);vm.runInContext(["requestAdvice","resetPlayerAdviceButtons","invalidatePlayerAdvice","runPlayerAdvice","applyLanguage"].map(source).join("\n"),ctx);
  return {ctx,state,storage,nodes,resolve,get requests(){return requests;},get writes(){return writes;},get renders(){return renders;}};
}
await check("varied VS, season, Drone, gear and shop responses pass the actual client request/save pipeline without rescanning",async()=>{
  let passed=0;
  for(const locale of ["fr","ja","zh","es","de","ar","en-GB"]){
    for(const {id,state}of adviceVariants().filter(row=>[
      "vs-trend","season7-active","drone-top","gear-top","shop-observed","season-ended"
    ].includes(row.id))){
      let result,status;
      const res={status:n=>{status=n;return res;},json:value=>{result=JSON.parse(JSON.stringify(value));}};
      await createAdviceHandler({authenticate:async()=>({user:{id:state.player_id}})})
        ({method:"POST",body:{scope:"player",state,locale,squad_id:1}},res);
      assert.equal(status,200,`${locale}:${id}`);
      const f=uiFixture(1,locale,state),before=JSON.stringify(f.state);
      const old=makePlayerUpgradePlan({analysis:analysisFor(f.state,"fr"),state:f.state,
        ownerId:f.state.player_id,locale:"fr"});
      assert.ok(old);writePlayerUpgradePlan(f.storage,f.state.player_id,1,old);
      const running=f.ctx.runPlayerAdvice();
      assert.equal(f.nodes.get("playerAdviceBtn").disabled,true);
      f.resolve({response:{ok:true,status:200},json:result});await running;
      assert.equal(f.requests,1);assert.equal(f.writes,1);
      const saved=readPlayerUpgradePlan(f.storage,f.state.player_id,1);
      assert.equal(saved.locale,locale);
      assert.equal(f.nodes.get("playerAdviceBtn").disabled,false);
      assert.equal(JSON.stringify(f.state),before);
      assert.ok([...f.storage.values.keys()].some(key=>key.includes(":language-archive:")));
      passed++;
    }
  }
  assert.equal(passed,42);
});
await check("button pipeline saves real API responses once in every locale, preserves historic plans/scans and selected squads",async()=>{
  for(const [locale,reply]of apiReplies){
    const f=uiFixture(1,locale),old=makePlayerUpgradePlan({analysis:analysisFor(f.state,"fr"),
      state:f.state,ownerId:f.state.player_id,locale:"fr"});
    old.saved_at="2026-10-20T18:00:00.000Z";delete old.locale; // Historical, unverified provenance.
    assert.ok(writePlayerUpgradePlan(f.storage,f.state.player_id,1,old));
    const original=[...f.storage.values.values()][0],before=JSON.stringify(f.state);
    const one=f.ctx.runPlayerAdvice(),two=f.ctx.runPlayerAdvice();
    assert.equal(f.nodes.get("playerAdviceBtn").disabled,true);
    assert.equal(f.nodes.get("playerSyncInfo").textContent,translator(locale)("pro_analyzing"));
    f.resolve({response:{ok:true,status:200},json:reply});await Promise.all([one,two]);
    assert.equal(f.requests,1);assert.equal(f.writes,1);assert.equal(f.renders,1);
    assert.equal(f.nodes.get("playerAdviceBtn").disabled,false);
    assert.equal(readPlayerUpgradePlan(f.storage,f.state.player_id,1).locale,locale);
    assert.ok([...f.storage.values.values()].includes(original));
    assert.equal(JSON.stringify(f.state),before);
  }
});
await check("the real diagnostic renderer accepts full provenance in every locale, including Japanese and Chinese",()=>{
  for(const [locale,reply]of apiReplies){
    const f=uiFixture(1,locale);
    for(const id of ["knowledgeAdvicePanel","proDiagnosticShop","proPrioritySummary","proPriorityList"]){
      f.nodes.set(id,{innerHTML:"",textContent:"",classList:{add(){},remove(){},toggle(){}},querySelector(){return null}});
    }
    const panel=f.nodes.get("proPriorityPanel");let hidden=true;
    panel.classList={add(){hidden=true},remove(){hidden=false}};
    Object.assign(f.ctx,{
      aiUsesNativeCopy:()=>true,aiUiText:()=>({}),proFeatureAllowed:()=>true,
      renderKnowledgeGuidance,renderSeason7Guidance:()=>"",buildDiagnosticShop,renderDiagnosticShop,
      renderGlobalDiagnostic,publicUiCopy,renderTechnologyAdvicePanel(){},renderHqProgressionReference(){},
      diagnosticDisclosures:{capture(){},restore(){}}
    });
    vm.runInContext(source("renderProPriority"),f.ctx);
    f.ctx.renderProPriority(reply.analysis);
    assert.equal(hidden,false,locale);
    assert.match(f.nodes.get("proPriorityList").innerHTML,/class="globalDiagnosticPriority"/);
    assert.ok(f.nodes.get("proDiagnosticShop").innerHTML.length);
  }
});
await check("HTTP/auth/consent/quota/server/network/timeout/JSON/language failures stay distinct in all 23 locales with no writes or retries",async()=>{
  const failures=[
    [401,"AUTH_REQUIRED","auth"],[403,"PRO_REQUIRED","pro"],[403,"DENIED","forbidden"],
    [428,"BETA_CONSENT_REQUIRED","consent"],[429,"rate_limited","quota"],
    [503,"upstream_failed","server"],[503,"advice_language_unverified","language"],
    [503,"advice_language_mismatch","language"],[400,"invalid_diagnostic_squad","invalid"],
    [200,"invalid_json","invalid"],[0,"network","network"],[0,"timeout","timeout"]
  ];
  for(const locale of apiReplies.keys())for(const [status,code,kind]of failures){
    const f=uiFixture(1,locale),before=JSON.stringify(f.state);
    f.storage.setItem("historic-plan","DO NOT CHANGE");
    if(!status)f.ctx.fetchJsonBounded=async()=>{
      throw code==="timeout"?Object.assign(new Error("PRIVATE PROVIDER MESSAGE"),{name:"AbortError"}):
        new TypeError("PRIVATE PROVIDER MESSAGE");
    };
    const running=f.ctx.runPlayerAdvice();
    if(status)f.resolve({response:{ok:status===200,status},json:{error:code,message:"PRIVATE PROVIDER MESSAGE"}});
    await running;
    const expected=adviceRequestFailure({status:status===200?0:status,code,
      error:status?null:code==="timeout"?{name:"AbortError"}:new TypeError()});
    assert.equal(expected.kind,kind);
    const text=f.nodes.get("playerSyncInfo").textContent;
    assert.equal(text,adviceRequestFailureMessage(expected,locale));
    assert.ok(text?.length>0);assert.ok(!text.includes("PRIVATE PROVIDER MESSAGE"));
    if(!["language"].includes(kind))assert.notEqual(text,adviceLanguageCopy(locale).failed);
    assert.equal(f.writes,0);assert.equal(f.renders,0);assert.equal(f.ctx.playerAdvicePendingSignature,"");
    assert.equal(f.nodes.get("playerAdviceBtn").disabled,false);
    assert.equal(f.storage.values.size,1);assert.equal(f.storage.getItem("historic-plan"),"DO NOT CHANGE");
    assert.equal(JSON.stringify(f.state),before);
  }
});
await check("the real API still enforces authentication, PRO, consent and quota refusals without reading private profiles",async()=>{
  for(const [status,code]of [[401,"AUTH_REQUIRED"],[403,"PRO_REQUIRED"],[428,"BETA_CONSENT_REQUIRED"],[429,"RATE_LIMITED"]]){
    const state=stateFor(),before=JSON.stringify(state);let result,actual;
    const handler=createAdviceHandler({authenticate:async()=>{throw Object.assign(new Error("DO NOT DISPLAY"),{status,code})}});
    const res={status(n){actual=n;return this},json(body){result=body}};
    await handler({method:"POST",body:{scope:"player",state,locale:"fr",squad_id:1}},res);
    assert.equal(actual,status);assert.equal(result.error,code);assert.ok(!result.analysis);
    assert.equal(JSON.stringify(state),before);
  }
});
await check("actual language switch during a pending FR analysis discards it, with no automatic second call or save",async()=>{
  for(const target of ["en-GB","ja","fr-again"]){
    const f=uiFixture(),before=JSON.stringify(f.state),running=f.ctx.runPlayerAdvice();
    f.ctx.languageChoice=target==="fr-again"?"en-GB":target;f.ctx.applyLanguage();
    if(target==="fr-again"){f.ctx.languageChoice="fr";f.ctx.applyLanguage();}
    assert.equal(f.ctx.lang,target==="fr-again"?"fr":target);
    assert.equal(f.nodes.get("playerSyncInfo").textContent,adviceLanguageCopy(f.ctx.lang).refresh);
    f.resolve({response:{ok:true},json:responseFor(f.state,"fr")});await running;
    assert.equal(f.requests,1);assert.equal(f.writes,0);assert.equal(f.renders,0);
    assert.equal(f.nodes.get("playerSyncInfo").textContent,adviceLanguageCopy(f.ctx.lang).refresh);
    assert.equal(JSON.stringify(f.state),before);
  }
});
await check("actual refresh prevents double calls, saves only the requested language, and rejects another owner or wrongly tagged response",async()=>{
  for(let selected=1;selected<=4;selected++){
    const f=uiFixture(selected),one=f.ctx.runPlayerAdvice(),two=f.ctx.runPlayerAdvice();
    f.resolve({response:{ok:true},json:responseFor(f.state,"fr")});await Promise.all([one,two]);
    assert.equal(f.requests,1);assert.equal(f.writes,1);assert.equal(f.renders,1);
    assert.equal(readPlayerUpgradePlan(f.storage,f.state.player_id,selected).squad_id,selected);
  }
  const wrong=uiFixture(),pending=wrong.ctx.runPlayerAdvice();
  wrong.resolve({response:{ok:true},json:responseFor(wrong.state,"en-GB")});await pending;
  assert.equal(wrong.writes,0);assert.equal(wrong.renders,0);
  const owner=uiFixture(),old=owner.ctx.runPlayerAdvice();
  owner.ctx.cloudSession={user:{id:"second-owner"},access_token:"other-synthetic"};
  owner.resolve({response:{ok:true},json:responseFor(owner.state,"fr")});await old;
  assert.equal(owner.writes,0);assert.equal(owner.renders,0);
  for(const locale of ["ja","zh","es","de","ar"]){
    const localized=uiFixture(1,locale),running=localized.ctx.runPlayerAdvice();
    localized.resolve({response:{ok:true},json:responseFor(localized.state,locale)});await running;
    assert.equal(localized.requests,1);assert.equal(localized.writes,1);
    assert.equal(readPlayerUpgradePlan(localized.storage,localized.state.player_id,1).locale,locale);
  }
});
await check("actual HQ31–35 panel localizes reference-only building labels in every offered locale",()=>{
  for(const lang of LANGUAGES.map(([code])=>code).filter(code=>code!=="auto")){
    const panel={innerHTML:"",classList:{add(){},remove(){}},replaceChildren(){}};
    const ctx={lang,URL,$:()=>panel,esc:String,adviceLanguage,adviceLanguageCopy,hqPrerequisiteLabel,publicUiCopy,publicUiGroup,
      aiUiText:()=>publicUiGroup(lang,"ai"),localeFor,
      locale:localeFor(lang),t:translator(lang),technologyBranchDisplayName:(_key,name)=>name};
    vm.createContext(ctx);vm.runInContext(source("renderHqProgressionReference"),ctx);
    const state=stateFor();state.player.hq_level=34;
    ctx.renderHqProgressionReference(buildHqProgressionIntel(state));
    if(lang==="fr"){assert.match(panel.innerHTML,/Centre de technologie 34/);assert.doesNotMatch(panel.innerHTML,/Tech Center|Drill Ground/);}
    if(lang==="en-GB")assert.match(panel.innerHTML,/HQ 31–35 reference/);
    if(lang==="ja"){assert.match(panel.innerHTML,/[ぁ-んァ-ン]/);assert.doesNotMatch(panel.innerHTML,/Tech Center|Drill Ground/);}
  }
});
console.log(`PASS ${checks} advice-language groups; synthetic API/UI/storage, no scans, billing, cloud writes or live accounts.`);
if(process.argv.includes("--browser-fixtures")){
  fs.mkdirSync("generated-artifacts/advice-language",{recursive:true});
  for(const locale of ["fr","en-GB","ja","zh"]){
    fs.writeFileSync(`generated-artifacts/advice-language/${locale}.json`,JSON.stringify({
      state:stateFor(),reply:apiReplies.get(locale)
    }));
  }
  fs.writeFileSync("generated-artifacts/advice-language/client-functions.js",
    ["requestAdvice","resetPlayerAdviceButtons","invalidatePlayerAdvice","runPlayerAdvice","renderProPriority","applyLanguage"]
      .map(source).join("\n"));
  console.log("Wrote ignored synthetic browser fixtures (four locales); no production account or storage.");
}
