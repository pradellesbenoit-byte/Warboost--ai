import assert from "node:assert/strict";
import fs from "node:fs";
import {buildSeasonAdvice} from "../api/advice.js";
import {translationEntry} from "../i18n.js";
import {SEASON_MANUAL_LOCALES,seasonManualCopy} from "../lib/season-manual-copy.js";
import {buildSeasonManualGuidance} from "../lib/season-manual-guidance.js";
import {mergeNewest,normalizeState} from "../lib/normalize.js";
import {mergeSeasonProfileState,saveSeasonProfile,selectSeasonProfile} from "../lib/season-manual-state.js";
import {buildSeason7Guidance} from "../lib/season7-guidance.js";

let checks=0;
const test=(name,fn)=>{fn();checks++;console.log("PASS",name)};
const now=Date.now(),stamp=new Date(now).toISOString();
const manual=(server,number,lifecycle,extra={})=>saveSeasonProfile({},{
  number,lifecycle,day:null,progress_pct:null,profession:"",resistance:null,...extra
},server,{at:stamp});

test("a new profile saves an unknown season without an image or scan",()=>{
  const empty=normalizeState({player_id:"new-player",player:{server_id:""}});
  const saved=saveSeasonProfile(empty.season,{number:null,lifecycle:"unknown"}, "",{at:stamp});
  const advice=buildSeasonAdvice({...empty,season:saved},"fr-FR");
  assert.equal(saved.number,null);
  assert.equal(advice.season7_guidance.status,"season_unconfirmed");
  assert.equal(advice.season_active,false);
  assert.doesNotMatch(advice.advice,/gateway|image required|scan required/i);
});

test("manual S7 preseason is preparation-only and needs no scan",()=>{
  const saved=manual("1001",7,"preseason",{day:0,progress_pct:0,profession:"Engineer",resistance:0});
  const guidance=buildSeasonManualGuidance(saved,"en-GB",{now});
  const advice=buildSeasonAdvice({season:saved,squads:[]}, "en-GB");
  assert.equal(guidance.status,"preseason");
  assert.equal(guidance.personalized,false);
  assert.equal(guidance.values.day,null);
  assert.equal(advice.season7_guidance.status,"preseason_confirmed");
  assert.equal(advice.season_active,false);
  assert.match(advice.advice,/pre-season/i);
  assert.doesNotMatch(advice.advice,/Mithril|Blessing Fountain|active season/i);
});

test("manually active S7 offers conditional advice with valid zero values",()=>{
  const saved=manual("1001",7,"active",{day:0,progress_pct:0,profession:"Engineer",resistance:0});
  const guidance=buildSeasonManualGuidance(saved,"fr-FR",{now});
  const advice=buildSeasonAdvice({season:saved,squads:[]},"fr-FR");
  assert.equal(guidance.status,"active");
  assert.deepEqual(guidance.values,{day:0,progress_pct:0,profession:"Engineer",resistance:0});
  assert.equal(advice.season7_guidance.status,"active_confirmed");
  assert.equal(advice.season7_guidance.domains[0].observed.resistance,0);
  assert.equal(advice.season7_guidance.numeric_upgrade_advice,false);
  assert.match(guidance.topics.resources,/Mithril|Mithril/);
  assert.match(guidance.topics.resources,/Fontaine de bénédiction.*eau sacrée.*Labo.*Champ du protecteur/i);
  assert.match(guidance.topics.curses,/Sacred Water|eau sacrée/i);
  assert.match(guidance.topics.profession_shop,/compétences|offre S7/i);
});

test("two servers retain independent season phase and progression",()=>{
  let state=manual("1001",7,"preseason",{day:2,progress_pct:10,profession:"Engineer"});
  state=saveSeasonProfile(state,{number:7,lifecycle:"active",day:0,progress_pct:0,profession:"Warlord",resistance:0},"2002",{at:stamp});
  const a=selectSeasonProfile(state,"1001",7),b=selectSeasonProfile(state,"2002",7);
  assert.equal(a.lifecycle,"preseason");assert.equal(a.day,2);assert.equal(a.progress_pct,10);
  assert.equal(b.lifecycle,"active");assert.equal(b.day,0);assert.equal(b.progress_pct,0);
  const reloaded=normalizeState({player_id:"p",player:{server_id:"2002"},season:JSON.parse(JSON.stringify(state))});
  assert.equal(reloaded.season.server_id,"2002");
  assert.equal(reloaded.season.lifecycle,"active");
  assert.equal(selectSeasonProfile(reloaded.season,"1001",7).lifecycle,"preseason");
});

