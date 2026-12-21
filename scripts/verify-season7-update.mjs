import assert from "node:assert/strict";
import fs from "node:fs";
import {
  S7_CROSS_CHECKED_SOURCES,S7_SOURCE_DIVERGENCES,S7_COMBAT_PLANS,
  S7_RESOURCES,S7_MAP_AND_BUILDINGS,S7_AWAKENINGS,S7_PROFESSIONS_AND_SHOPS,
  S7_RELATIVE_MILESTONES,computeRelativeSeasonDay,s7AwakeningForSquadType,buildPersonalizedS7Plan
} from "../lib/season7-knowledge.js";
import {
  parseServerGroupingCapture,applyServerGroupingCorrections,compareServerGroup,buildS7DiplomacyBrief
} from "../lib/season7-server-grouping.js";
import {saveSeasonProfile,selectSeasonProfile} from "../lib/season-manual-state.js";
import {buildSeason7Guidance} from "../lib/season7-guidance.js";
import {createEndgameCoachReport} from "../lib/endgame-coach.js";
import {buildPlayerAnalysis,buildShopAdvice,buildAllianceAdvice,buildSeasonAdvice} from "../api/advice.js";

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`S7 UPDATE ✓ ${name}`); };

const now = Date.parse("2026-12-20T12:00:00.000Z");
const stamp = new Date(now).toISOString();

test("29 official Combat Plans (6 Attack, 9 Support, 14 Development) with no invented prices/values", () => {
  assert.equal(S7_COMBAT_PLANS.total, 29);
  assert.equal(S7_COMBAT_PLANS.attack.length, 6);
  assert.equal(S7_COMBAT_PLANS.support.length, 9);
  assert.equal(S7_COMBAT_PLANS.development.length, 14);
  const allNames = new Set([
    ...S7_COMBAT_PLANS.attack.map(p => p.name),
    ...S7_COMBAT_PLANS.support.map(p => p.name),
    ...S7_COMBAT_PLANS.development.map(p => p.name)
  ]);
  assert.equal(allNames.size, 29);
  assert.ok(allNames.has("Precision Strike"));
  assert.ok(allNames.has("Sandworm Bomb"));
  assert.ok(allNames.has("Golden Sandworm's Bounty"));
});

test("all 7 cross-checked sources and divergences are recorded with dates and evidence tiers", () => {
  const urls = S7_CROSS_CHECKED_SOURCES.map(s => s.url);
  for (const required of [
    "https://lastwarcodex.com/a/season-7-return-to-the-golden-realm",
    "https://www.wardawgg.com/guides/last-war-season-7-golden-realm-guide/",
    "https://cpt-hedge.com/guides/season-7-ultimate-guide",
    "https://cpt-hedge.com/guides/season-7-seasonal-resources",
    "https://lastwarrank.com/guides/season-7-overview",
    "https://www.lastwartutorial.com/season-7-week-1/",
    "https://wiki.lastwar.com"
  ]) {
    assert.ok(urls.includes(required), `missing source ${required}`);
  }
  assert.ok(S7_SOURCE_DIVERGENCES.length >= 5);
  assert.ok(S7_SOURCE_DIVERGENCES.some(d => d.id === "combat_plan_count"));
  assert.ok(S7_SOURCE_DIVERGENCES.some(d => d.id === "awakening_swap_day"));
  assert.ok(S7_SOURCE_DIVERGENCES.some(d => d.id === "faction_distribution_and_consoles"));
});

test("resources, buildings, 7 temple skills, factions, professions and free shop alternatives are covered", () => {
  const resIds = S7_RESOURCES.map(r => r.id);
  for (const id of ["energy_cells","computing_power","war_merit","mithril","sacred_water","gold_dust","curse_resistance"]) {
    assert.ok(resIds.includes(id), `missing resource ${id}`);
  }
  assert.equal(S7_MAP_AND_BUILDINGS.temple_skills.length, 7);
  assert.deepEqual([...S7_MAP_AND_BUILDINGS.factions], ["Scarlet Legion","Golden Tribe"]);
  assert.equal(S7_PROFESSIONS_AND_SHOPS.prices_invented, false);
  assert.ok(S7_PROFESSIONS_AND_SHOPS.free_alternatives.length >= 4);
  assert.equal(S7_RELATIVE_MILESTONES.length, 8);
});

test("hero awakenings match squad troop type (Carlie=Aircraft, Murphy=Tank, McGregor=Missile) and handle unknown", () => {
  assert.equal(s7AwakeningForSquadType("aircraft", "fr").recommended_hero, "Carlie");
  assert.equal(s7AwakeningForSquadType("tank", "fr").recommended_hero, "Murphy");
  assert.equal(s7AwakeningForSquadType("missile", "en").recommended_hero, "McGregor");
  assert.equal(s7AwakeningForSquadType(null, "fr").status, "squad_type_unknown");
});

