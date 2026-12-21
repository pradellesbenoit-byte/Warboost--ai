import assert from "node:assert/strict";
import fs from "node:fs";
import {buildSeason7WarPlan, parseSeason7TargetsText, parseSeason7DiplomacyText} from "../lib/season7-war-plan.js";
import {SEASON7_WAR_PLAN_UI_I18N} from "../lib/season7-war-plan-copy.js";
import {createAdviceHandler} from "../api/advice.js";
import {LANGUAGES, translationEntry} from "../i18n.js";

const NOW = Date.now();
const FRESH_TS = new Date(NOW - 2 * 3600 * 1000).toISOString();
const STALE_TS = new Date(NOW - 20 * 86400 * 1000).toISOString();

function syntheticState(overrides = {}) {
  return {
    player: { name: "LeaderOne", server_id: "1001", alliance: "SYN4", role: "R5" },
    season: {
      number: 7,
      lifecycle: "active",
      lifecycle_source: "manual",
      updated_at: FRESH_TS,
      day: 12
    },
    alliance: {
      id: "alliance-syn-1",
      tag: "SYN4",
      name: "Synthetic Four",
      server_id: "1001",
      members: [
        { canonical_member_key: "m1", player_id: "u1", name: "LeaderOne", role: "R5", server_id: "1001", alliance_tag: "SYN4", warboost_linked: true, identity_basis: "lastwar_nickname_server_alliance", squad_power_m: 44.5, squad_type: "missile", squad_power_updated_at: FRESH_TS, power_m: 150, hq_level: 34 },
        { canonical_member_key: "m2", player_id: "u2", name: "TankTwo", role: "R4", server_id: "1001", alliance_tag: "SYN4", identity_basis: "lastwar_nickname_server_alliance", squad_power_m: 41.2, squad_type: "tank", squad_power_updated_at: FRESH_TS, power_m: 140, hq_level: 33 },
        { canonical_member_key: "m3", player_id: "u3", name: "AirThree", role: "R3", server_id: "1001", alliance_tag: "SYN4", identity_basis: "lastwar_nickname_server_alliance", squad_power_m: 38.8, squad_type: "aircraft", squad_power_updated_at: FRESH_TS, power_m: 128, hq_level: 32 },
        { canonical_member_key: "m4", player_id: "u4", name: "FallbackFour", role: "R2", server_id: "1001", alliance_tag: "SYN4", power_m: 112.4, hq_level: 31 },
        { canonical_member_key: "m5", player_id: "u5", name: "HqFive", role: "R2", server_id: "1001", alliance_tag: "SYN4", hq_level: 30 },
        { canonical_member_key: "m6", player_id: "u6", name: "UnconfirmedSix", role: "R1", server_id: "1001", alliance_tag: "SYN4", squad_power_m: 50.0, squad_type: "tank", squad_power_updated_at: FRESH_TS }
      ]
    },
    event_availability: [
      { event_type: "season", canonical_member_key: "m1", status: "present", source: "player_self_report", updated_at: FRESH_TS },
      { event_type: "season", canonical_member_key: "m2", status: "present", source: "player_self_report", updated_at: FRESH_TS },
      { event_type: "season", canonical_member_key: "m3", status: "present", source: "alliance_manager_manual", updated_at: FRESH_TS },
      { event_type: "season", canonical_member_key: "m4", status: "present", source: "player_self_report", updated_at: FRESH_TS },
      { event_type: "season", canonical_member_key: "m5", status: "present", source: "player_self_report", updated_at: FRESH_TS },
      // m6 has only a legacy unsourced row -> must NOT be assumed present
      { event_type: "season", canonical_member_key: "m6", status: "present", source: "legacy", updated_at: FRESH_TS }
    ],
    season_grouping: {
      servers: [
        { server: "1001", power: 32.0, rank: 3, metric_kind: "top10_power_b", observed_at: FRESH_TS },
        { server: "1002", power: 42.5, rank: 1, metric_kind: "top10_power_b", observed_at: FRESH_TS },
        { server: "1003", power: 31.2, rank: 4, metric_kind: "top10_power_b", observed_at: FRESH_TS },
        { server: "1004", power: 22.0, rank: 7, metric_kind: "top10_power_b", observed_at: FRESH_TS }
      ]
    },
    ...overrides
  };
}

