import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {parse} from "acorn";
import {LANGUAGES,dirFor,localeFor,translator} from "../i18n.js";
import {PUBLIC_UI_COPY_DATA,publicUiCopy,publicUiGroup,eventStrategyCopy} from "../lib/public-ui-copy.js";
import {renderEventStrategy,eventStrategyOrders,toggleEventStrategyGroup} from "../lib/event-strategy-ui.js";
import {buildEventStrategy} from "../lib/event-strategy.js";
import {OBJECTIVES} from "../lib/event-reserve-tactics.js";
import {scanFieldDescription,squadPendingDescription} from "../lib/squad-scan-review.js";
import {squadCaptureSummary} from "../lib/squad-capture.js";
import {buildHqProgressionIntel} from "../lib/hq-progression-reference.js";
import {scoreVisibleOffer,buildShopAdvice} from "../api/advice.js";
import {shopRuleGuidance,crystalBossGuidance,ammoBonanzaGuidance} from "../lib/last-war-rules.js";
import {internationalPlayerFixture} from "./fixtures/international-player.mjs";
import {technologyBranchDisplayName} from "../lib/technology-display.js";
import {createLocalizedMessages,verifyLocalizedManifest} from "../lib/localized-message.js";

const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
const source=fs.readFileSync("app.js","utf8"),ast=parse(source,{ecmaVersion:"latest",sourceType:"module"});
const fn=name=>{const node=ast.body.find(n=>n.type==="FunctionDeclaration"&&n.id.name===name);assert.ok(node,name);return source.slice(node.start,node.end)};
const escape=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const placeholders=text=>[...text.matchAll(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g)].map(row=>row[0]).sort();
const nowMs=Date.parse("2026-10-04T12:00:00Z"),updated_at=new Date(nowMs).toISOString();
const members=Array.from({length:30},(_,i)=>({name:`Member ${i}`,canonical_member_key:`synthetic-${i}`,
  squad_type:["tank","aircraft","missile"][i%3],squad_power_m:100-i,squad_power_updated_at:updated_at,
  squad_profile_updated_at:updated_at,squad_heroes:["Lucius","Skyler"]}));
const fixtures=Object.fromEntries(["desert_storm","canyon_storm"].map(event_type=>[event_type,buildEventStrategy({
  event_type,members,nowMs,availability:members.map((m,i)=>({canonical_member_key:m.canonical_member_key,
    event_type,status:i<20?"present":"substitute",source:"alliance_manager_manual",updated_at}))
})]));