test("S6 and S7 have separate records and never share S7 rules",()=>{
  let state=manual("1001",7,"active",{day:4,profession:"Engineer"});
  state=saveSeasonProfile(state,{number:6,lifecycle:"active",day:3,profession:"Warlord"},"1001",{at:stamp});
  const s6=selectSeasonProfile(state,"1001",6),s7=selectSeasonProfile(state,"1001",7);
  assert.equal(s6.day,3);assert.equal(s7.day,4);
  const out=buildSeasonManualGuidance(s6,"en-GB",{now});
  assert.equal(out.status,"other_season");
  assert.ok(Object.values(out.topics).every(text=>/S7 rules are not applied/i.test(text)));
  assert.equal(buildSeason7Guidance({season:s6},"en",now).status,"not_s7");
});

test("future season numbers persist exactly and receive no undocumented S7 advice",()=>{
  const s7=manual("1001",7,"ended",{day:12,progress_pct:40});
  const s10=saveSeasonProfile(s7,{number:10,lifecycle:"active",day:0,progress_pct:0,profession:"Engineer",resistance:0},"1001",{at:stamp});
  const season10=selectSeasonProfile(s10,"1001",10);
  const restored=normalizeState({player:{server_id:"1001"},season:JSON.parse(JSON.stringify(s10))}).season;
  const guidance=buildSeasonManualGuidance(season10,"en-GB",{now});
  const advice=buildSeasonAdvice({season:season10},"en-GB");
  assert.equal(season10.number,10);
  assert.equal(selectSeasonProfile(restored,"1001",10).number,10);
  assert.equal(selectSeasonProfile(restored,"1001",7).number,7);
  assert.equal(guidance.season_number,10);
  assert.equal(guidance.status,"other_season");
  assert.ok(Object.values(guidance.topics).every(text=>/S7 rules are not applied/i.test(text)));
  assert.equal(advice.season7_guidance.status,"not_s7");
  assert.deepEqual(advice.season7_guidance.domains,[]);
  assert.doesNotMatch(advice.advice,/Mithril|Sacred Water|Blessing Fountain|Curse Research Lab/i);
});

test("unknown season does not inherit S7 rules and still has general priorities",()=>{
  const guidance=buildSeasonManualGuidance({number:null,lifecycle:"unknown"},"fr",{now});
  assert.equal(guidance.status,"unknown");
  assert.equal(guidance.priorities.length,3);
  assert.ok(guidance.topics.worms.includes("S7"));
  assert.match(guidance.topics.worms,/Aucune règle vérifiée/);
});

test("stale S7 data returns general knowledge but hides personal values",()=>{
  const stale={number:7,lifecycle:"active",lifecycle_source:"manual",updated_at:new Date(now-73*3600000).toISOString(),day:6,progress_pct:40,resistance:12,profession:"Engineer"};
  const manualGuidance=buildSeasonManualGuidance(stale,"en-GB",{now});
  const advice=buildSeasonAdvice({season:stale},"en-GB");
  assert.equal(manualGuidance.status,"general_only");
  assert.deepEqual(manualGuidance.values,{day:null,progress_pct:null,profession:null,resistance:null});
  assert.match(manualGuidance.topics.resources,/Mithril/);
  assert.match(advice.advice,/confirm or refresh/i);
  assert.match(advice.advice,/Mithril/);
});

test("manual confirmation wins over an older scan and survives merge and reload",()=>{
  const older=saveSeasonProfile({}, {number:7,lifecycle:"active",day:2,progress_pct:20,profession:"Engineer",resistance:4},
    "1001",{at:new Date(now-86400000).toISOString()});
  const newer=saveSeasonProfile(older,{number:7,lifecycle:"active",day:0,progress_pct:0,profession:"Engineer",resistance:0},
    "1001",{at:stamp});
  const merged=mergeSeasonProfileState(older,{...newer,source:"confirmed_scan",updated_at:new Date(now-86400000).toISOString()});
  const restored=normalizeState({player:{server_id:"1001"},season:JSON.parse(JSON.stringify(merged))});
  assert.equal(restored.season.day,0);assert.equal(restored.season.progress_pct,0);
  assert.equal(restored.season.resistance,0);
  assert.equal(mergeNewest({player:{server_id:"1001"},season:older},{player:{server_id:"1001"},season:newer}).season.day,0);
});