function mockRes() {
  const res = { statusCode: 200, body: null, headers: {} };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (payload) => { res.body = payload; return res; };
  return res;
}

// 1. Pure engine R4/R5 & own-alliance & Season 7 exclusivity guards
{
  const denied = buildSeason7WarPlan({ state: syntheticState(), canonicalRoleVerified: false, locale: "fr", now: NOW });
  assert.equal(denied.ok, false);
  assert.equal(denied.restricted, true);
  assert.equal(denied.error, "alliance_manager_role_required");

  const crossAlliance = buildSeason7WarPlan({
    state: syntheticState(),
    canonicalRoleVerified: true,
    allianceScopeId: "other-alliance-999",
    locale: "fr",
    now: NOW
  });
  assert.equal(crossAlliance.ok, false);
  assert.equal(crossAlliance.error, "alliance_scope_mismatch");

  for (const otherSeason of [0, 1, 3, 6, 8]) {
    const s = syntheticState({ season: { number: otherSeason, lifecycle: "active", lifecycle_source: "manual", updated_at: FRESH_TS } });
    const res = buildSeason7WarPlan({ state: s, canonicalRoleVerified: true, locale: "fr", now: NOW });
    assert.equal(res.ok, false, `S${otherSeason} must be rejected`);
    assert.equal(res.error, "season7_only");
  }
}

// 2. Preview guard when S7 is not confirmed active
{
  const preState = syntheticState({ season: { number: 7, lifecycle: "preseason", lifecycle_source: "manual", updated_at: FRESH_TS } });
  const blocked = buildSeason7WarPlan({ state: preState, planInput: { targets_text: "Ville niv. 4 | Nord" }, canonicalRoleVerified: true, locale: "fr", now: NOW });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.requires_preview_confirmation, true);

  const preview = buildSeason7WarPlan({
    state: preState,
    planInput: { targets_text: "Ville niv. 4 | Nord", preview_mode: true },
    canonicalRoleVerified: true,
    locale: "fr",
    now: NOW
  });
  assert.equal(preview.ok, true);
  assert.equal(preview.preview_only, true);
  assert.equal(preview.plan_status, "preview_operational");
  assert.match(preview.preview_warning, /PRÉVISUALISATION/);
  assert.match(preview.alliance_message, /\[SYN4\]/);
  assert.match(preview.alliance_message, /PRÉVISUALISATION/);
}

// 3. Operational plan: balanced groups, zero duplicates, fallback labels, unconfirmed excluded, diplomacy split, schedule optional
{
  const plan = buildSeason7WarPlan({
    state: syntheticState(),
    planInput: {
      targets_text: "Ville niv. 4 | Secteur Nord\nTemple Est | Zone centrale",
      schedule_time: "Samedi 20:00",
      schedule_tz: "UTC",
      diplomacy_text: "SRV1002 | alliée | confirmé\nSRV1005 | adverse | suggestion"
    },
    canonicalRoleVerified: true,
    locale: "fr",
    now: NOW
  });
  assert.equal(plan.ok, true);
  assert.equal(plan.plan_status, "operational");
  assert.equal(plan.invented_facts, false);
  assert.equal(plan.priority_objective.name, "Ville niv. 4");
  assert.equal(plan.priority_objective.location, "Secteur Nord");
  assert.equal(plan.ordered_steps.length, 2);
  assert.equal(plan.schedule.display, "Samedi 20:00 (UTC)");

  // Exactly 5 confirmed available members; m6 (unconfirmed) must NOT be included
  const assigned = plan.groups.flatMap((g) => g.members);
  assert.equal(assigned.length, 5);
  const uniqueKeys = new Set(assigned.map((m) => m.member_key));
  assert.equal(uniqueKeys.size, 5, "zero duplicate players across groups");
  assert.equal(uniqueKeys.has("m6"), false, "unconfirmed availability must not be assumed present");
  assert.ok(plan.warnings.some((w) => w.code === "unconfirmed_availability_excluded"));
  assert.ok(plan.warnings.some((w) => w.code === "fallback_or_stale_power_used"));

  // Balanced group sizes (5 players -> 2, 2, 1)
  const counts = plan.groups.map((g) => g.members.length).sort((a, b) => b - a);
  assert.deepEqual(counts, [2, 2, 1]);

  // Power provenance & fallback tagging
  const byKey = Object.fromEntries(assigned.map((m) => [m.member_key, m]));
  assert.equal(byKey.m1.power_source, "squad_recent");
  assert.equal(byKey.m1.confidence, "high");
  assert.equal(byKey.m4.power_source, "player_power_fallback");
  assert.equal(byKey.m5.power_source, "hq_fallback");
  assert.equal(byKey.m5.power_unit, "HQ");

  // Diplomacy: confirmed agreement strictly separated from unconfirmed suggestions
  assert.equal(plan.diplomacy.presumes_agreements, false);
  assert.equal(plan.diplomacy.confirmed_agreements.length, 1);
  assert.equal(plan.diplomacy.confirmed_agreements[0].label, "SRV1002");
  assert.equal(plan.diplomacy.confirmed_agreements[0].status, "ally");
  assert.ok(plan.diplomacy.unconfirmed_suggestions.some((d) => d.label === "SRV1005" && d.confirmed === false));

  // Plan B & real alliance tag chat message
  assert.equal(plan.plan_b.stronger_servers_detected, true);
  assert.match(plan.alliance_message, /^\[SYN4\]/);
  assert.match(plan.alliance_message, /Ville niv\. 4/);
  assert.match(plan.alliance_message, /Samedi 20:00 \(UTC\)/);
}

