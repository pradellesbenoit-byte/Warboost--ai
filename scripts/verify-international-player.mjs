import test from "node:test";
import assert from "node:assert/strict";
import {LANGUAGES} from "../i18n.js";
import {buildPlayerAnalysis,buildScopedPlayerAdviceState,buildShopAdvice} from "../api/advice.js";
import {verifyLocalizedManifest} from "../lib/localized-message.js";
import {buildGlobalDiagnostic} from "../lib/player-global-diagnostic.js";
import {makePlayerUpgradePlan,writePlayerUpgradePlan,readPlayerUpgradePlan,
  playerUpgradePlanViewState} from "../lib/player-upgrade-plan.js";
import {internationalPlayerFixture} from "./fixtures/international-player.mjs";
import {buildDiagnosticShop} from "../lib/diagnostic-shop.js";
import {renderDiagnosticShop} from "../lib/diagnostic-shop-ui.js";
import {createAdviceUiCopy} from "../lib/advice-ui-copy.js";

for(const [locale]of LANGUAGES.filter(([code])=>code!=="auto")){
  test(`${locale}: populated player analysis preserves gameplay and proves its text`,()=>{
    const state=internationalPlayerFixture(),before=structuredClone(state);
    const result=buildPlayerAnalysis(state,locale);
    assert.equal(result.text_locale,locale);
    assert.equal(verifyLocalizedManifest(result,locale),true);
    assert.ok(result.priorities.length>0&&result.priorities.length<=3);
    assert.ok(result.priorities.filter(row=>row.hero).every(row=>
      state.squads[0].confirmed_composition.includes(row.hero)));
    assert.deepEqual(state,before,"translation must not write gameplay data");
    const report=buildGlobalDiagnostic(state,result,locale);
    assert.equal(verifyLocalizedManifest(report,locale),true);
    const plan=makePlayerUpgradePlan({analysis:{...result,locale,global_diagnostic:report},
      state,ownerId:state.player_id,locale});
    assert.ok(plan,"a proved analysis must create a saved plan without scanning");
    assert.equal(plan.version,3);
    const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
    assert.equal(writePlayerUpgradePlan(storage,state.player_id,1,plan),true);
    const restored=readPlayerUpgradePlan(storage,state.player_id,1);
    assert.deepEqual(restored,plan);
    assert.equal(readPlayerUpgradePlan(storage,"other-synthetic-owner",1),null);
    const view=playerUpgradePlanViewState(restored,{ownerId:state.player_id,squadId:1,state,locale});
    assert.notEqual(view.language_mismatch,true);
  });
  test(`${locale}: reference-only shopping is native, visible, non-live and non-destructive`,()=>{
    const state=internationalPlayerFixture(),before=structuredClone(state);
    const analysis=buildPlayerAnalysis(state,locale);
    analysis.shop=buildShopAdvice(state,locale);
    analysis.global_diagnostic=buildGlobalDiagnostic(state,analysis,locale);
    const cards=buildDiagnosticShop(analysis,state,locale);
    assert.ok(cards.length,"no shop scan is required for cautious discovery");
    assert.equal(verifyLocalizedManifest(cards,locale),true);
    const html=renderDiagnosticShop(cards,{locale});
    assert.ok(html.includes(createAdviceUiCopy(locale).shop.heading));
    assert.ok(cards.every(card=>card.options.every(option=>
      option.verdict!=="buy_now"&&option.type!=="paid")));
    assert.deepEqual(state,before);
  });
  test(`${locale}: old hero evidence stays old and does not break localized diagnostics`,()=>{
    const state=internationalPlayerFixture();
    for(const squad of state.squads)for(const hero of squad.heroes){
      hero.updated_at="2026-01-01T00:00:00.000Z";
      hero.field_updated_at={...hero.field_updated_at,
        power:hero.updated_at,exclusive:hero.updated_at};
    }
    const before=structuredClone(state),analysis=buildPlayerAnalysis(state,locale);
    const report=buildGlobalDiagnostic(state,analysis,locale);
    assert.equal(verifyLocalizedManifest(report,locale),true);
    assert.deepEqual(state,before);
  });
}

for(const squadId of [1,2,3,4]){
  test(`explicit squad ${squadId}: real server projection selects only that squad`,()=>{
    const source=internationalPlayerFixture(),before=structuredClone(source);
    const scoped=buildScopedPlayerAdviceState(source,squadId,source.player_id);
    const result=buildPlayerAnalysis(scoped.state,"ja",scoped.reviewContext);
    assert.equal(result.focus_squad,squadId);
    assert.ok(result.priorities.filter(row=>row.hero).every(row=>
      source.squads[squadId-1].confirmed_composition.includes(row.hero)));
    assert.deepEqual(source,before);
  });
}
