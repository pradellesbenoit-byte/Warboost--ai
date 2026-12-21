import {
  analyzeS7AllianceRankingSnapshot,
  calculateS7AllianceGrouping,
  compareS7AllianceRankingSnapshots
} from "./season7-alliance-ranking.js";
import {seasonAllianceCoachText} from "./season7-alliance-coach-i18n.js";

const REQUIRED_SERVERS = 8;
const text = (locale, key) => seasonAllianceCoachText(locale, key);
const finiteDate = value => {
  const time = Date.parse(value || "");
  return Number.isFinite(time) ? time : null;
};

function snapshotRows(snapshot) {
  return (Array.isArray(snapshot?.servers) ? snapshot.servers : [])
    .flatMap(server => (Array.isArray(server?.rows) ? server.rows : []));
}

function confirmedCounts(analysis) {
  const servers = Array.isArray(analysis?.servers) ? analysis.servers : [];
  const confirmed = servers.reduce((sum, server) => sum + server.confirmed_count, 0);
  const expected = servers.length === REQUIRED_SERVERS &&
    new Set(servers.map(server => server.server)).size === REQUIRED_SERVERS
    ? servers.reduce((sum, server) => sum + server.expected_rows, 0)
    : null;
  return {confirmed, expected, servers: servers.length, expectedServers: REQUIRED_SERVERS};
}

function scoreConfidence({coverage, conflictCount}) {
  if (coverage.expected === null || conflictCount > 0) return "confidenceLow";
  if (coverage.confirmed === coverage.expected) return "confidenceHigh";
  if (coverage.confirmed / coverage.expected >= 0.8) return "confidenceMedium";
  return "confidenceLow";
}

function missingRanks(analysis) {
  return (analysis?.servers || []).flatMap(server =>
    server.missing_ranks.map(rank => ({server: server.server, rank}))
  );
}

function rangeForGroup(serverIds, analysis) {
  const servers = new Map((analysis?.servers || []).map(server => [server.server, server]));
  let low = 0, high = 0, upperUnbounded = false;
  for (const id of serverIds || []) {
    const server = servers.get(String(id));
    if (!server) return {low: null, high: null, complete: false};
    low += server.known_sum;
    if (!upperUnbounded) high += server.known_sum;
    for (const bound of server.sensitivity_bounds) {
      low += Number(bound.min || 0);
      if (bound.max === null || !Number.isSafeInteger(Number(bound.max))) upperUnbounded = true;
      else if (!upperUnbounded) high += Number(bound.max);
    }
  }
  return {low, high: upperUnbounded ? null : high, complete: !upperUnbounded && Number.isSafeInteger(high) && low === high};
}

function groupingUncertainty(grouping, analysis) {
  if (!grouping?.available) return null;
  const a = rangeForGroup(grouping.group_a, analysis);
  const b = rangeForGroup(grouping.group_b, analysis);
  if (a.high === null || b.high === null) {
    return {unbounded: true, exceedsGap: true, lower_a: a.low, upper_a: null, lower_b: b.low, upper_b: null};
  }
  const width = Math.max(0, a.high - a.low) + Math.max(0, b.high - b.low);
  return {
    unbounded: false,
    width,
    exceedsGap: width > grouping.difference,
    lower_a: a.low, upper_a: a.high, lower_b: b.low, upper_b: b.high
  };
}

function emptyPriorities(locale, seasonGuidance, status) {
  const seasonalAction = seasonGuidance?.mobile_brief?.today_actions?.[0] ||
    seasonGuidance?.topics?.resources || seasonGuidance?.advice || "";
  return [
    {
      id: "data",
      title: text(locale, "priorityData"),
      why: text(locale, status === "season_unconfirmed" ? "seasonUnconfirmed" : "actionData"),
      action: text(locale, status === "season_unconfirmed" ? "seasonUnconfirmed" : "actionData"),
      confidence: "confidenceLow"
    },
    {
      id: "alliance",
      title: text(locale, "priorityAlliance"),
      why: text(locale, "noAlliance"),
      action: text(locale, "actionAlliance"),
      confidence: "confidenceLow"
    },
    {
      id: "season",
      title: seasonGuidance?.priorities?.[0] || text(locale, "priorityTrack"),
      why: seasonalAction || text(locale, "whyTrack"),
      action: seasonalAction || text(locale, "actionTrack"),
      confidence: "confidenceMedium"
    }
  ];
}

