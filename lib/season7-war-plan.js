// Independent Season 7 R4/R5 War Plan module.
// Completely separate from Desert Storm and Canyon Storm plans; reuses existing
// read-only alliance, availability, S7 guidance, and 8-server grouping helpers
// without modifying them.
import {canonicalLanguage} from "../i18n.js";
import {buildSeason7Guidance} from "./season7-guidance.js";
import {compareServerGroup, buildS7DiplomacyBrief} from "./season7-server-grouping.js";
import {currentActiveRosterMembers, rosterLifecycleKey} from "./alliance-roster-lifecycle.js";
import {summarizeAllianceActivity} from "./alliance-activity.js";
import {normalizeEventAvailabilities} from "./event-availability.js";
import {participationEventRecords} from "./activity-events.js";
import {buildCanonicalSeasonPlan} from "./season-canonical-registry.js";
import {getSeason7WarPlanCopy} from "./season7-war-plan-copy.js";

const FRESH_MS = 14 * 86400000;
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const DIPLOMACY_STATUS_MAP = Object.freeze({
  ally: "ally", alliee: "ally", "alliée": "ally", aliada: "ally", alleata: "ally",
  verbundet: "ally", "verbündet": "ally", bondgenoot: "ally",
  hostile: "hostile", adverse: "hostile", hostil: "hostile", ostile: "hostile",
  feindlich: "hostile", vijandig: "hostile", enemy: "hostile",
  neutral: "neutral", neutre: "neutral", neutrale: "neutral", neutra: "neutral", neutraal: "neutral",
  unconfirmed: "unconfirmed", "non confirmé": "unconfirmed", "non confirme": "unconfirmed",
  "sin confirmar": "unconfirmed", "non confermato": "unconfirmed", "unbestätigt": "unconfirmed"
});

const clean = (v) => String(v ?? "").trim();
const posNum = (v) => {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  const n = Number(String(v).trim().replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const parseTs = (v) => {
  const n = Date.parse(v || "");
  return Number.isFinite(n) ? n : null;
};
const memberKeys = (m) => [
  m?.canonical_member_key,
  m?.lifecycle_key,
  m?.member_key,
  m?.player_id,
  rosterLifecycleKey(m),
  m?.name,
  m?.nickname
].map(clean).filter(Boolean);
const primaryKey = (m, idx) =>
  clean(m?.canonical_member_key || m?.lifecycle_key || m?.member_key || m?.player_id || rosterLifecycleKey(m)) ||
  `member:${idx}`;
const fill = (tpl, vars = {}) =>
  String(tpl || "").replace(/\{([a-z_]+)\}/g, (_, k) => String(vars[k] ?? ""));

export function parseSeason7TargetsText(raw = "") {
  return String(raw || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const parts = line.split("|").map((p) => p.trim());
      return {
        order: idx + 1,
        name: parts[0].slice(0, 80),
        location: (parts[1] || "").slice(0, 80) || null,
        notes: (parts[2] || "").slice(0, 120) || null
      };
    })
    .filter((t) => Boolean(t.name));
}

export function parseSeason7DiplomacyText(raw = "") {
  return String(raw || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      const label = (parts[0] || "").slice(0, 48);
      if (!label) return null;
      const rawStatus = (parts[1] || "unconfirmed").toLowerCase();
      const status = DIPLOMACY_STATUS_MAP[rawStatus] || "unconfirmed";
      const rawConf = (parts[2] || "").toLowerCase();
      const confirmed = ["confirmed", "confirmé", "confirme", "confirmado", "confermato", "bestätigt", "bevestigd", "true", "yes", "oui"].includes(rawConf);
      return { label, status, confirmed };
    })
    .filter(Boolean);
}

