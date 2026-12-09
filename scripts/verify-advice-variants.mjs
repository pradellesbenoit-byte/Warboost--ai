import assert from "node:assert/strict";
import {createAdviceHandler,buildVsAdvice} from "../api/advice.js";
import {SUPPORTED_ADVICE_LOCALES,adviceResponseLanguageMatches} from "../lib/advice-language.js";
import {renderGlobalDiagnostic} from "../lib/player-global-diagnostic-ui.js";
import {buildDiagnosticShop} from "../lib/diagnostic-shop.js";
import {renderDiagnosticShop} from "../lib/diagnostic-shop-ui.js";
import {makePlayerUpgradePlan} from "../lib/player-upgrade-plan.js";
import {createLocalizedMessages,verifyLocalizedManifest} from "../lib/localized-message.js";
import {translationEntry} from "../i18n.js";
import {adviceVariants} from "./fixtures/advice-variants.mjs";

if(process.argv.includes("--baseline")){
  // Load only the committed API source in memory: no checkout/reset/temp branch.
  // Shared validation remains strict; none of the new typed values is used by
  // the old formatter. This isolates the previous API's raw duration defect.
  const {execFileSync}=await import("node:child_process");
  const source=execFileSync("git",["--no-optional-locks","show",
    "7b54371073a1122df65de13e8a46567b3872317c:api/advice.js"],{encoding:"utf8"});
  const rewritten=source.replace(/from (['"])(\.{1,2}\/[^'"]+)\1/g,
    (_match,_quote,path)=>`from ${JSON.stringify(new URL(path,new URL("../api/advice.js",import.meta.url)).href)}`);
  const baseline=await import(`data:text/javascript;base64,${Buffer.from(rewritten).toString("base64")}`);
  const {state}=adviceVariants().find(row=>row.id==="vs-trend");
  for(const locale of ["fr","ja","zh"]){
    let status,result;
    const res={status:n=>{status=n;return res;},json:value=>{result=value;}};
    await baseline.createAdviceHandler({authenticate:async()=>({user:{id:state.player_id}})})
      ({method:"POST",body:{scope:"player",state,locale,squad_id:1}},res);
    assert.equal(status,locale==="fr"?200:503);
    console.log(`BASELINE ${locale}: HTTP ${status} ${result.error||"ok"}`);
  }
  process.exit(0);
}
const failures=[],counts={};
for(const locale of SUPPORTED_ADVICE_LOCALES){
  counts[locale]=0;
  for(const {id,state}of adviceVariants()){
    const before=JSON.stringify(state),traces=[];
    let status,result;
    const handler=createAdviceHandler({authenticate:async()=>({user:{id:state.player_id}}),
      reportLanguageFailure:trace=>traces.push(trace)});
    try{
      const res={status:n=>{status=n;return res;},json:value=>{result=JSON.parse(JSON.stringify(value));return value;}};
      await handler({method:"POST",body:{scope:"player",state,locale,squad_id:1}},res);
      assert.equal(status,200,JSON.stringify({error:result?.error,traces}));
      assert.equal(adviceResponseLanguageMatches(result,locale,state),true);
      assert.ok(renderGlobalDiagnostic(result.analysis.global_diagnostic,{locale}).length);
      const shop=buildDiagnosticShop(result.analysis,state,locale);
      if(shop.length)assert.ok(renderDiagnosticShop(shop,{locale}).length);
      else assert.equal(result.analysis.squad_review?.blocks_purchases,true,"only unsafe identities may hide shop");
      if(result.analysis.squad_review?.identity_confirmed&&!result.analysis.squad_review?.blocks_purchases)
        assert.ok(makePlayerUpgradePlan({analysis:result.analysis,state,ownerId:state.player_id,locale}));
      for(const field of ["global_diagnostic","shop","seven_day_plan","hq_progression_reference"]){
        const bad=structuredClone(result);bad.analysis[field]={...bad.analysis[field],action:"BUY THIS UNTRANSLATED ENGLISH OFFER"};
        assert.equal(adviceResponseLanguageMatches(bad,locale,state),false,field);
      }
      assert.equal(JSON.stringify(state),before,"input data mutated");
      assert.equal(traces.length,0);
      if(id==="vs-trend"||id==="vs-opponent-catchup"){
        const vs=buildVsAdvice(state,locale);
        assert.equal(verifyLocalizedManifest(vs,locale),true);
        const entries=vs.text_manifest.entries;
        assert.ok(entries.some(entry=>Object.values(entry.arguments||{}).some(arg=>arg?.type==="duration")),
          "exercise a real estimated catch-up time, not only a missing/null ETA");
        assert.ok(entries.some(entry=>Object.values(entry.arguments||{}).some(arg=>arg?.type==="number"&&
          arg.options?.notation==="compact")),"exercise compact score quantities");
        assert.ok(!entries.some(entry=>Object.values(entry.arguments||{}).includes(state.vs.theme)),
          "raw historic theme must stay metadata, not become advice");
      }
      counts[locale]++;
    }catch(error){failures.push({locale,id,error:error.message});}
  }
  console.log(`${locale}: ${counts[locale]}/${adviceVariants().length} complete-handler variants PASS`);
}
for(const failure of failures)console.error(JSON.stringify(failure));
console.log(`TOTAL ${Object.values(counts).reduce((a,b)=>a+b,0)} PASS; ${failures.length} FAIL`);
assert.equal(failures.length,0);

// An unsupported prose value must still produce 503, never an English fallback.
for(const locale of SUPPORTED_ADVICE_LOCALES){
  const {state}=adviceVariants()[0],privateText="PRIVATE_UNTRANSLATED_SCAN_TEXT";
  state.drone={level:privateText,boostCombat:{level:400}};
  const before=JSON.stringify(state),traces=[];
  let status,result;
  const res={status:n=>{status=n;return res;},json:value=>{result=value;}};
  await createAdviceHandler({authenticate:async()=>({user:{id:state.player_id}}),
    reportLanguageFailure:trace=>traces.push(trace)})
    ({method:"POST",body:{scope:"player",state,locale,squad_id:1}},res);
  assert.equal(status,503);
  assert.equal(result.error,"advice_language_unverified");
  assert.equal(adviceResponseLanguageMatches(result,locale,state),false);
  assert.equal(JSON.stringify(state),before);
  assert.equal(traces.length,1);
  assert.deepEqual(Object.keys(traces[0]).sort(),["code","family","key","path"]);
  assert.equal(traces[0].family,"global_diagnostic");
  assert.equal(traces[0].path,".global_diagnostic");
  assert.equal(translationEntry(locale,traces[0].key).status,"localized");
  for(const forbidden of [privateText,state.player_id,state.player.name])
    assert.ok(!JSON.stringify(traces).includes(forbidden));
  const messages=createLocalizedMessages(locale);
  assert.throws(()=>messages.join(["0h 00 THIS_IS_UNTRANSLATED"]),
    "literal foreign prose is not blindly whitelisted");
  const text=messages.text("api_copy_api_supplement_site_9_etaus_when_true_71d4f6e17a",
    {p0:{type:"duration",seconds:3660}});
  assert.equal(verifyLocalizedManifest(messages.annotate({advice:text}),locale),true);
  assert.throws(()=>messages.text("api_copy_api_supplement_site_9_etaus_when_true_71d4f6e17a",
    {p0:{type:"duration",seconds:privateText}}));
}
console.log("PASS 23 strict 503 refusals, sanitized diagnostics and typed-duration replay; no customer data or paid calls.");