/**
 * Deterministic, local-only alliance coaching for a verified manager's active S7.
 * Other seasons and non-manager views keep the existing season coach unchanged.
 */
export function buildSeasonAllianceCoach({
  season = {},
  state = {},
  locale = "en-GB",
  canonicalRoleVerified = false,
  verifiedRole = "",
  seasonConfirmed = false,
  rulesConfirmed = false,
  seasonGuidance = null,
  now = Date.now()
} = {}) {
  if (Number(season?.number) !== 7) return {visible: false, reason: "not_s7"};
  const role = canonicalRoleVerified ? String(verifiedRole || "").toUpperCase() : "";
  if (!["R4", "R5"].includes(role)) return {visible: false, reason: "verified_r4_r5_required"};

  if (seasonConfirmed !== true) {
    return {
      visible: true, status: "season_unconfirmed", confidence: "confidenceLow",
      priorities: emptyPriorities(locale, seasonGuidance, "season_unconfirmed"),
      snapshot: null, analysis: null, coverage: {confirmed: 0, expected: null, servers: 0, expectedServers: REQUIRED_SERVERS},
      missing_ranks: [], partners: [], competitors: [], history: [], grouping: null,
      grouping_uncertainty: null, rules_confirmed: false, own_alliance: null
    };
  }

  const rankingState = state?.season_grouping?.alliance_rankings || {};
  const snapshots = Array.isArray(rankingState.snapshots) ? rankingState.snapshots.slice() : [];
  snapshots.sort((a, b) => (finiteDate(a?.captured_at) || 0) - (finiteDate(b?.captured_at) || 0));
  const snapshot = snapshots.at(-1) || null;
  if (!snapshot) {
    return {
      visible: true, status: "no_snapshot", confidence: "confidenceLow",
      priorities: emptyPriorities(locale, seasonGuidance, "no_snapshot"),
      snapshot: null, analysis: null,
      coverage: {confirmed: 0, expected: null, servers: 0, expectedServers: REQUIRED_SERVERS},
      missing_ranks: [], partners: [], competitors: [], history: [], grouping: null,
      grouping_uncertainty: null, rules_confirmed: false, own_alliance: null
    };
  }

  const ownServer = state?.alliance?.server_id || state?.player?.server_id || null;
  const ownAllianceTag = String(state?.alliance?.tag || state?.player?.alliance_tag || "").trim() || null;
  const analysis = analyzeS7AllianceRankingSnapshot(snapshot, {ownServer, ownAllianceTag});
  const coverage = confirmedCounts(analysis);
  const missing = missingRanks(analysis);
  const sourceRows = snapshotRows(snapshot);
  const conflictCount = sourceRows.filter(row => row?.has_conflict && !row?.conflict_resolved).length;
  const capturedAt = finiteDate(snapshot.captured_at);
  const ageDays = capturedAt === null ? null : Math.max(0, (now - capturedAt) / 86400000);
  const confidence = scoreConfidence({coverage, conflictCount});
  const grouping = calculateS7AllianceGrouping(analysis.servers, {
    rulesConfirmed: rulesConfirmed === true
  });
  const uncertainty = groupingUncertainty(grouping, analysis);
  const ownServerKey = ownServer ? String(ownServer).replace(/[^\d]/g, "") : null;
  const ownServerRow = analysis.servers.find(server => server.server === ownServerKey);
  const normalizedOwnTag = ownAllianceTag?.normalize("NFKC").toLocaleLowerCase() || "";
  const verifiedOwnRow = ownServerRow?.rows.find(row =>
    row.confirmed && row.identity_confirmed &&
    String(row.alliance_tag || "").trim().normalize("NFKC").toLocaleLowerCase() === normalizedOwnTag
  );
  const ownAlliance = verifiedOwnRow
    ? {server: ownServerRow.server, rank: verifiedOwnRow.rank, power: verifiedOwnRow.power, tag: ownAllianceTag}
    : null;
  const identifiedComparable = ownAlliance
    ? analysis.comparable_alliances.filter(row => {
        const source = analysis.servers.find(server => server.server === row.server)?.rows
          .find(candidate => candidate.rank === row.rank && candidate.confirmed);
        return source?.identity_confirmed === true;
      })
    : [];
  const partners = identifiedComparable
    .filter(row => row.delta_ratio <= 0)
    .slice(0, 4);
  const competitors = identifiedComparable
    .filter(row => row.delta_ratio > 0)
    .slice(0, 4);
  const previous = snapshots.length > 1 ? snapshots.at(-2) : null;
  const comparison = previous
    ? compareS7AllianceRankingSnapshots(snapshot, previous)
    : null;
  const history = comparison
    ? comparison.changes
        .filter(change => change.same_alliance).slice(0, 5)
    : [];
  const incomplete = coverage.expected === null || coverage.confirmed !== coverage.expected || missing.length > 0;
  const seasonPriority = seasonGuidance?.priorities?.[0] || text(locale, "priorityTrack");
  const seasonAction = seasonGuidance?.mobile_brief?.today_actions?.[0] ||
    seasonGuidance?.topics?.resources || seasonGuidance?.advice || text(locale, "actionTrack");
  const priorities = [
    {
      id: "data",
      title: incomplete ? text(locale, "priorityData") : text(locale, "priorityTrack"),
      why: incomplete ? text(locale, "whyData") : text(locale, "whyTrack"),
      action: incomplete ? text(locale, "actionData") : text(locale, "actionTrack"),
      confidence: incomplete ? (confidence === "confidenceLow" ? "confidenceLow" : "confidenceMedium") : confidence
    },
    {
      id: "alliance",
      title: text(locale, "priorityAlliance"),
      why: ownAlliance ? text(locale, "whyAlliance") : text(locale, "noAlliance"),
      action: ownAlliance ? text(locale, "actionAlliance") : text(locale, "noAlliance"),
      confidence: ownAlliance ? "confidenceMedium" : "confidenceLow"
    },
    {
      id: "season",
      title: seasonPriority,
      why: seasonGuidance?.topics?.resources || text(locale, "whyTrack"),
      action: seasonAction,
      confidence: "confidenceMedium"
    }
  ];
  return {
    visible: true,
    status: "active",
    confidence,
    priorities,
    snapshot,
    analysis,
    coverage,
    missing_ranks: missing.slice(0, 32),
    omitted_missing_ranks: Math.max(0, missing.length - 32),
    conflict_count: conflictCount,
    age_days: ageDays,
    own_alliance: ownAlliance,
    partners,
    competitors,
    history,
    history_previous_captured_at: comparison?.previous_captured_at || null,
    grouping,
    grouping_uncertainty: uncertainty,
    rules_confirmed: rulesConfirmed === true
  };
}

