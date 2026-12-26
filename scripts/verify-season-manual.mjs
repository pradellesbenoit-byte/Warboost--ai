import assert from "node:assert/strict";
import fs from "node:fs";
import {buildSeasonAdvice} from "../api/advice.js";
import {LANGUAGES,translationEntry} from "../i18n.js";
import {legacySeasonReference} from "../lib/season-legacy-reference.js";
import {SEASON_MANUAL_LOCALES} from "../lib/season-manual-copy.js";
import {buildSeasonManualGuidance} from "../lib/season-manual-guidance.js";
import {SEASON7_ADVANCED_COPY,getSeasonAdviceLocaleCopy} from "../lib/season-advice-copy.js";
import {mergeNewest,normalizeState} from "../lib/normalize.js";
import {saveSeasonProfile,selectSeasonProfile} from "../lib/season-manual-state.js";
import {buildSeason7Guidance} from "../lib/season7-guidance.js";

const now=Date.now(),stamp=new Date(now).toISOString();
const squadNames={
  aircraft:["Carlie","Lucius","Morrison","DVA","Schuyler"],
  tank:["Kimberly","Murphy","Marshall","Williams","Stetmann"],
  missile:["McGregor","Fiona","Swift","Tesla","Venom"]
};
const confirmedSquads=type=>[{
  id:1,composition_source:"explicit_confirmation",composition_confirmed_at:stamp,
  confirmed_composition:[...squadNames[type]],
  heroes:squadNames[type].map(name=>({name,stars:5,level:150}))
}];
const save=(server,number,lifecycle,fields={})=>saveSeasonProfile({},{
  number,lifecycle,day:null,progress_pct:null,profession:"",resistance:null,...fields
},server,{at:stamp});
let checks=0;
const test=(name,fn)=>{fn();checks++;console.log("PASS",name)};

test("new profile can save an unknown season without an image or scan",()=>{
  const empty=normalizeState({player_id:"new-player",player:{server_id:""}});
  const saved=saveSeasonProfile(empty.season,{number:null,lifecycle:"unknown"},"",{at:stamp});
  const advice=buildSeasonAdvice({...empty,season:saved},"fr-FR");
  assert.equal(saved.number,null);
  assert.equal(advice.season_active,false);
  assert.doesNotMatch(advice.advice,/gateway|image required|scan required/i);
});

test("manual pre-season gives preparation guidance but no active-season claim",()=>{
  const season=save("1001",7,"preseason",{day:0,progress_pct:0,profession:"Engineer",resistance:0});
  const guidance=buildSeasonManualGuidance(season,"en-GB",{now});
  const advice=buildSeasonAdvice({season},"en-GB");
  assert.equal(guidance.status,"preseason");
  assert.equal(guidance.personalized,false);
  assert.equal(guidance.values.day,null);
  assert.equal(advice.season7_guidance.status,"preseason_confirmed");
  assert.equal(advice.season_active,false);
  assert.match(advice.advice,/pre-season/i);
  assert.doesNotMatch(advice.advice,/Mithril|Blessing Fountain|active season/i);
});

test("active S7 keeps valid zeros and gives conditional references",()=>{
  const season=save("1001",7,"active",{day:0,progress_pct:0,profession:"Engineer",resistance:0});
  const guidance=buildSeasonManualGuidance(season,"fr-FR",{now});
  const advice=buildSeasonAdvice({season},"fr-FR");
  assert.equal(guidance.status,"active");
  assert.deepEqual(guidance.values,{day:0,progress_pct:0,profession:"Engineer",resistance:0});
  assert.equal(advice.season7_guidance.status,"active_confirmed");
  assert.equal(advice.season7_guidance.domains[0].observed.resistance,0);
  assert.equal(advice.season7_guidance.numeric_upgrade_advice,false);
  assert.match(guidance.topics.resources,/Fontaine de bénédiction.*eau sacrée.*Labo.*Champ du protecteur/i);
  assert.match(guidance.topics.resources,/vérifie les coûts actuels/i);
});