function normalizeTargets(input) {
  if (Array.isArray(input?.targets)) {
    return input.targets
      .map((t, idx) => ({
        order: Number.isInteger(Number(t?.order)) && Number(t.order) > 0 ? Number(t.order) : idx + 1,
        name: clean(t?.name).slice(0, 80),
        location: clean(t?.location).slice(0, 80) || null,
        notes: clean(t?.notes).slice(0, 120) || null
      }))
      .filter((t) => Boolean(t.name))
      .sort((a, b) => a.order - b.order);
  }
  if (typeof input?.targets_text === "string") return parseSeason7TargetsText(input.targets_text);
  return [];
}

function normalizeDiplomacyEntries(input) {
  if (Array.isArray(input?.diplomacy_entries)) {
    return input.diplomacy_entries
      .map((d) => {
        const label = clean(d?.label || d?.alliance || d?.server).slice(0, 48);
        if (!label) return null;
        const rawStatus = clean(d?.status || "unconfirmed").toLowerCase();
        return {
          label,
          status: DIPLOMACY_STATUS_MAP[rawStatus] || "unconfirmed",
          confirmed: d?.confirmed === true
        };
      })
      .filter(Boolean);
  }
  if (typeof input?.diplomacy_text === "string") return parseSeason7DiplomacyText(input.diplomacy_text);
  return [];
}

function memberPowerProfile(member, nowMs) {
  const squadPower = posNum(member?.squad_power_m ?? member?.main_squad_power_m);
  const squadTs = parseTs(member?.squad_power_updated_at || member?.squad_profile_updated_at);
  const squadFresh = squadPower !== null && squadTs !== null && squadTs <= nowMs + FUTURE_TOLERANCE_MS && (nowMs - squadTs) <= FRESH_MS;
  const rawType = clean(member?.squad_type).toLowerCase();
  const squadType = squadFresh && ["tank", "aircraft", "missile"].includes(rawType) ? rawType : null;
  if (squadPower !== null) {
    return {
      power_source: squadFresh ? "squad_recent" : "squad_stale",
      power_value: squadPower,
      power_unit: "M",
      power_display: `${Math.round(squadPower * 10) / 10}M`,
      squad_type: squadType,
      stale: !squadFresh,
      tier_rank: squadFresh ? 4 : 3
    };
  }
  const playerPower = posNum(member?.power_m);
  if (playerPower !== null) {
    return {
      power_source: "player_power_fallback",
      power_value: playerPower,
      power_unit: "M",
      power_display: `${Math.round(playerPower * 10) / 10}M`,
      squad_type: null,
      stale: true,
      tier_rank: 2
    };
  }
  const hq = posNum(member?.hq_level);
  if (hq !== null) {
    return {
      power_source: "hq_fallback",
      power_value: hq,
      power_unit: "HQ",
      power_display: `HQ ${Math.round(hq)}`,
      squad_type: null,
      stale: true,
      tier_rank: 1
    };
  }
  return {
    power_source: "unknown",
    power_value: null,
    power_unit: null,
    power_display: "—",
    squad_type: null,
    stale: true,
    tier_rank: 0
  };
}

function memberReliability(member, nowMs) {
  const records = participationEventRecords(member?.activity_events || [], { nowMs, days: 30 })
    .filter((r) => r.event_type === "season" || r.event_type === "season_war");
  const attended = records.filter((r) => r.participation_status === "participated").length;
  const absent = records.filter((r) => r.participation_status === "absent_confirmed").length;
  if (!attended && !absent) return { attended: 0, absent: 0, reliability_pct: null };
  return { attended, absent, reliability_pct: Math.round((attended / (attended + absent)) * 100) };
}