export function assessS7FactionSummary({
  expectedRows = 0,
  confirmedRows = 0,
  factionA = 0,
  factionB = 0,
  rulesConfirmed = false,
  uncertaintyExceedsGap = false
} = {}) {
  const expected = Number(expectedRows), confirmed = Number(confirmedRows);
  const a = Number(factionA), b = Number(factionB);
  if (![expected, confirmed, a, b].every(Number.isSafeInteger) ||
      expected < 0 || confirmed < 0 || confirmed > expected || a < 0 || b < 0) {
    return {ok: false, error: "invalid_faction_summary"};
  }
  const difference = Math.abs(a - b);
  const complete = confirmed === expected;
  return {
    ok: true, confirmed_rows: confirmed, expected_rows: expected, complete,
    faction_a_partial_sum: a, faction_b_partial_sum: b,
    apparent_difference: difference, apparent_difference_billions: difference / 1e9,
    scenario_only: !complete,
    may_recommend_split: complete && rulesConfirmed === true && !uncertaintyExceedsGap,
    uncertainty_exceeds_apparent_gap: !complete && uncertaintyExceedsGap,
    conclusion: complete && rulesConfirmed === true && !uncertaintyExceedsGap
      ? "candidate_requires_faction_review" : "no_balance_claim"
  };
}