test("existing Season coach uses only the confirmed main squad for the S7 awakening priority",()=>{
  const season=save("1001",7,"active",{day:4,progress_pct:10,profession:"Engineer",resistance:0});
  for(const [type,hero] of [["aircraft","Carlie"],["tank","Murphy"],["missile","McGregor"]]){
    const state={season,squads:confirmedSquads(type)};
    const model=buildSeasonManualGuidance(season,"en-GB",{now,state});
    assert.equal(model.mobile_brief.priorities[2].includes(hero),true,type);
    assert.match(model.topics.battle,/tactics card|Tactics Defense|Counter Boost/i);
  }
  const unconfirmed=buildSeasonManualGuidance(season,"en-GB",{
    now,state:{season,squads:[{id:1,composition_source:"manual_confirmation",composition_confirmed_at:stamp,
      confirmed_composition:squadNames.aircraft,heroes:confirmedSquads("aircraft")[0].heroes}]}
  });
  assert.match(unconfirmed.mobile_brief.priorities[2],/not reliably confirmed/i);
  assert.doesNotMatch(unconfirmed.mobile_brief.priorities[2],/review Carlie|Carlie.*matching/i);
});

test("guest startup and S7 support every selector locale, including US English",()=>{
  const season=save("1001",7,"active",{day:4,profession:"Engineer"});
  for(const [locale] of LANGUAGES){
    if(locale==="auto")continue;
    assert.doesNotThrow(()=>buildSeasonManualGuidance({},locale,{now}),locale);
    assert.doesNotThrow(()=>buildSeasonManualGuidance(season,locale,{now,state:{season}}),locale);
  }
  for(const locale of ["en-US","en_US","en"]){
    assert.deepEqual(legacySeasonReference(1,locale),legacySeasonReference(1,"en-GB"));
    assert.deepEqual(getSeasonAdviceLocaleCopy(locale),getSeasonAdviceLocaleCopy("en-GB"));
    assert.deepEqual(buildSeason7Guidance({season},locale,now),buildSeason7Guidance({season},"en-GB",now));
  }
});

test("the existing Season coach carries all 22 localized S7 references without English fallback",()=>{
  const season=save("1001",7,"active",{day:4,profession:"Engineer"});
  for(const locale of SEASON_MANUAL_LOCALES){
    const model=buildSeasonManualGuidance(season,locale,{now,state:{season,squads:confirmedSquads("aircraft")}});
    assert.ok(model.topics.battle.includes(SEASON7_ADVANCED_COPY[locale].hero_tactics),locale);
    const troop=getSeasonAdviceLocaleCopy(locale).troops.aircraft;
    const expected=SEASON7_ADVANCED_COPY[locale].awakening_matched
      .replaceAll("{type}",troop).replaceAll("{hero}","Carlie");
    assert.equal(model.mobile_brief.priorities[2],expected,locale);
  }
});

test("servers retain independent season phase and progression after reload",()=>{
  let state=save("1001",7,"preseason",{day:2,progress_pct:10,profession:"Engineer"});
  state=saveSeasonProfile(state,{number:7,lifecycle:"active",day:0,progress_pct:0,profession:"Warlord",resistance:0},"2002",{at:stamp});
  assert.equal(selectSeasonProfile(state,"1001",7).lifecycle,"preseason");
  assert.equal(selectSeasonProfile(state,"1001",7).day,2);
  const reloaded=normalizeState({player:{server_id:"2002"},season:JSON.parse(JSON.stringify(state))});
  assert.equal(reloaded.season.server_id,"2002");
  assert.equal(reloaded.season.lifecycle,"active");
  assert.equal(selectSeasonProfile(reloaded.season,"1001",7).lifecycle,"preseason");
});

test("S6 and future season numbers never receive S7 guidance",()=>{
  let state=save("1001",7,"active",{day:4});
  state=saveSeasonProfile(state,{number:6,lifecycle:"active",day:3},"1001",{at:stamp});
  state=saveSeasonProfile(state,{number:10,lifecycle:"active",day:0,progress_pct:0},"1001",{at:stamp});
  assert.equal(selectSeasonProfile(state,"1001",6).day,3);
  assert.equal(selectSeasonProfile(state,"1001",7).day,4);
  assert.equal(selectSeasonProfile(state,"1001",10).number,10);
  assert.equal(buildSeason7Guidance({season:selectSeasonProfile(state,"1001",10)},"en",now).status,"not_s7");
  assert.equal(buildSeasonManualGuidance(selectSeasonProfile(state,"1001",10),"en-GB",{now}).status,"other_season");
});

test("stale S7 retains general topics but hides personal values",()=>{
  const stale={number:7,lifecycle:"active",lifecycle_source:"manual",
    updated_at:new Date(now-73*3600000).toISOString(),day:6,progress_pct:40,resistance:12,profession:"Engineer"};
  const guidance=buildSeasonManualGuidance(stale,"en-GB",{now});
  assert.equal(guidance.status,"general_only");
  assert.deepEqual(guidance.values,{day:null,progress_pct:null,profession:null,resistance:null});
  assert.ok(guidance.topics.resources.length>0);
  assert.equal(guidance.no_gateway,true);
});