test("a reviewed scan refreshes observed fields without erasing other confirmed season fields",()=>{
  const saved=manual("1001",7,"active",{day:2,progress_pct:20,profession:"Engineer",resistance:0});
  const scan={number:7,lifecycle:"active",lifecycle_source:"scan",day:3,updated_at:new Date(now+1000).toISOString(),
    source:"confirmed_scan",field_updated_at:{day:new Date(now+1000).toISOString()},
    field_source:{day:"confirmed_scan"}};
  const merged=mergeSeasonProfileState(saved,scan,"1001");
  assert.equal(merged.day,3);
  assert.equal(merged.profession,"Engineer");
  assert.equal(merged.resistance,0);
  assert.equal(merged.progress_pct,20);
  assert.equal(merged.record_key,"1001|s7");
});

test("R4/R5 context remains gated by canonical role verification",()=>{
  const state={player:{role:"R5"},season:{number:7,lifecycle:"active",lifecycle_source:"manual",updated_at:stamp}};
  const unverified=buildSeason7Guidance(state,"en",now);
  const verified=buildSeason7Guidance(state,"en",now,{canonicalRoleVerified:true});
  assert.equal(unverified.domains[2].status,"server_rules_need_review");
  assert.equal(verified.domains[2].status,"leader_context_confirmed");
  assert.equal(verified.purchase_recommended,false);
});

test("all 22 supported manual-copy locales include translated form and topic content",()=>{
  assert.equal(SEASON_MANUAL_LOCALES.length,22);
  const keys=["season_manual_title","season_manual_help","season_manual_number_unknown","season_manual_preseason",
    "season_manual_saved","season_manual_priorities","season_manual_avoid","season_manual_topic_resources",
    "season_manual_topic_curses","season_manual_topic_worms","season_manual_topic_battle",
    "season_manual_topic_alliance","season_manual_topic_boosts","season_manual_topic_profession",
    "season_manual_no_free_answer"];
  for(const locale of SEASON_MANUAL_LOCALES)for(const key of keys){
    const entry=translationEntry(locale,key);
    assert.equal(entry.status,"localized",`${locale}/${key}`);
    assert.ok(seasonManualCopy(locale,key).trim());
  }
  for(const locale of SEASON_MANUAL_LOCALES){
    const output=buildSeasonManualGuidance(manual("1001",7,"preseason"),locale,{now});
    assert.equal(output.priorities.length,3,locale);
    assert.equal(output.status,"preseason",locale);
    assert.ok(output.topics.boosts.length>30,locale);
  }
});

test("existing drawer has manual save, no-scan path, thematic answers, and PRO access guard",()=>{
  const html=fs.readFileSync("index.html","utf8"),app=fs.readFileSync("app.js","utf8");
  assert.match(html,/id="seasonManualForm"/);
  assert.match(html,/id="seasonProfileNumber"/);
  assert.match(html,/<option value="future">S8\+<\/option>/);
  assert.match(html,/id="seasonManualFutureNumber"[^>]+min="8"/);
  assert.match(html,/id="seasonLifecycleSelect"/);
  assert.match(html,/id="seasonManualProgress"/);
  assert.match(html,/id="seasonManualResistance"/);
  assert.match(html,/id="seasonManualSaveBtn"/);
  assert.match(html,/id="seasonManualTopicAnswer"/);
  assert.ok(html.indexOf('id="seasonManualForm"')<html.indexOf('id="scanSeasonBtn"'));
  assert.match(app,/saveSeasonProfile\(state\.season,draft,state\.player\?\.server_id\)/);
  assert.match(app,/if\(!requirePro\(\)\)return;const j=await requestAdvice\("season"\)/);
  assert.match(app,/buildSeasonManualGuidance/);
});

console.log(`Season manual flow: ${checks} checks passed.`);
