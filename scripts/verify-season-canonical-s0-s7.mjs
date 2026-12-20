import assert from "node:assert/strict";
import fs from "node:fs";
import {translationEntry} from "../i18n.js";
import {SUPPORTED_22_LOCALES, SEASON_CANONICAL_UI_I18N} from "../lib/season-canonical-i18n.js";
import {
  SEASON_CANONICAL_REGISTRY, getCanonicalSeason, computeCanonicalRelativeDay, buildCanonicalSeasonPlan, buildSeasonMobileBrief
} from "../lib/season-canonical-registry.js";
import {saveSeasonProfile, selectSeasonProfile} from "../lib/season-manual-state.js";
import {buildSeasonManualGuidance} from "../lib/season-manual-guidance.js";
import {buildSeason7Guidance} from "../lib/season7-guidance.js";
import {S6_AWAKENING_HEROES} from "../lib/season6-awakening.js";
import {S7_COMBAT_PLANS} from "../lib/season7-knowledge.js";
import {parseServerGroupingCapture, applyServerGroupingCorrections, buildS7DiplomacyBrief} from "../lib/season7-server-grouping.js";
import {createEndgameCoachReport} from "../lib/endgame-coach.js";
import {buildPlayerAnalysis, buildShopAdvice, buildAllianceAdvice, buildSeasonAdvice} from "../api/advice.js";

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`S0-S7 CANONICAL ✓ ${name}`); };

const now = Date.parse("2026-12-20T12:00:00.000Z");
const stamp = new Date(now).toISOString();

test("canonical registry covers S0 through S7 with dated sources, limits, zero invented prices, and in-game priority", () => {
  for (let n = 0; n <= 7; n++) {
    const s = getCanonicalSeason(n);
    assert.ok(s, `missing S${n}`);
    assert.equal(s.number, n);
    assert.equal(s.code, `S${n}`);
    assert.equal(s.in_game_rules_priority, true);
    assert.equal(s.prices_invented, false);
    assert.ok(s.sources.length >= 4, `S${n} needs >=4 verified sources`);
    assert.ok(s.sources.every(src => /^\d{4}-\d{2}-\d{2}$/.test(src.reviewed_on) && src.url.startsWith("https://")), `S${n} dated https sources`);
    assert.ok(s.divergences.length >= 1, `S${n} divergences`);
    assert.ok(s.limits.length >= 1, `S${n} limits`);
    assert.ok(s.resources.length >= 3, `S${n} resources`);
    assert.ok(s.buildings.length >= 3, `S${n} buildings`);
    assert.ok(s.relative_milestones.length >= 4, `S${n} relative milestones`);
    assert.ok(s.shops.free_alternatives.length >= 2, `S${n} free shop alternatives`);
  }
  // Preserves S6 awakening and S7 29 combat plans intact
  assert.deepEqual(Object.keys(S6_AWAKENING_HEROES).sort(), ["DVA", "Kimberly", "Tesla"]);
  assert.equal(S7_COMBAT_PLANS.total, 29);
});

test("two offset servers track independent seasons (S0..S7) and relative start dates with no global calendar", () => {
  let seasonState = {};
  seasonState = saveSeasonProfile(seasonState, {number:0, lifecycle:"active", server_start_date:"2026-11-20"}, "1001", {at:stamp});
  seasonState = saveSeasonProfile(seasonState, {number:4, lifecycle:"active", server_start_date:"2026-12-01", profession:"Engineer"}, "2002", {at:stamp});
  const srvA = selectSeasonProfile(seasonState, "1001");
  const srvB = selectSeasonProfile(seasonState, "2002");
  assert.equal(srvA.number, 0);
  assert.equal(srvB.number, 4);
  const relA = computeCanonicalRelativeDay(0, srvA, now);
  const relB = computeCanonicalRelativeDay(4, srvB, now);
  assert.equal(relA.relative_day, 31);
  assert.equal(relB.relative_day, 20);
  // Missing start date & day returns unknown
  const none = computeCanonicalRelativeDay(3, {}, now);
  assert.equal(none.relative_day, null);
  assert.equal(none.phase, "unknown");
});