// 4. Schedule omitted when not provided + heterogeneous & stale 8-server metrics flagged
{
  const mixedState = syntheticState({
    season_grouping: {
      servers: [
        { server: "1001", power: 32.0, rank: 2, metric_kind: "top10_power_b", observed_at: FRESH_TS },
        { server: "1002", power: 98.0, rank: 1, metric_kind: "server_power_b", observed_at: STALE_TS }
      ]
    }
  });
  const plan = buildSeason7WarPlan({
    state: mixedState,
    planInput: { targets_text: "Site de fouilles A" },
    canonicalRoleVerified: true,
    locale: "en-GB",
    now: NOW
  });
  assert.equal(plan.ok, true);
  assert.equal(plan.schedule, null, "schedule must not be invented");
  assert.equal(plan.diplomacy.homogeneous_metrics, false);
  assert.ok(plan.warnings.some((w) => w.code === "heterogeneous_grouping_metrics"));
  assert.ok(plan.warnings.some((w) => w.code === "stale_grouping_data"));
}

// 5. Insufficient data -> conditional preparation only (no invented targets, no operational claim)
{
  const emptyAvailState = syntheticState({ event_availability: [] });
  const cond = buildSeason7WarPlan({
    state: emptyAvailState,
    planInput: {},
    canonicalRoleVerified: true,
    locale: "fr",
    now: NOW
  });
  assert.equal(cond.ok, true);
  assert.equal(cond.plan_status, "conditional_preparation");
  assert.equal(cond.priority_objective, null);
  assert.deepEqual(cond.groups, []);
  assert.equal(cond.invented_facts, false);
  assert.deepEqual(cond.missing_required.map((m) => m.field), ["targets", "available_players"]);
}