for(const locale of locales){
  test(`${locale}: all 192 public messages, placeholders, facts and warnings are present`,()=>{
    const row=PUBLIC_UI_COPY_DATA[locale],base=PUBLIC_UI_COPY_DATA["en-GB"];
    assert.equal(Object.keys(row).length,192);assert.deepEqual(Object.keys(row).sort(),Object.keys(base).sort());
    for(const [key,value]of Object.entries(row)){
      assert.ok(value.trim(),key);assert.deepEqual(placeholders(value),placeholders(base[key]),key);
      assert.doesNotMatch(value,/\[L\d+\]|\$\{|<script/i,key);
      const numbers=s=>(s.normalize("NFKC").match(/\d+/g)||[]).sort();
      assert.deepEqual(numbers(value),numbers(base[key]),key);
    }
    assert.notEqual(publicUiCopy(locale,"missing-key"),"missing-key");
    if(!locale.startsWith("en"))assert.notEqual(publicUiCopy(locale,"missing-key"),publicUiCopy("en-GB","missing-key"));
    assert.equal(dirFor(locale),locale==="ar"?"rtl":"ltr");
    assert.equal(technologyBranchDisplayName("siege_to_seize","Siege to Seize",locale),
      translator(locale)("qg35_tech_siege_to_seize_pct"));
  });
  test(`${locale}: actual Desert/Canyon renderer, orders, objectives and safe fallbacks`,()=>{
    const c=eventStrategyCopy(locale);
    for(const [type,plan]of Object.entries(fixtures)){
      const before=JSON.stringify(plan),seen=[];
      const html=renderEventStrategy(plan,{locale,renderMemberControl:(member,context)=>{seen.push(context.locale);return ""}});
      assert.ok(html.includes(escape(c.text.starters)));assert.ok(html.includes(escape(c.text.reserves)));
      assert.ok(html.includes(escape(c.text.priority)));assert.ok(seen.every(code=>code===locale));
      const orders=eventStrategyOrders(plan,locale);
      assert.ok(orders.startsWith(c.ui.battle));assert.ok(orders.includes(c.roles[plan.assignments[0].role]));
      for(const [id,objective]of Object.entries(OBJECTIVES[type])){
        const custom={...plan,substitute_assignments:[{...plan.substitute_assignments[0],
          task:{kind:"cover_starter",role:"main_attack",target_name:"Lucius",objective,trigger:"defense_pressure"}}]};
        const output=renderEventStrategy(custom,{locale});
        assert.ok(output.includes(escape(c.objectives[id])),`${locale}:${id}`);
        assert.ok(output.includes("Lucius"));
      }
      const pending={...plan,substitute_assignments:[{name:"<img src=x>",member_key:"test",
        task:{kind:"needs_plan",trigger:"unknown_enum"}}]};
      const fallback=renderEventStrategy(pending,{locale});
      assert.ok(fallback.includes(escape(c.ui.needsPlan)));assert.ok(fallback.includes(escape(c.ui.called)));
      assert.ok(fallback.includes("&lt;img"));assert.ok(!fallback.includes("<img"));
      const unknownObjective=renderEventStrategy({...plan,substitute_assignments:[{
        name:"Lucius",task:{kind:"cover_starter",target_name:"Skyler",role:"objective_defense",
          objective:{en:"legacy unverified foreign objective"},trigger:"starter_absent"}}]},{locale});
      if(!locale.startsWith("en"))assert.ok(!unknownObjective.includes("legacy unverified foreign objective"));
      assert.equal(JSON.stringify(plan),before,"rendering never mutates assignments/evidence");
    }
    for(const [context,key]of [[{day:0},"vsPrep"],[{day:1,refresh_required:true},"vsRefresh"],[{day:1,ended:true},"vsEnded"],[{day:1},"vsTasks"]])
      assert.ok(eventStrategyOrders({event_type:"vs",context},locale).startsWith(c.ui[key]));
    assert.ok(eventStrategyOrders({event_type:"season"},locale).startsWith(c.ui.season));
  });
  test(`${locale}: actual scan uncertainty/capture UI stays native, with evidence untouched`,()=>{
    const pending={slot:3,field:"name",reason:"uncertain",value:"Lucius"},before=JSON.stringify(pending);
    const output=squadPendingDescription(pending,locale);
    assert.ok(output.includes(publicUiCopy(locale,"public.reason.uncertain")));
    assert.ok(output.includes("Lucius"));assert.equal(JSON.stringify(pending),before);
    assert.ok(scanFieldDescription(["squads",1,"heroes",2,"exclusive"],locale).includes(publicUiCopy(locale,"public.field.exclusive")));
    const text=squadCaptureSummary([{type:"formation_details"},{type:"unknown"}],
      {linked:[],pending:[{hero_name:"Lucius",level:7,hero_atk_bonus:3,reason:"unlinked"}]},locale);
    assert.ok(text.includes(publicUiCopy(locale,"public.notLinked")));assert.ok(text.includes("Lucius"));
    assert.ok(text.includes(publicUiCopy(locale,"public.bonus.hero_atk_bonus")));
  });
  test(`${locale}: real HQ31–35 DOM-rendered texts, not just building labels`,()=>{
    const panel={innerHTML:"",classList:{add(){},remove(){}},replaceChildren(){this.innerHTML=""}};
    const context={lang:locale,locale:localeFor(locale),URL,$:()=>panel,esc:escape,
      adviceLanguage:()=>locale,adviceLanguageCopy:()=>({}),publicUiGroup,publicUiCopy,localeFor,
      hqPrerequisiteLabel:value=>value,technologyBranchDisplayName:(_key,value)=>value,t:translator(locale)};
    vm.createContext(context);vm.runInContext(fn("aiUiText")+"\n"+fn("renderHqProgressionReference")+"\n"+fn("desertStormPlanGenerationError"),context);
    for(const hq of [30,31,32,33,34,35,36]){
      const state=internationalPlayerFixture(),before=JSON.stringify(state);state.player.hq_level=hq;
      const ref=buildHqProgressionIntel(state),referenceBefore=JSON.stringify(ref);
      context.renderHqProgressionReference(ref);
      assert.ok(panel.innerHTML.includes(escape(publicUiGroup(locale,"hq").title)));
      assert.equal(JSON.stringify(ref),referenceBefore);
      assert.equal(JSON.stringify({...state,player:{...state.player,hq_level:JSON.parse(before).player.hq_level}}),before);
      if(!locale.startsWith("en"))assert.ok(!panel.innerHTML.includes("HQ 31–35 reference"));
    }
    assert.equal(context.aiUiText().avoid,publicUiGroup(locale,"ai").avoid);
    context.desertStormPlanGenerationError({code:"desert_storm_battle_time_required"});
    assert.equal(panel.textContent,publicUiCopy(locale,"public.battleTime"));
    context.desertStormPlanGenerationError(new Error("arbitrary English provider failure"));
    assert.equal(panel.textContent,publicUiCopy(locale,"public.planFailed"));
  });
  test(`${locale}: actual observed-offer warnings preserve eligibility and paid guards`,()=>{
    const state=internationalPlayerFixture(),before=JSON.stringify(state);
    for(const [item,store]of [["Super Monthly Pass","vip"],["Ammo Bonanza","event"],["Universal Exclusive Weapon Shards","campaign"]]){
      const needs={_locale:locale,exTargets:[],starTargets:[],gearTargets:[],needStars:false,needExclusive:false};
      const result=scoreVisibleOffer({item_name:item,store_type:store,price:4.99,currency:"eur",stock:1},needs,{...state,_locale:locale});
      assert.ok(result);assert.ok(Number.isFinite(result.score));
      const baseline=scoreVisibleOffer({item_name:item,store_type:store,price:4.99,currency:"eur",stock:1},
        {...needs,_locale:"en-GB"},{...state,_locale:"en-GB"});
      assert.equal(result.score,baseline.score,"translation cannot change offer ranking");
    }
    const observed=structuredClone(state);
    // Synthetic catalogue fixture only, no request to a live catalogue/account.
    observed.sync={sources:{official:true},capabilities:["shop_catalog"]};
    observed.shop={updated_at:new Date().toISOString(),offers:[
      {item_name:"Super Monthly Pass",category:"super_monthly_pass",store_type:"vip",
        price:4.99,currency:"eur",stock:1,discount_pct:10}
    ]};
    const observedBefore=JSON.stringify(observed),advice=buildShopAdvice(observed,locale);
    assert.equal(verifyLocalizedManifest(advice,locale),true);
    assert.equal(JSON.stringify(observed),observedBefore);
    assert.equal(JSON.stringify(state),before);
    assert.equal(shopRuleGuidance(locale),publicUiCopy(locale,"rules.shop"));
    assert.ok(crystalBossGuidance(locale));assert.ok(ammoBonanzaGuidance(locale));
  });
}
test("roster disclosure toggles accessible state without changing any roster or permissions",()=>{
  const body={hidden:true},attributes={"aria-expanded":"false"};
  const button={dataset:{eventRosterToggle:"synthetic-mobile"},getAttribute:key=>attributes[key],
    setAttribute:(key,value)=>{attributes[key]=value},closest:()=>({querySelector:()=>body})};
  assert.equal(toggleEventStrategyGroup(button),true);assert.equal(body.hidden,false);assert.equal(attributes["aria-expanded"],"true");
  assert.equal(toggleEventStrategyGroup(button),true);assert.equal(body.hidden,true);assert.equal(attributes["aria-expanded"],"false");
});
test("event reason identifiers are metadata only at closed schema paths, never advice prose",()=>{
  const messages=createLocalizedMessages("ja");
  const value=messages.annotate({event_strategy:{assignments:[{reason:"balanced_role_coverage"}],
    substitute_assignments:[{reason:"limited_data"}]}});
  assert.equal(verifyLocalizedManifest(value,"ja"),true);
  assert.throws(()=>messages.annotate({priorities:[{reason:"balanced_role_coverage"}]}),/untyped_message_text/);
  assert.throws(()=>messages.annotate({event_strategy:{assignments:[{reason:"Untranslated English advice"}]}}),/untyped_message_text/);
});