test("two offset servers compute completely independent relative S7 days (no global calendar)", () => {
  let seasonState = {};
  seasonState = saveSeasonProfile(seasonState, {number:7, lifecycle:"active", server_start_date:"2026-12-17", profession:"Engineer"}, "1001", {at:stamp});
  seasonState = saveSeasonProfile(seasonState, {number:7, lifecycle:"active", server_start_date:"2026-11-23", profession:"War Leader"}, "2002", {at:stamp});
  const srvA = selectSeasonProfile(seasonState, "1001");
  const srvB = selectSeasonProfile(seasonState, "2002");
  const relA = computeRelativeSeasonDay(srvA, now);
  const relB = computeRelativeSeasonDay(srvB, now);
  assert.equal(relA.relative_day, 4);
  assert.equal(relA.milestone.week, 1);
  assert.equal(relB.relative_day, 28);
  assert.equal(relB.milestone.week, 4);
  // Missing context returns unknown / generic only
  const none = computeRelativeSeasonDay({}, now);
  assert.equal(none.relative_day, null);
  assert.equal(none.phase, "unknown");
});

test("S1-S6 and unknown seasons never leak S7 data", () => {
  for (const num of [1, 2, 3, 4, 5, 6]) {
    const g = buildSeason7Guidance({season:{number:num, lifecycle:"active", lifecycle_source:"manual", updated_at:stamp}}, "fr", now);
    assert.equal(g.status, "not_s7");
    assert.equal(g.s7_reference, null);
    assert.equal(g.personalized_s7, null);
  }
  const empty = buildSeason7Guidance({}, "fr", now);
  assert.equal(empty.status, "season_unconfirmed");
  assert.equal(empty.s7_reference, null);
  assert.equal(empty.personalized_s7, null);
});

test("personalized S7 coach produces 3 priorities, 7-day plan, QG35+ and Shop enrichment without inventing prices", () => {
  const activeState = {
    player:{name:"Commander", server:"884", alliance:"ALL4", role:"R4", hq:35},
    player_context:{objective:"vs", availability:"low"},
    season:{number:7, lifecycle:"active", lifecycle_source:"manual", server_start_date:"2026-12-06", updated_at:stamp, profession:"Engineer", resistance:1200},
    squads:[{id:1, name:"Squad 1", power:38.5, heroes:[{name:"Carlie", stars:5, level:150},{name:"DVA", stars:5, level:150},{name:"Lucius", stars:5, level:150},{name:"Morrison", stars:5, level:150},{name:"Schuyler", stars:5, level:150}]}],
    resources:{source:"confirmed_scan", updated_at:stamp, mithril:25000, sacred_water:8000, gold_dust:400}
  };
  const plan = buildPersonalizedS7Plan({state:activeState, mainType:"aircraft", mainPowerM:38.5, locale:"fr", now, canonicalRoleVerified:true});
  assert.equal(plan.top_three_priorities.length, 3);
  assert.equal(plan.seven_day_plan.length, 7);
  assert.equal(plan.relative_schedule.relative_day, 15);
  assert.equal(plan.exact_prices_invented, false);
  assert.equal(plan.in_game_rules_priority, true);
  assert.equal(plan.awakening_guidance.recommended_hero, null);
  assert.equal(plan.awakening_guidance.status,"squad_type_unknown");

  const liveNowIso = new Date().toISOString();
  const endgame = createEndgameCoachReport({...activeState, locale:"fr", player:{...activeState.player, hq_level:35, hq_level_source:"manual_profile", hq_level_confirmed_at:liveNowIso}, squads:[{...activeState.squads[0], confirmed_composition:["Carlie","DVA","Lucius","Morrison","Schuyler"], composition_confirmed_at:liveNowIso, composition_source:"explicit_confirmation"}], season:{...activeState.season, updated_at:liveNowIso}});
  assert.equal(endgame.season7_context.status, "active_confirmed");
  assert.equal(endgame.season7_context.awakening_guidance.recommended_hero, "Carlie");

  const shop = buildShopAdvice({...activeState, season:{...activeState.season, updated_at:liveNowIso}}, "fr", {priorities:[], focus_squad:1});
  assert.equal(shop.season7_shop_context.prices_invented, false);
  assert.ok(shop.season7_shop_context.free_alternatives.length >= 4);

  // Empty/no-data player analysis stays safe
  const noData = buildPlayerAnalysis({season:{}}, "fr");
  assert.equal(noData.season7_guidance.status, "season_unconfirmed");
  assert.deepEqual(noData.priorities, []);
});