// 6. Server endpoint api/advice.js scope=season7_war_plan (R4/R5, cross-alliance, R3 denied, PRO denied)
{
  const st = syntheticState();
  const makeServices = (role = "R5") => ({
    configured: () => true,
    getProfile: async () => ({ state: { player: { name: "LeaderOne", server_id: "1001" }, alliance: { tag: "SYN4" } } }),
    getAllianceMembership: async () => ({ player_id: "u1", alliance_id: "alliance-syn-1", role, updated_at: FRESH_TS }),
    getAllianceRoster: async () => ({
      membership: { player_id: "u1", alliance_id: "alliance-syn-1", role, updated_at: FRESH_TS },
      alliance: {
        id: "alliance-syn-1",
        tag: "SYN4",
        name: "Synthetic Four",
        server_id: "1001",
        owner_player_id: role === "R5" ? "u1" : "other-owner",
        roster: st.alliance.members.map((m) => m.player_id === "u1" ? { ...m, role } : m)
      }
    })
  });

  // 6a. Verified R5 allowed
  const handlerR5 = createAdviceHandler({
    authenticate: async () => ({ user: { id: "u1" } }),
    allianceServices: makeServices("R5")
  });
  const resOk = mockRes();
  await handlerR5({
    method: "POST",
    body: {
      scope: "season7_war_plan",
      locale: "fr",
      alliance_id: "alliance-syn-1",
      alliance_tag: "SYN4",
      state: st,
      plan_input: { targets_text: "Ville niv. 4 | Nord" }
    }
  }, resOk);
  assert.equal(resOk.statusCode, 200);
  assert.equal(resOk.body.ok, true);
  assert.equal(resOk.body.access_basis, "canonical_cloud_alliance_membership");
  assert.equal(resOk.body.plan.plan_status, "operational");

  // 6b. Cross-alliance request rejected with 403
  const resCross = mockRes();
  await handlerR5({
    method: "POST",
    body: {
      scope: "season7_war_plan",
      locale: "fr",
      alliance_id: "alliance-other-999",
      state: st,
      plan_input: { targets_text: "Ville niv. 4" }
    }
  }, resCross);
  assert.equal(resCross.statusCode, 403);
  assert.equal(resCross.body.error, "alliance_scope_mismatch");

  // 6c. R3 member rejected with 403
  const handlerR3 = createAdviceHandler({
    authenticate: async () => ({ user: { id: "u1" } }),
    allianceServices: makeServices("R3")
  });
  const resR3 = mockRes();
  await handlerR3({
    method: "POST",
    body: { scope: "season7_war_plan", locale: "fr", state: st, plan_input: { targets_text: "Ville niv. 4" } }
  }, resR3);
  assert.equal(resR3.statusCode, 403);
  assert.equal(resR3.body.error, "alliance_manager_role_required");

  // 6d. Non-PRO user rejected by authenticate gate
  const handlerNoPro = createAdviceHandler({
    authenticate: async () => { const e = new Error("PRO required"); e.status = 403; e.code = "pro_required"; throw e; },
    allianceServices: makeServices("R5")
  });
  const resNoPro = mockRes();
  await handlerNoPro({
    method: "POST",
    body: { scope: "season7_war_plan", locale: "fr", state: st }
  }, resNoPro);
  assert.equal(resNoPro.statusCode, 403);
  assert.equal(resNoPro.body.error, "pro_required");
}

// 7. All 22 languages coverage (i18n UI keys + plan generation)
{
  const localeCodes = LANGUAGES.map((l) => typeof l === "string" ? l : (l?.code || l?.id || l?.[0])).filter((c) => c && c !== "auto");
  assert.ok(localeCodes.length >= 22, "must cover at least 22 languages");
  const uiKeys = Object.keys(SEASON7_WAR_PLAN_UI_I18N["en-GB"]);
  for (const loc of localeCodes) {
    for (const key of uiKeys) {
      const entry = translationEntry(loc, key);
      assert.notEqual(entry.status, "missing", `Missing i18n key ${key} for ${loc}`);
      assert.ok(entry.text && entry.text.trim().length > 0, `Empty i18n key ${key} for ${loc}`);
    }
    const plan = buildSeason7WarPlan({
      state: syntheticState(),
      planInput: { targets_text: "City 4 | North" },
      canonicalRoleVerified: true,
      locale: loc,
      now: NOW
    });
    assert.equal(plan.ok, true, `Plan failed for locale ${loc}`);
    assert.equal(plan.groups.length, 3);
    assert.ok(plan.alliance_message.includes("[SYN4]"), `Alliance tag missing for ${loc}`);
    assert.ok(plan.plan_b.body.length > 10, `Plan B empty for ${loc}`);
  }
}

// 8. UI wiring checks (index.html & app.js)
{
  const html = fs.readFileSync("index.html", "utf8");
  const app = fs.readFileSync("app.js", "utf8");
  assert.ok(html.includes('id="s7WarPlanEntry" class="hidden"'), "S7 war plan entry hidden by default");
  assert.ok(html.includes('id="s7WarPlanOpenBtn"'), "S7 war plan trigger button present");
  assert.ok(app.includes('scope:"season7_war_plan"'), "app.js calls server-authorized season7_war_plan scope");
  assert.ok(app.includes("Number(model.season_number)===7"), "button gated to S7 only");
  assert.deepEqual(parseSeason7TargetsText("City 4 | North\nTemple"), [
    { order: 1, name: "City 4", location: "North", notes: null },
    { order: 2, name: "Temple", location: null, notes: null }
  ]);
  assert.deepEqual(parseSeason7DiplomacyText("SRV1002 | ally | confirmed"), [
    { label: "SRV1002", status: "ally", confirmed: true }
  ]);
}

console.log("PASS verify-season7-war-plan (all 8 test suites, 22 locales)");