test("strict season isolation: S0-S6 never leak S7, and interseason/ended/unknown/S8+ return general advice only", () => {
  for (let n = 0; n <= 6; n++) {
    const g7 = buildSeason7Guidance({season:{number:n, lifecycle:"active", lifecycle_source:"manual", updated_at:stamp}}, "fr", now);
    assert.equal(g7.status, "not_s7", `S${n} must not activate S7`);
    const plan = buildCanonicalSeasonPlan({seasonNumber:n, state:{season:{number:n, lifecycle:"active", server_start_date:"2026-12-10"}}, locale:"fr", now});
    assert.equal(plan.status, "active_confirmed");
    assert.equal(plan.season_number, n);
    assert.equal(plan.top_three_priorities.length, 3);
    assert.equal(plan.seven_day_plan.length, 7);
  }
  for (const bad of [
    {number:null, lifecycle:"unknown"},
    {number:5, lifecycle:"interseason"},
    {number:6, lifecycle:"ended"},
    {number:8, lifecycle:"active"}
  ]) {
    const out = buildCanonicalSeasonPlan({state:{season:bad}, locale:"fr", now});
    assert.notEqual(out.status, "active_confirmed");
    assert.deepEqual(out.top_three_priorities, []);
    assert.deepEqual(out.seven_day_plan, []);
  }
});

test("all 4 coaches (Player, Alliance, Shop, QG35+) and Season manual guidance integrate S0-S7 cleanly with missing-data safety", () => {
  const liveStamp = new Date(now).toISOString();
  const s5State = {
    player:{name:"Commander", server:"1001", alliance:"TAG1", role:"R4", hq_level:35, hq_level_source:"manual_profile", hq_level_confirmed_at:liveStamp},
    season:{number:5, lifecycle:"active", lifecycle_source:"manual", server_start_date:"2026-12-05", updated_at:liveStamp, profession:"Engineer"},
    squads:[{id:1, name:"Squad 1", power:36, confirmed_composition:["Kimberly","Murphy","Marshall","Williams","Stetmann"], composition_confirmed_at:liveStamp, composition_source:"explicit_confirmation", heroes:[{name:"Kimberly",stars:5,level:150},{name:"Murphy",stars:5,level:150},{name:"Marshall",stars:5,level:150},{name:"Williams",stars:5,level:150},{name:"Stetmann",stars:5,level:150}]}],
    alliance:{members:[{canonical_member_key:"m1", name:"Commander", role:"R4", power_m:36, updated_at:liveStamp, last_active_at:liveStamp, delta_m:1}]}
  };
  const pOut = buildPlayerAnalysis(s5State, "fr");
  assert.equal(pOut.canonical_season_context.season_code, "S5");
  assert.equal(pOut.canonical_season_context.top_three_priorities.length, 3);
  const shOut = buildShopAdvice(s5State, "fr", {priorities:[], focus_squad:1});
  assert.equal(shOut.canonical_season_context.season_code, "S5");
  assert.equal(shOut.canonical_season_context.prices_invented, false);
  const alOut = buildAllianceAdvice(s5State, "fr", {canonicalRoleVerified:true});
  assert.equal(alOut.canonical_season_context.season_code, "S5");
  const egOut = createEndgameCoachReport({...s5State, locale:"fr"});
  assert.equal(egOut.season_context.season_code, "S5");
  assert.equal(egOut.season7_context, null);
  const s0Manual = buildSeasonManualGuidance({number:0, lifecycle:"active", lifecycle_source:"manual", server_start_date:"2026-12-01", updated_at:liveStamp}, "fr", {now});
  assert.equal(s0Manual.status, "active");
  assert.equal(s0Manual.season_number, 0);
  assert.equal(s0Manual.canonical_season.seven_day_plan.length, 7);

  // Missing-data safety
  const emptyPlayer = buildPlayerAnalysis({}, "fr");
  assert.equal(emptyPlayer.canonical_season_context.status, "season_unconfirmed");
  const emptySeason = buildSeasonAdvice({}, "fr");
  assert.equal(emptySeason.canonical_season_context.status, "season_unconfirmed");
});