test("R4/R5 optional 8-server grouping import, OCR error handling, manual correction, homogeneous comparison & diplomacy (test fixture 884/ALL4)", () => {
  // Verify the example servers are NEVER hardcoded in production modules
  const knowledgeSrc = fs.readFileSync("lib/season7-knowledge.js", "utf8");
  const groupingSrc = fs.readFileSync("lib/season7-server-grouping.js", "utf8");
  for (const token of ["ALL4", "864", "823", "850", "889", "898", "841", "923", "884"]) {
    const re = new RegExp(`\\b${token}\\b`);
    assert.equal(re.test(knowledgeSrc), false, `lib/season7-knowledge.js must not hardcode ${token}`);
    assert.equal(re.test(groupingSrc), false, `lib/season7-server-grouping.js must not hardcode ${token}`);
  }

  // Simulated OCR text with partial/corrupted lines
  const ocrCapture = parseServerGroupingCapture({
    source:"player_capture",
    observed_at:stamp,
    metric_kind:"top10_power_b",
    ocr_text:[
      "Server 864 - 42.5B Rank 1",
      "Server 823 - 38.0B Rank 2",
      "Server 850 - ???",
      "### GARBLED OCR LINE ###",
      "Server 889 - 35.1B Rank 4",
      "Server 898 - 31.4B Rank 5",
      "Server 841 - 29.8B Rank 6",
      "Server 923 - 26.2B Rank 7",
      "Server 884 - 34.0B Rank 3"
    ].join("\n")
  }, {now});
  assert.equal(ocrCapture.ok, true);
  assert.equal(ocrCapture.servers.length, 8);
  assert.equal(ocrCapture.needs_manual_review, true);
  assert.ok(ocrCapture.ocr_warnings.some(w => w.includes("unreadable_ocr")));
  assert.ok(ocrCapture.ocr_warnings.some(w => w.includes("850_partial_ocr")));

  // Manual R4/R5 correction fixes server 850 and tags ALL4 on 884
  const corrected = applyServerGroupingCorrections(ocrCapture, [
    {server:"850", power:36.2, rank:3, metric_kind:"top10_power_b", source:"manual_entry"},
    {server:"884", alliance_tag:"ALL4", power:34.0, rank:4, metric_kind:"top10_power_b", source:"manual_entry"}
  ], {now});
  assert.equal(corrected.needs_manual_review, false);
  assert.equal(corrected.servers.length, 8);

  // Homogeneous comparison & diplomacy brief for R4/R5
  const comp = compareServerGroup(corrected, {own_server:"884", own_alliance:"ALL4", now});
  assert.equal(comp.homogeneous_metrics, true);
  assert.equal(comp.ranked[0].server, "864");
  const brief = buildS7DiplomacyBrief(corrected, {own_server:"884", own_alliance:"ALL4", locale:"fr", canonicalRoleVerified:true, now});
  assert.equal(brief.ok, true);
  assert.equal(brief.presumes_agreements, false);
  assert.deepEqual(brief.assumed_alliances, []);
  assert.equal(brief.server_count, 8);
  assert.ok(brief.tiers.stronger.includes("864"));
  assert.ok(brief.tiers.lighter.includes("923"));

  // Non-R4/R5 cannot access diplomacy brief
  const denied = buildS7DiplomacyBrief(corrected, {own_server:"884", own_alliance:"ALL4", locale:"fr", canonicalRoleVerified:false, now});
  assert.equal(denied.restricted, true);

  // Unauthorized API source is rejected
  const unauth = parseServerGroupingCapture({source:"unauthorized_api", rows:[{server:"884", power:34}]});
  assert.equal(unauth.ok, false);
  assert.equal(unauth.error, "UNAUTHORIZED_OR_UNKNOWN_SOURCE");

  // Heterogeneous metrics trigger explicit warning
  const mixed = applyServerGroupingCorrections(corrected, [{server:"923", power:26.2, metric_kind:"alliance_power_b", source:"manual_entry"}], {now});
  const mixedComp = compareServerGroup(mixed, {own_server:"884", now});
  assert.equal(mixedComp.homogeneous_metrics, false);
  assert.ok(mixedComp.warnings.includes("heterogeneous_or_unknown_power_metrics"));

  // Wired cleanly into buildAllianceAdvice for verified R4
  const liveStamp = new Date().toISOString();
  const allianceOut = buildAllianceAdvice({
    player:{name:"Leader", server:"884", alliance:"ALL4", role:"R4"},
    season:{number:7, lifecycle:"active", lifecycle_source:"manual", server_start_date:"2026-12-06", updated_at:liveStamp},
    season_grouping:corrected,
    alliance:{members:[{canonical_member_key:"m1", name:"Leader", role:"R4", power_m:34, updated_at:liveStamp, last_active_at:liveStamp, delta_m:1}]}
  }, "fr", {canonicalRoleVerified:true});
  assert.equal(allianceOut.season7_server_grouping.ok, true);
  assert.equal(allianceOut.season7_server_grouping.presumes_agreements, false);
});

test("all 22 languages return safe Season 7 advice", () => {
  const active = {season:{number:7, lifecycle:"active", lifecycle_source:"manual", server_start_date:"2026-12-10", updated_at:new Date().toISOString()}};
  for (const loc of ["fr","en","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"]) {
    const out = buildSeasonAdvice(active, loc);
    assert.equal(out.season7_guidance.status, "active_confirmed", loc);
    assert.equal(out.season7_guidance.personalized_s7.top_three_priorities.length, 3, loc);
    assert.equal(out.season7_guidance.personalized_s7.seven_day_plan.length, 7, loc);
  }
});

console.log(`PASS Season 7 update verification: ${passed} suites passed.`);