test("manual records survive freshness merging and normalization",()=>{
  const old=saveSeasonProfile({}, {number:7,lifecycle:"active",day:2,progress_pct:20,resistance:4},
    "1001",{at:new Date(now-86400000).toISOString()});
  const fresh=saveSeasonProfile(old,{number:7,lifecycle:"active",day:0,progress_pct:0,resistance:0},"1001",{at:stamp});
  const merged=mergeNewest({player:{server_id:"1001"},season:old},{player:{server_id:"1001"},season:fresh});
  const restored=normalizeState({player:{server_id:"1001"},season:JSON.parse(JSON.stringify(merged.season))});
  assert.equal(restored.season.day,0);
  assert.equal(restored.season.progress_pct,0);
  assert.equal(restored.season.resistance,0);
});

test("all 22 locales have translated form and topic labels",()=>{
  assert.equal(SEASON_MANUAL_LOCALES.length,22);
  for(const locale of SEASON_MANUAL_LOCALES){
    for(const key of ["season_manual_title","season_manual_help","season_manual_number_unknown",
      "season_manual_preseason","season_manual_saved","season_manual_topic_resources",
      "season_manual_no_free_answer","season_manual_preparation_advice","season_manual_building_guidance"]){
      assert.equal(translationEntry(locale,key).status,"localized",`${locale}/${key}`);
    }
  }
});

test("existing Season drawer has manual save and advice, no capture action",()=>{
  const html=fs.readFileSync("index.html","utf8"),app=fs.readFileSync("app.js","utf8");
  assert.match(html,/id="seasonManualForm"/);
  assert.match(html,/id="seasonProfileNumber"/);
  assert.match(html,/<option value="future">S8\+<\/option>/);
  assert.match(html,/id="seasonManualFutureNumber"[^>]+min="8"/);
  assert.match(html,/id="seasonLifecycleSelect"/);
  assert.match(html,/id="seasonManualSaveBtn"/);
  assert.match(html,/id="seasonManualTopicAnswer"/);
  assert.doesNotMatch(html,/id="scanSeasonBtn"/);
  assert.doesNotMatch(app,/scanSeasonBtn|openQuickScan\("season"\)/);
  assert.match(app,/saveSeasonProfile\(state\.season,draft,state\.player\?\.server_id\)/);
  assert.match(app,/if\(!requirePro\(\)\)return;/);
  assert.match(app,/key!==seasonAdviceContextKey\(\)\|\|seasonManualDirty/);
  assert.match(app,/j&&j.lifecycle===seasonLifecycle\(current\)/);
  assert.match(app,/scanShopBtn/);
});

test("S7 preseason and active advice has distinct priorities, cautions and topics in every locale",()=>{
  for(const locale of SEASON_MANUAL_LOCALES){
    for(const phase of ["preseason","active"]){
      const model=buildSeasonManualGuidance(save("884",7,phase),locale,{now});
      assert.equal(new Set(model.priorities).size,3,locale+"/"+phase+" priorities");
      assert.equal(new Set(model.avoid).size,3,locale+"/"+phase+" cautions");
      assert.equal(new Set(Object.values(model.topics)).size,7,locale+"/"+phase+" topics");
      assert.ok(model.priorities.every(x=>!model.avoid.includes(x)));
    }
  }
  const m=buildSeasonManualGuidance(save("884",7,"preseason"),"fr",{now});
  assert.match(m.advice,/S7.*Pré-saison/i);
  assert.doesNotMatch(m.priorities.join(" "),/aucune règle vérifiée/i);
  assert.match(m.avoid[0],/^Ne considère pas/);
  assert.match(m.avoid[1],/^Ne te fie pas/);
  assert.match(m.avoid[2],/^Ne dépense pas/);
  assert.match(m.topics.worms,/vers géants.*mines/);
  assert.match(m.topics.boosts,/Miaou-lodie/);
});
test("individual season advice does not render alliance roster or stale response",()=>{
  const app=fs.readFileSync("app.js","utf8");
  const section=app.slice(app.indexOf("function renderEventAdviceText"),app.indexOf("function structuredAdviceText"));
  assert.doesNotMatch(section,/renderEventStrategy/);
  assert.match(app,/renderSeasonManualCoach\(current\)/);
  assert.match(app,/seasonAdviceContextKey/);
  assert.match(app,/if\(seasonManualDirty\)/);
});

console.log(`Season manual flow: ${checks} checks passed.`);