test("all 22 languages have 100% localized UI keys, S0-S7 3-priority + 7-day plans, and S7 R4/R5 diplomacy brief", () => {
  assert.equal(SUPPORTED_22_LOCALES.length, 22);
  const uiKeys = Object.keys(SEASON_CANONICAL_UI_I18N["en-GB"]);
  const group = parseServerGroupingCapture({source:"player_capture", metric_kind:"top10_power_b", ocr_text:"Server 1001 - 42B Rank 1\nServer 1002 - 35B Rank 2"}, {now});
  for (const locale of SUPPORTED_22_LOCALES) {
    for (const key of uiKeys) {
      const entry = translationEntry(locale, key);
      assert.equal(entry.status, "localized", `${locale}/${key} must be localized`);
    }
    const plan = buildCanonicalSeasonPlan({seasonNumber:3, state:{season:{number:3, lifecycle:"active", server_start_date:"2026-12-10"}}, locale, now});
    assert.equal(plan.top_three_priorities.length, 3, locale);
    assert.equal(plan.seven_day_plan.length, 7, locale);
    const brief = buildS7DiplomacyBrief(group, {own_server:"1002", locale, canonicalRoleVerified:true, now});
    assert.equal(brief.ok, true, locale);
    assert.equal(brief.presumes_agreements, false, locale);
    assert.ok(brief.diplomacy_options.length === 3, locale);
  }
});

test("UI exposes S0-S7, optional server_start_date, 7-day plan, and R4/R5-only S7 grouping with zero hardcoded servers", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const app = fs.readFileSync("app.js", "utf8");
  const regSrc = fs.readFileSync("lib/season-canonical-registry.js", "utf8");
  assert.match(html, /<option value="0" data-i18n="season_s0_option">/);
  assert.match(html, /id="seasonManualStartDate"/);
  assert.match(html, /id="seasonCanonicalPlan"/);
  assert.match(html, /id="s7GroupingSection" class="section allianceManagerOnly"/);
  assert.match(html, /id="s7GroupingParseBtn"/);
  assert.match(html, /id="s7GroupingApplyBtn"/);
  assert.doesNotMatch(html, /id="scanSeasonBtn"/);
  assert.match(app, /parseServerGroupingCapture/);
  assert.match(app, /applyServerGroupingCorrections/);
  assert.match(app, /buildS7DiplomacyBrief/);
  for (const token of ["ALL4", "864", "823", "850", "889", "898", "841", "923", "884"]) {
    const re = new RegExp(`\\b${token}\\b`);
    assert.equal(re.test(regSrc), false, `canonical registry must not hardcode ${token}`);
  }
});