function resolveAvailableMembers(activeMembers, availabilityRows, explicitKeys, nowMs) {
  const normalizedAvail = normalizeEventAvailabilities(availabilityRows || [])
    .filter((r) => r.event_type === "season" && r.source && r.source !== "legacy");
  const manualSet = new Set((Array.isArray(explicitKeys) ? explicitKeys : []).map(clean).filter(Boolean));

  const available = [];
  const unconfirmed = [];
  const seenKeys = new Set();

  for (let i = 0; i < activeMembers.length; i++) {
    const member = activeMembers[i];
    const key = primaryKey(member, i);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const mKeys = new Set(memberKeys(member));
    const matches = normalizedAvail
      .filter((r) => {
        const ts = parseTs(r.updated_at);
        if (ts === null || ts > nowMs + FUTURE_TOLERANCE_MS || (nowMs - ts) > FRESH_MS) return false;
        const cKey = clean(r.canonical_member_key || r.lifecycle_key || r.member_key);
        if (cKey) return mKeys.has(cKey);
        return [r.name, r.member_name].map(clean).filter(Boolean).some((k) => mKeys.has(k));
      })
      .sort((a, b) => (parseTs(b.updated_at) || 0) - (parseTs(a.updated_at) || 0));

    const latest = matches[0] || null;
    const isExplicitManual = [...mKeys].some((k) => manualSet.has(k)) || manualSet.has(key);
    const isExplicitPresent = latest?.status === "present";
    const isExplicitAbsent = latest?.status === "absent" && !isExplicitManual;

    if (isExplicitManual || isExplicitPresent) {
      available.push({
        member,
        member_key: key,
        name: clean(member?.name || member?.nickname) || key,
        availability_source: isExplicitManual ? "r4_r5_selection" : latest.source
      });
    } else if (!isExplicitAbsent) {
      unconfirmed.push(key);
    }
  }
  return { available, unconfirmed_count: unconfirmed.length };
}

function assignBalancedGroups(availableRows, copy, nowMs) {
  const enriched = availableRows.map((row) => {
    const pwr = memberPowerProfile(row.member, nowMs);
    const rel = memberReliability(row.member, nowMs);
    const confidence = pwr.power_source === "squad_recent"
      ? "high"
      : (pwr.power_source === "squad_stale" || pwr.power_source === "player_power_fallback" || pwr.power_source === "hq_fallback")
        ? "medium"
        : "low";
    return {
      member_key: row.member_key,
      name: row.name,
      availability_source: row.availability_source,
      ...pwr,
      ...rel,
      confidence
    };
  });

  enriched.sort((a, b) =>
    b.tier_rank - a.tier_rank ||
    (b.power_value || 0) - (a.power_value || 0) ||
    (b.reliability_pct ?? 50) - (a.reliability_pct ?? 50) ||
    a.name.localeCompare(b.name)
  );

  const groups = { attack: [], defense: [], reinforce_reserve: [] };
  const assigned = new Set();
  const roleOrder = ["attack", "defense", "reinforce_reserve"];

  for (const player of enriched) {
    if (assigned.has(player.member_key)) continue;
    assigned.add(player.member_key);

    // Preferred role by fresh squad type when counts are balanced
    const minLen = Math.min(groups.attack.length, groups.defense.length, groups.reinforce_reserve.length);
    const candidates = roleOrder.filter((r) => groups[r].length <= minLen);
    let chosen = candidates[0];
    if (player.squad_type === "missile" && candidates.includes("attack")) chosen = "attack";
    else if (player.squad_type === "tank" && candidates.includes("defense")) chosen = "defense";
    else if (player.squad_type === "aircraft" && candidates.includes("reinforce_reserve")) chosen = "reinforce_reserve";

    const reasonKey = player.power_source === "squad_recent"
      ? (chosen === "attack" ? "attack_fresh" : chosen === "defense" ? "defense_fresh" : "reserve_fresh")
      : player.power_source === "unknown"
        ? "unknown_power"
        : "fallback_power";

    groups[chosen].push({
      member_key: player.member_key,
      name: player.name,
      role: chosen,
      role_label: copy.roles[chosen],
      power_source: player.power_source,
      power_source_label: copy.powerSources[player.power_source],
      power_display: player.power_display,
      power_unit: player.power_unit,
      squad_type: player.squad_type,
      reliability_pct: player.reliability_pct,
      confidence: player.confidence,
      confidence_label: copy.confidence[player.confidence],
      reason: copy.reasons[reasonKey]
    });
  }

  return [
    { role: "attack", label: copy.roles.attack, members: groups.attack },
    { role: "defense", label: copy.roles.defense, members: groups.defense },
    { role: "reinforce_reserve", label: copy.roles.reinforce_reserve, members: groups.reinforce_reserve }
  ];
}