test("mobile brief: all 8 seasons S0-S7 x preseason/active/unknown, S7 preseason accuracy, alliance relevance, collapsible UI, zero AI warnings, FR tutoiement", () => {
  const html = fs.readFileSync("index.html", "utf8");
  // Mobile layout order: advice section appears BEFORE manual form; collapsibles are closed by default
  assert.ok(html.indexOf('id="seasonAdviceSection"') < html.indexOf('id="seasonManualForm"'), "advice must appear before form on mobile");
  assert.match(html, /<details id="seasonDetailsCollapsible" class="seasonCollapsible">/);
  assert.match(html, /<details id="seasonSourcesCollapsible" class="seasonCollapsible">/);
  assert.match(html, /<details id="seasonTopicsCollapsible" class="seasonCollapsible">/);
  assert.doesNotMatch(html, /<details id="seasonDetailsCollapsible"[^>]*\bopen\b/);
  assert.doesNotMatch(html, /<details id="seasonSourcesCollapsible"[^>]*\bopen\b/);
  assert.doesNotMatch(html, /<details id="seasonTopicsCollapsible"[^>]*\bopen\b/);

  // S7 preseason exact behavior (stamina/speedups + main squad today; Blessing Fountains/Sacred Water/resistance ONLY at confirmed launch)
  const soloS7Pre = buildSeasonMobileBrief({
    seasonNumber: 7,
    lifecycle: "preseason",
    state: {
      player: { hq_level: 34 },
      squads: [{ id: 1, type: "Tank", power: 36.2 }],
      season: { number: 7, lifecycle: "preseason", lifecycle_source: "manual", updated_at: stamp }
    },
    locale: "fr",
    now
  });
  assert.equal(soloS7Pre.priorities.length, 3);
  assert.equal(new Set(soloS7Pre.priorities).size, 3);
  assert.match(soloS7Pre.priorities[0], /chars · 36\.2M/);
  assert.match(soloS7Pre.priorities[1], /endurance.*accélérateurs/i);
  assert.match(soloS7Pre.priorities[2], /Murphy/);
  assert.equal(soloS7Pre.next_milestone_heading, "Dès le lancement confirmé");
  assert.match(soloS7Pre.today_actions.join(" "), /endurance|escouade/i);
  assert.doesNotMatch(soloS7Pre.today_actions.join(" "), /Fontaines|Eau sacrée|Mithril/i);
  assert.match(soloS7Pre.next_milestone_actions.join(" "), /Fontaines de bénédiction.*Eau sacrée.*résistance/i);
  assert.deepEqual(soloS7Pre.alliance_actions, [], "solo player must not see alliance advice");

  // Alliance member vs verified R4/R5
  const allyMember = buildSeasonMobileBrief({
    seasonNumber: 7,
    lifecycle: "preseason",
    state: { player: { alliance: "TAG1", role: "R4" }, season: { number: 7, lifecycle: "preseason" } },
    locale: "fr",
    now,
    canonicalRoleVerified: false
  });
  const allyLeader = buildSeasonMobileBrief({
    seasonNumber: 7,
    lifecycle: "preseason",
    state: { player: { alliance: "TAG1", role: "R4" }, season: { number: 7, lifecycle: "preseason" } },
    locale: "fr",
    now,
    canonicalRoleVerified: true
  });
  assert.equal(allyMember.alliance_actions.length, 1);
  assert.equal(allyLeader.alliance_actions.length, 1);
  assert.notEqual(allyMember.alliance_actions[0], allyLeader.alliance_actions[0], "unverified R4 must not get R4/R5 leader advice");

  // All 8 seasons S0-S7 x preseason/active + unknown: non-redundant, zero AI warnings, zero FR vouvoiement, no repeated Pré-saison
  for (let n = 0; n <= 7; n++) {
    for (const phase of ["preseason", "active"]) {
      const b = buildSeasonMobileBrief({
        seasonNumber: n,
        lifecycle: phase,
        state: { player: { alliance: "TAG1", hq_level: 32 }, squads: [{ id: 1, type: "Aircraft", power: 28 }], season: { number: n, lifecycle: phase, server_start_date: "2026-12-10", profession: "Engineer", resistance: 120 } },
        locale: "fr",
        now,
        canonicalRoleVerified: true
      });
      assert.equal(b.priorities.length, 3, `S${n}/${phase} 3 priorities`);
      assert.equal(new Set(b.priorities).size, 3, `S${n}/${phase} unique priorities`);
      assert.ok(b.today_actions.length >= 1, `S${n}/${phase} today actions`);
      assert.ok(b.next_milestone_actions.length >= 1, `S${n}/${phase} next milestone actions`);
      assert.ok(b.avoid.length >= 2 && new Set(b.avoid).size === b.avoid.length, `S${n}/${phase} unique avoid`);
      const allFrText = [...b.priorities, ...b.today_actions, ...b.next_milestone_actions, ...b.alliance_actions, ...b.avoid, b.in_game_note].join(" ");
      assert.doesNotMatch(allFrText, /n[’']invente pas|aucun coût ni date fixe n[’']est inventé|sans inventer/i, `S${n}/${phase} no AI warnings`);
      assert.doesNotMatch(allFrText, /\b(vous|votre|vos)\b/i, `S${n}/${phase} FR tutoiement`);
      const manual = buildSeasonManualGuidance({ number: n, lifecycle: phase, lifecycle_source: "manual", updated_at: stamp }, "fr", { now });
      const preMatches = (manual.advice.match(/pré-saison/gi) || []).length;
      assert.ok(preMatches <= 1, `S${n}/${phase} advice must not repeat Pré-saison: ${manual.advice}`);
    }
  }
  const unk = buildSeasonMobileBrief({ seasonNumber: null, lifecycle: "unknown", state: {}, locale: "fr", now });
  assert.equal(unk.priorities.length, 3);
  assert.deepEqual(unk.alliance_actions, []);
  for (const locale of SUPPORTED_22_LOCALES) {
    const b22 = buildSeasonMobileBrief({ seasonNumber: 7, lifecycle: "preseason", state: { player: { alliance: "TAG1" } }, locale, now });
    assert.equal(b22.priorities.length, 3, locale);
    assert.ok(b22.today_actions.length >= 1, locale);
    assert.ok(b22.next_milestone_actions.length >= 1, locale);
    assert.ok(b22.avoid.length >= 2, locale);
  }
});

console.log(`PASS Canonical S0-S7 verification: ${passed} suites passed.`);