export function buildSeason7WarPlan({
  state = {},
  planInput = {},
  locale = "fr",
  now = Date.now(),
  canonicalRoleVerified = false,
  allianceScopeId = null
} = {}) {
  const rawCode = canonicalLanguage(locale) || "en-GB";
  const code = rawCode === "en-US" ? "en-GB" : rawCode;
  const copy = getSeason7WarPlanCopy(code);

  // 1. Strict server-verified R4/R5 gate
  if (!canonicalRoleVerified) {
    return {
      ok: false,
      restricted: true,
      error: "alliance_manager_role_required",
      message: copy.ui.s7_war_plan_restricted
    };
  }

  // 2. Strict own-alliance isolation check
  const stateAllianceId = clean(state?.alliance?.id);
  if (allianceScopeId && stateAllianceId && clean(allianceScopeId) !== stateAllianceId) {
    return {
      ok: false,
      restricted: true,
      error: "alliance_scope_mismatch",
      message: copy.ui.s7_war_plan_restricted
    };
  }

  // 3. Strict Season 7 boundary (zero impact on S0-S6 or S8+)
  const seasonNumRaw = state?.season?.number;
  const seasonNum = seasonNumRaw !== null && seasonNumRaw !== undefined && seasonNumRaw !== "" ? Number(seasonNumRaw) : null;
  if (Number.isInteger(seasonNum) && seasonNum !== 7) {
    return {
      ok: false,
      restricted: false,
      error: "season7_only",
      season_number: seasonNum
    };
  }

  const s7Guidance = buildSeason7Guidance(state, code, now, { canonicalRoleVerified: true });
  const canonicalPlan = buildCanonicalSeasonPlan({
    state,
    locale: code,
    now,
    canonicalRoleVerified: true
  });
  const isActiveS7 = s7Guidance.status === "active_confirmed";
  const isPreview = !isActiveS7 && planInput?.preview_mode === true;

  if (!isActiveS7 && !isPreview) {
    return {
      ok: false,
      status: "season7_not_active",
      requires_preview_confirmation: true,
      season_status: s7Guidance.status,
      preview_warning: copy.previewBanner
    };
  }

  // 4. Reuse existing alliance roster, activity, availability, and 8-server grouping
  const activeMembers = currentActiveRosterMembers(
    state?.alliance?.members || [],
    state?.alliance?.roster_review || [],
    state?.alliance?.former_members || [],
    state?.alliance?.removal_tombstones || []
  );
  const activitySummary = summarizeAllianceActivity(activeMembers);
  const { available, unconfirmed_count } = resolveAvailableMembers(
    activeMembers,
    state?.event_availability || [],
    planInput?.available_member_keys,
    now
  );

  const targets = normalizeTargets(planInput);
  const scheduleTime = clean(planInput?.schedule?.time_window ?? planInput?.schedule_time).slice(0, 64) || null;
  const scheduleTz = clean(planInput?.schedule?.timezone ?? planInput?.schedule_tz).slice(0, 48) || null;
  const scheduleDisplay = scheduleTime ? (scheduleTz ? `${scheduleTime} (${scheduleTz})` : scheduleTime) : null;
  const optionalNotes = clean(planInput?.optional_notes).slice(0, 240) || null;

  const allianceTag = clean(state?.alliance?.tag || state?.player?.alliance || "ALLIANCE").slice(0, 16);
  const ownServer = clean(state?.alliance?.server_id || state?.player?.server_id || state?.player?.server) || null;

  // 5. 8-server grouping comparison (strict metric homogeneity & freshness)
  const hasGrouping = Boolean(state?.season_grouping && Array.isArray(state.season_grouping.servers) && state.season_grouping.servers.length > 0);
  const groupingComparison = hasGrouping
    ? compareServerGroup(state.season_grouping, { own_server: ownServer, own_alliance: allianceTag, now })
    : null;
  const diplomacyBrief = hasGrouping
    ? buildS7DiplomacyBrief(state.season_grouping, { own_server: ownServer, own_alliance: allianceTag, locale: code, canonicalRoleVerified: true, now })
    : null;

  const manualDiplomacy = normalizeDiplomacyEntries(planInput);
  const confirmedAgreements = manualDiplomacy.filter((d) => d.confirmed).map((d) => ({
    ...d,
    status_label: copy.diplomacyStatus[d.status]
  }));
  const unconfirmedSuggestions = [
    ...manualDiplomacy.filter((d) => !d.confirmed).map((d) => ({
      ...d,
      source: "r4_r5_unconfirmed",
      status_label: copy.diplomacyStatus[d.status]
    })),
    ...(diplomacyBrief?.diplomacy_options || []).map((text) => ({
      label: text,
      status: "unconfirmed",
      status_label: copy.diplomacyStatus.unconfirmed,
      confirmed: false,
      source: "grouping_suggestion"
    }))
  ];

  // 6. Freshness & uncertainty warnings (never mix metrics or units)
  const warnings = [];
  if (groupingComparison && !groupingComparison.homogeneous_metrics && groupingComparison.warnings.includes("heterogeneous_or_unknown_power_metrics")) {
    warnings.push({ code: "heterogeneous_grouping_metrics", text: copy.warningMixedMetrics });
  }
  if (groupingComparison && groupingComparison.warnings.some((w) => w.startsWith("stale_data_server_"))) {
    warnings.push({ code: "stale_grouping_data", text: copy.warningStaleGrouping });
  }
  if (unconfirmed_count > 0) {
    warnings.push({ code: "unconfirmed_availability_excluded", text: copy.warningUnconfirmedAvail });
  }

  // 7. Insufficient data -> conditional preparation only (no invented targets or fake operational plan)
  const missingRequired = [];
  if (targets.length === 0) missingRequired.push({ field: "targets", text: copy.missingTargets });
  if (available.length === 0) missingRequired.push({ field: "available_players", text: copy.missingPlayers });

  if (missingRequired.length > 0) {
    return {
      ok: true,
      module: "season7_war_plan",
      mode: isPreview ? "preview_only" : "active_s7",
      preview_only: isPreview,
      preview_warning: isPreview ? copy.previewBanner : null,
      plan_status: "conditional_preparation",
      conditional_banner: copy.conditionalBanner,
      missing_heading: copy.missingHeading,
      missing_required: missingRequired,
      alliance: { id: stateAllianceId || null, tag: allianceTag, server_id: ownServer },
      season_reference: {
        season_code: "S7",
        status: s7Guidance.status,
        reviewed_on: s7Guidance.reviewed_on,
        relative_day: s7Guidance.relative_schedule?.relative_day || canonicalPlan?.relative_schedule?.relative_day || null
      },
      reused_summary: {
        active_roster_count: activeMembers.length,
        activity_counts: activitySummary.counts,
        explicit_available_count: available.length,
        unconfirmed_availability_count: unconfirmed_count,
        grouping_server_count: groupingComparison?.ranked?.length || 0,
        grouping_metric_kind: groupingComparison?.metric_kind || null,
        grouping_homogeneous: Boolean(groupingComparison?.homogeneous_metrics)
      },
      priority_objective: null,
      ordered_steps: [],
      schedule: scheduleDisplay ? { display: scheduleDisplay, time_window: scheduleTime, timezone: scheduleTz } : null,
      groups: [],
      diplomacy: {
        heading: copy.diplomacyHeading,
        presumes_agreements: false,
        confirmed_agreements: confirmedAgreements,
        unconfirmed_suggestions: unconfirmedSuggestions,
        grouping_overview: diplomacyBrief?.overview || null,
        grouping_tiers: diplomacyBrief?.tiers || null,
        metric_kind: groupingComparison?.metric_kind || null,
        homogeneous_metrics: Boolean(groupingComparison?.homogeneous_metrics)
      },
      plan_b: { heading: copy.planBHeading, body: copy.planBBody },
      warnings,
      alliance_message: `${fill(copy.msgConditional, { tag: allianceTag })}${isPreview ? copy.msgPreviewTag : ""} ${copy.msgVerify}`,
      invented_facts: false
    };
  }

  // 8. Operational (or preview_operational) plan
  const groups = assignBalancedGroups(available, copy, now);
  const allAssigned = groups.flatMap((g) => g.members);
  if (allAssigned.some((m) => m.power_source !== "squad_recent")) {
    warnings.push({ code: "fallback_or_stale_power_used", text: copy.warningFallbackPower });
  }

  const priorityObjective = targets[0];
  const orderedSteps = targets.map((t, idx) => ({
    step: idx + 1,
    name: t.name,
    location: t.location,
    notes: t.notes
  }));

  const targetLabel = priorityObjective.location
    ? `${priorityObjective.name} (${priorityObjective.location})`
    : priorityObjective.name;
  const msgParts = [
    `${fill(copy.msgPrefix, { tag: allianceTag })}${isPreview ? copy.msgPreviewTag : ""}`,
    fill(copy.msgPriority, { target: targetLabel }),
    scheduleDisplay ? fill(copy.msgSchedule, { schedule: scheduleDisplay }) : null,
    fill(copy.msgGroups, {
      a: groups[0].members.length,
      d: groups[1].members.length,
      r: groups[2].members.length
    }),
    copy.msgPlanB,
    copy.msgVerify
  ].filter(Boolean);

  const highCount = allAssigned.filter((m) => m.confidence === "high").length;
  const planConfidence = highCount === allAssigned.length
    ? "high"
    : highCount > 0 ? "medium" : "low";

  return {
    ok: true,
    module: "season7_war_plan",
    mode: isPreview ? "preview_only" : "active_s7",
    preview_only: isPreview,
    preview_warning: isPreview ? copy.previewBanner : null,
    plan_status: isPreview ? "preview_operational" : "operational",
    plan_confidence: planConfidence,
    plan_confidence_label: copy.confidence[planConfidence],
    alliance: { id: stateAllianceId || null, tag: allianceTag, server_id: ownServer },
    season_reference: {
      season_code: "S7",
      status: s7Guidance.status,
      reviewed_on: s7Guidance.reviewed_on,
      relative_day: s7Guidance.relative_schedule?.relative_day || canonicalPlan?.relative_schedule?.relative_day || null
    },
    reused_summary: {
      active_roster_count: activeMembers.length,
      activity_counts: activitySummary.counts,
      explicit_available_count: available.length,
      unconfirmed_availability_count: unconfirmed_count,
      grouping_server_count: groupingComparison?.ranked?.length || 0,
      grouping_metric_kind: groupingComparison?.metric_kind || null,
      grouping_homogeneous: Boolean(groupingComparison?.homogeneous_metrics)
    },
    priority_objective: priorityObjective,
    ordered_steps: orderedSteps,
    schedule: scheduleDisplay ? { display: scheduleDisplay, time_window: scheduleTime, timezone: scheduleTz } : null,
    optional_notes: optionalNotes,
    groups,
    assigned_count: allAssigned.length,
    diplomacy: {
      heading: copy.diplomacyHeading,
      presumes_agreements: false,
      confirmed_agreements: confirmedAgreements,
      unconfirmed_suggestions: unconfirmedSuggestions,
      grouping_overview: diplomacyBrief?.overview || null,
      grouping_tiers: diplomacyBrief?.tiers || null,
      metric_kind: groupingComparison?.metric_kind || null,
      homogeneous_metrics: Boolean(groupingComparison?.homogeneous_metrics)
    },
    plan_b: {
      heading: copy.planBHeading,
      body: copy.planBBody,
      stronger_servers_detected: Boolean(diplomacyBrief?.tiers?.stronger?.length)
    },
    warnings,
    alliance_message: msgParts.join(" | "),
    invented_facts: false
  };
}
