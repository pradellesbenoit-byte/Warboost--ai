const MAX_SERVER = 99999;
export const MAX_S7_ALLIANCE_RANKS = 10;
export const MAX_S7_ALLIANCE_SNAPSHOTS = 40;
let snapshotSequence = 0;

function cleanServer(value) {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  const n = Number(digits);
  return Number.isSafeInteger(n) && n > 0 && n <= MAX_SERVER ? String(n) : null;
}

function cleanRank(value) {
  const n = Number(String(value ?? "").trim());
  return Number.isSafeInteger(n) && n >= 1 && n <= MAX_S7_ALLIANCE_RANKS ? n : null;
}

function cleanDisplay(value, maxLength) {
  const text = String(value ?? "").trim();
  return text ? text.slice(0, maxLength) : null;
}

function normalizeStoredRow(raw = {}) {
  const row = normalizeRow(raw);
  if (!row.server && !row.rank && !row.alliance_tag && !row.alliance_name && !row.power) return null;
  return row;
}

function normalizeStoredSnapshot(raw = {}) {
  const servers = (Array.isArray(raw.servers) ? raw.servers : []).slice(0, 32).map((entry) => {
    const server = cleanServer(entry?.server);
    if (!server) return null;
    const rows = (Array.isArray(entry.rows) ? entry.rows : []).slice(0, 200)
      .map(normalizeStoredRow).filter(Boolean);
    const expected = Number(entry.expected_rows);
    return { server, expected_rows: Number.isInteger(expected) && expected >= 1 && expected <= 10 ? expected : 10, rows };
  }).filter(Boolean);
  const unassigned = (Array.isArray(raw.unassigned_rows) ? raw.unassigned_rows : []).slice(0, 80)
    .map(normalizeStoredRow).filter(Boolean);
  return {
    id: cleanDisplay(raw.id, 100) || `s7-alliance-${Date.parse(raw.captured_at || "") || 0}`,
    captured_at: String(raw.captured_at || ""),
    source: "player_capture",
    expected_server_count: Number.isInteger(Number(raw.expected_server_count)) ? Number(raw.expected_server_count) : 8,
    servers,
    unassigned_rows: unassigned,
    warnings: (Array.isArray(raw.warnings) ? raw.warnings : []).slice(0, 120).map(x => String(x).slice(0, 120)),
    needs_review: Boolean(raw.needs_review) || unassigned.length > 0 || servers.some(s => s.rows.some(r => !r.confirmed))
  };
}

export function normalizeS7AllianceRankingState(raw = {}) {
  const snapshots = (Array.isArray(raw.snapshots) ? raw.snapshots : []).slice(-MAX_S7_ALLIANCE_SNAPSHOTS)
    .map(normalizeStoredSnapshot);
  return { snapshots, rules_confirmed: raw.rules_confirmed === true };
}

function normalizeLegacyGroupingRows(rows = []) {
  return (Array.isArray(rows) ? rows : []).slice(0, 120).map((row) => {
    const server = cleanServer(row?.server);
    if (!server) return null;
    const power = row.power === null || row.power === undefined || row.power === ""
      ? null : Number(row.power);
    const rank = row.rank === null || row.rank === undefined || row.rank === ""
      ? null : Number(row.rank);
    return {
      ...row,
      server,
      alliance_tag: cleanDisplay(row.alliance_tag, 32),
      power: Number.isFinite(power) && power > 0 ? power : null,
      rank: Number.isInteger(rank) && rank > 0 && rank <= 10000 ? rank : null,
      observed_at: String(row.observed_at || ""),
      source: row.source === "manual_entry" ? "manual_entry" : "player_capture"
    };
  }).filter(Boolean);
}

function mergeLegacyGroupingRows(previousRows = [], incomingRows = []) {
  const rows = new Map();
  const keyOf = (row) => [row.server, row.metric_kind || "", row.rank ?? "", row.alliance_tag || ""].join("|");
  for (const row of previousRows) rows.set(keyOf(row), row);
  for (const row of incomingRows) {
    const key = keyOf(row);
    const previous = rows.get(key);
    if (!previous) { rows.set(key, row); continue; }
    rows.set(key, {
      ...previous,
      ...row,
      power: row.power === null ? previous.power : row.power,
      alliance_tag: row.alliance_tag || previous.alliance_tag,
      observed_at: row.observed_at || previous.observed_at
    });
  }
  return [...rows.values()].sort((a,b)=>Number(a.server)-Number(b.server)||
    String(a.metric_kind||"").localeCompare(String(b.metric_kind||""))||
    Number(a.rank||9999)-Number(b.rank||9999));
}

export function normalizeS7GroupingState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const normalized = {
    ok: raw.ok !== false,
    observed_at: String(raw.observed_at || ""),
    source: raw.source === "manual_entry" ? "manual_entry" : "player_capture",
    servers: normalizeLegacyGroupingRows(raw.servers),
    ocr_warnings: (Array.isArray(raw.ocr_warnings) ? raw.ocr_warnings : []).slice(0, 120).map(x => String(x).slice(0, 120)),
    needs_manual_review: Boolean(raw.needs_manual_review)
  };
  if (raw.alliance_rankings && typeof raw.alliance_rankings === "object") {
    normalized.alliance_rankings = normalizeS7AllianceRankingState(raw.alliance_rankings);
  }
  return normalized;
}

export function mergeS7GroupingPrivateState(base, incoming) {
  const previous = normalizeS7GroupingState(base);
  const next = normalizeS7GroupingState(incoming);
  if (!previous) return next;
  if (!next) return previous;
  const snapshots = new Map();
  for (const snapshot of previous.alliance_rankings?.snapshots || []) snapshots.set(snapshot.id, snapshot);
  for (const snapshot of next.alliance_rankings?.snapshots || []) {
    if (!snapshots.has(snapshot.id)) snapshots.set(snapshot.id, snapshot);
  }
  const mergedSnapshots = [...snapshots.values()].sort((a,b)=>String(a.captured_at).localeCompare(String(b.captured_at))).slice(-MAX_S7_ALLIANCE_SNAPSHOTS);
  return {
    ...previous,
    ...next,
    servers: mergeLegacyGroupingRows(previous.servers, next.servers),
    ocr_warnings: [...new Set([...(previous.ocr_warnings||[]),...(next.ocr_warnings||[])])].slice(-120),
    needs_manual_review: next.needs_manual_review || previous.needs_manual_review,
    ...(previous.alliance_rankings || next.alliance_rankings ? {
      alliance_rankings: {
        snapshots: mergedSnapshots,
        rules_confirmed: next.alliance_rankings?.rules_confirmed ?? previous.alliance_rankings?.rules_confirmed ?? false
      }
    } : {})
  };
}

function identityKey(row) {
  const tag = cleanDisplay(row?.alliance_tag, 32);
  if (tag) return `tag:${tag.normalize("NFKC").toLocaleLowerCase()}`;
  const name = cleanDisplay(row?.alliance_name, 96);
  if (name) return `name:${name.normalize("NFKC").toLocaleLowerCase()}`;
  return null;
}

function toExactInteger(raw) {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const compact = text.replace(/[\s\u00a0\u202f']/g, "");
  if (/^\d+$/.test(compact)) {
    const n = Number(compact);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  const match = compact.match(/^(\d[\d.,]*)([a-zA-Z]*)$/);
  if (!match) return null;
  const numeric = match[1];
  const unit = match[2].toLowerCase();
  const separators = numeric.match(/[.,]/g) || [];
  const groups = numeric.split(/[.,]/);
  const grouped = separators.length > 0 && groups.length > 1 &&
    groups.slice(1).every((part) => part.length === 3);
  if (grouped && !unit) {
    const n = Number(groups.join(""));
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  const normalized = numeric.includes(",") && numeric.includes(".")
    ? (numeric.lastIndexOf(",") > numeric.lastIndexOf(".")
      ? numeric.replace(/\./g, "").replace(",", ".")
      : numeric.replace(/,/g, ""))
    : numeric.replace(",", ".");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const multiplier = /^(b|bn|g|gb|mrd)$/i.test(unit) ? 1e9
    : /^(m|mil|mio)$/i.test(unit) ? 1e6
      : unit ? 0 : 1;
  if (!multiplier) return null;
  const result = Math.round(amount * multiplier);
  return Number.isSafeInteger(result) && result > 0 ? result : null;
}

export function parseS7AlliancePower(raw, unit = "") {
  if (unit) return toExactInteger(`${String(raw ?? "").trim()}${String(unit).trim()}`);
  return toExactInteger(raw);
}

function normalizeRow(raw = {}, { defaultServer = null, observedAt = null, source = "manual_entry" } = {}) {
  const server = cleanServer(raw.server ?? raw.server_id ?? defaultServer);
  const rank = cleanRank(raw.rank);
  const tag = cleanDisplay(raw.alliance_tag ?? raw.tag, 32);
  const name = cleanDisplay(raw.alliance_name ?? raw.name, 96);
  const power = parseS7AlliancePower(raw.power_integer ?? raw.power ?? raw.power_raw, raw.power_unit ?? raw.power_unit_raw ?? "");
  const serverConfirmed = raw.server_confirmed === true || raw.server_confirmation === "manual" || raw.server_confirmation === "ocr";
  const powerConfirmed = raw.power_confirmed === true || (raw.confirmed === true && power !== null);
  const rankConfirmed = raw.rank_confirmed === true || (raw.confirmed === true && rank !== null);
  const identityConfirmed = raw.identity_confirmed === true || (raw.confirmed === true && Boolean(tag || name));
  const confirmed = Boolean(server && serverConfirmed && rank && rankConfirmed && power && powerConfirmed && !raw.uncertain && !raw.has_conflict);
  return {
    server,
    rank,
    alliance_tag: tag,
    alliance_name: name,
    power,
    server_confirmed: serverConfirmed,
    server_confirmation: raw.server_confirmation === "manual" || raw.server_confirmation === "ocr" ? raw.server_confirmation : null,
    rank_confirmed: rankConfirmed,
    power_confirmed: powerConfirmed,
    identity_confirmed: identityConfirmed,
    confirmed,
    needs_review: !confirmed || Boolean(raw.needs_review || raw.uncertain || raw.has_conflict),
    has_conflict: Boolean(raw.has_conflict),
    conflict_resolved: raw.conflict_resolved === true,
    conflicts: Array.isArray(raw.conflicts) ? raw.conflicts.slice(-5) : [],
    uncertain: Boolean(raw.uncertain),
    original_reading: raw.original_reading && typeof raw.original_reading === "object" ? {...raw.original_reading} : null,
    captured_at: String(raw.captured_at || raw.observed_at || observedAt || new Date().toISOString()),
    source: source === "player_capture" ? "player_capture" : "manual_entry",
    capture_index: Number.isSafeInteger(Number(raw.capture_index)) ? Number(raw.capture_index) : null,
    row_index: Number.isSafeInteger(Number(raw.row_index)) ? Number(raw.row_index) : null
  };
}

export function confirmS7AllianceRankingRow(raw, {resolveConflict = false} = {}) {
  const existing = normalizeRow(raw);
  if (!existing.server || !existing.server_confirmed || !existing.rank || !existing.power) {
    return {ok: false, error: "alliance_row_confirmation_fields_missing", row: existing};
  }
  if (existing.has_conflict && !resolveConflict) {
    return {ok: false, error: "alliance_row_conflict_unresolved", row: existing};
  }
  const row = normalizeRow({
    ...existing,
    has_conflict: false,
    conflict_resolved: existing.has_conflict ? true : existing.conflict_resolved,
    confirmed: true,
    rank_confirmed: true,
    power_confirmed: true,
    needs_review: false
  });
  if (!row.confirmed) return {ok: false, error: "alliance_row_confirmation_fields_missing", row};
  return {ok: true, row};
}

export function s7AllianceRankingRowKey(raw) {
  const row = raw?.server !== undefined && Object.hasOwn(raw, "power") ? raw : normalizeRow(raw);
  if (!row.server) return null;
  const identity = identityKey(row);
  if (identity && row.rank) return `${row.server}|${identity}|rank:${row.rank}`;
  if (identity && row.power) return `${row.server}|${identity}|power:${row.power}`;
  return null;
}

function isExactDuplicate(a, b) {
  const aIdentity = identityKey(a);
  const bIdentity = identityKey(b);
  return Boolean(a.server === b.server && aIdentity && aIdentity === bIdentity &&
    a.power && b.power && a.power === b.power &&
    (!a.rank || !b.rank || a.rank === b.rank));
}

export function mergeS7AllianceRankingRows(existingRows = [], incomingRows = [], { now = Date.now() } = {}) {
  const rows = [];
  const byKey = new Map();
  const warnings = [];
  const add = (candidate, incoming) => {
    const row = normalizeRow(candidate, {
      observedAt: new Date(now).toISOString(),
      source: candidate?.source || (incoming ? "player_capture" : "manual_entry")
    });
    if (!row.server) {
      warnings.push("alliance_row_server_unconfirmed");
      rows.push(row);
      return;
    }
    if (rows.some((prev) => isExactDuplicate(prev, row))) {
      warnings.push(`alliance_duplicate_${row.server}`);
      return;
    }
    const key = s7AllianceRankingRowKey(row);
    const previous = key ? byKey.get(key) : null;
    if (!previous) {
      rows.push(row);
      if (key) byKey.set(key, row);
      return;
    }
    warnings.push(`alliance_duplicate_${row.server}`);
    const differs = previous.power !== null && row.power !== null && previous.power !== row.power ||
      previous.alliance_name && row.alliance_name && previous.alliance_name !== row.alliance_name ||
      previous.alliance_tag && row.alliance_tag && previous.alliance_tag !== row.alliance_tag;
    if (differs) {
      previous.has_conflict = true;
      previous.needs_review = true;
      previous.confirmed = false;
      previous.conflicts = [...previous.conflicts, {
        power: row.power, alliance_tag: row.alliance_tag, alliance_name: row.alliance_name,
        source: row.source, captured_at: row.captured_at
      }].slice(-5);
      warnings.push(`alliance_conflict_${row.server}`);
      return;
    }
    // Fill unknown values only; confirmed earlier evidence is never overwritten.
    previous.alliance_tag ||= row.alliance_tag;
    previous.alliance_name ||= row.alliance_name;
    previous.power ??= row.power;
    previous.rank ??= row.rank;
    previous.server_confirmed ||= row.server_confirmed;
    previous.power_confirmed ||= row.power_confirmed;
    previous.rank_confirmed ||= row.rank_confirmed;
    previous.identity_confirmed ||= row.identity_confirmed;
    previous.confirmed = previous.confirmed || row.confirmed;
    previous.needs_review = !previous.confirmed || previous.has_conflict;
  };
  for (const row of Array.isArray(existingRows) ? existingRows : []) add(row, false);
  for (const row of Array.isArray(incomingRows) ? incomingRows : []) add(row, true);
  rows.sort((a, b) => Number(a.server || 0) - Number(b.server || 0) ||
    Number(a.rank || 999) - Number(b.rank || 999) ||
    String(a.alliance_tag || a.alliance_name || "").localeCompare(String(b.alliance_tag || b.alliance_name || "")));
  return { rows, count: rows.length, duplicate_count: warnings.filter((w) => w.startsWith("alliance_duplicate_")).length,
    warnings: [...new Set(warnings)], needs_review: rows.some((r) => r.needs_review || r.has_conflict) };
}

function expectedForServer(server, specs) {
  const found = (Array.isArray(specs) ? specs : []).find((s) => cleanServer(s?.server) === server);
  const n = Number(found?.expected_rows);
  return Number.isSafeInteger(n) && n >= 1 && n <= MAX_S7_ALLIANCE_RANKS ? n : MAX_S7_ALLIANCE_RANKS;
}

export function createS7AllianceRankingSnapshot({ rows = [], serverSpecs = [], capturedAt = new Date().toISOString(), id = null, warnings = [] } = {}) {
  const merged = mergeS7AllianceRankingRows([], rows, { now: Date.parse(capturedAt) || Date.now() });
  const serverIds = new Set([
    ...(Array.isArray(serverSpecs) ? serverSpecs.map((s) => cleanServer(s?.server)).filter(Boolean) : []),
    ...merged.rows.map((r) => r.server).filter(Boolean)
  ]);
  const servers = [...serverIds].sort((a, b) => Number(a) - Number(b)).map((server) => {
    const serverRows = merged.rows.filter((r) => r.server === server);
    return {
      server,
      expected_rows: expectedForServer(server, serverSpecs),
      rows: serverRows
    };
  });
  const randomId = globalThis.crypto?.randomUUID?.();
  const generatedId = `s7-alliance-${Date.parse(capturedAt) || Date.now()}-${randomId || ++snapshotSequence}`;
  return {
    id: String(id || generatedId),
    captured_at: new Date(Date.parse(capturedAt) || Date.now()).toISOString(),
    source: "player_capture",
    expected_server_count: 8,
    servers,
    unassigned_rows: merged.rows.filter((row) => !row.server),
    warnings: [...new Set([...merged.warnings, ...(Array.isArray(warnings) ? warnings : []).map(x => String(x).slice(0, 120))])],
    needs_review: merged.needs_review || merged.rows.some((row) => !row.server) ||
      servers.some((s) => s.rows.length !== s.expected_rows || s.rows.some((r) => !r.confirmed))
  };
}

export function appendS7AllianceRankingSnapshot(history = [], snapshot, { maxSnapshots = MAX_S7_ALLIANCE_SNAPSHOTS } = {}) {
  const previous = Array.isArray(history) ? history : [];
  if (!snapshot || !Array.isArray(snapshot.servers) || !snapshot.servers.length) {
    return { ok: false, error: "empty_alliance_snapshot", snapshots: previous };
  }
  if (previous.length >= maxSnapshots) {
    return { ok: false, error: "alliance_snapshot_history_full", snapshots: previous };
  }
  return { ok: true, snapshots: [...previous, snapshot] };
}

export function compareS7AllianceRankingSnapshots(current = {}, previous = {}) {
  const indexRows = (snapshot) => {
    const map = new Map();
    for (const server of snapshot?.servers || []) {
      for (const row of server?.rows || []) {
        if (!row?.confirmed || !row?.identity_confirmed || !row?.rank || !row?.power) continue;
        map.set(`${server.server}|rank:${row.rank}`, row);
      }
    }
    return map;
  };
  const currentRows = indexRows(current), previousRows = indexRows(previous), changes = [];
  for (const [key, row] of currentRows) {
    const before = previousRows.get(key);
    if (!before || before.power === row.power) continue;
    changes.push({
      server: row.server,
      rank: row.rank,
      alliance_tag: row.alliance_tag || null,
      alliance_name: row.alliance_name || null,
      previous_power: before.power,
      current_power: row.power,
      delta: row.power - before.power,
      same_alliance: Boolean(identityKey(before) && identityKey(before) === identityKey(row))
    });
  }
  return { previous_captured_at: previous?.captured_at || null, current_captured_at: current?.captured_at || null, changes };
}

function calculateMissingBounds(ranks, expectedRows) {
  const confirmedByRank = new Map(ranks.filter((r) => r.confirmed && r.rank && r.power)
    .map((r) => [r.rank, r.power]));
  const missingRanks = [];
  const bounds = [];
  for (let rank = 1; rank <= expectedRows; rank++) {
    if (confirmedByRank.has(rank)) continue;
    missingRanks.push(rank);
    let higher = null, lower = null;
    for (let i = rank - 1; i >= 1 && higher === null; i--) if (confirmedByRank.has(i)) higher = confirmedByRank.get(i);
    for (let i = rank + 1; i <= expectedRows && lower === null; i++) if (confirmedByRank.has(i)) lower = confirmedByRank.get(i);
    bounds.push({ rank, min: lower ?? 0, max: higher });
  }
  return { missingRanks, bounds, confirmedByRank };
}

function tierSum(ranks, expectedRows, tier) {
  const upto = Math.min(expectedRows, tier);
  const byRank = new Map(ranks.filter((r) => r.confirmed && r.rank && r.power).map((r) => [r.rank, r.power]));
  const missing = [];
  let sum = 0, known = 0;
  for (let rank = 1; rank <= upto; rank++) {
    if (byRank.has(rank)) { sum += byRank.get(rank); known++; }
    else missing.push(rank);
  }
  return { tier: upto, sum, known_count: known, expected_count: upto, complete: missing.length === 0, missing_ranks: missing };
}

export function analyzeS7AllianceRankingSnapshot(snapshot = {}, { ownServer = null, ownAllianceTag = null } = {}) {
  const ownId = cleanServer(ownServer);
  const servers = (Array.isArray(snapshot.servers) ? snapshot.servers : []).map((entry) => {
    const server = cleanServer(entry.server);
    const expectedRows = expectedForServer(server, [{ server, expected_rows: entry.expected_rows }]);
    const rows = mergeS7AllianceRankingRows([], entry.rows || []).rows;
    const { missingRanks, bounds } = calculateMissingBounds(rows, expectedRows);
    const confirmed = rows.filter((r) => r.confirmed && r.rank && r.power);
    const knownSum = confirmed.reduce((sum, row) => sum + row.power, 0);
    const allPowerKnown = confirmed.length === expectedRows && missingRanks.length === 0 &&
      confirmed.every((r) => Number.isSafeInteger(r.power));
    const tiers = Object.fromEntries([1, 3, 5, expectedRows === 9 ? 9 : 10]
      .filter((n, i, all) => n <= expectedRows && all.indexOf(n) === i)
      .map((n) => [String(n), tierSum(rows, expectedRows, n)]));
    const own = String(ownServer || "") === server;
    const ownTag = String(ownAllianceTag || "").trim().normalize("NFKC").toLocaleLowerCase();
    const ownRow = ownTag ? rows.find((r) =>
      String(r.alliance_tag || "").trim().normalize("NFKC").toLocaleLowerCase() === ownTag &&
      r.confirmed && r.identity_confirmed) : null;
    return {
      server, expected_rows: expectedRows, rows, confirmed_count: confirmed.length,
      pending_count: Math.max(0, expectedRows - confirmed.length),
      known_sum: knownSum, complete: allPowerKnown, partial: !allPowerKnown,
      missing_ranks: missingRanks, sensitivity_bounds: bounds, tiers,
      own_server: own, own_alliance_rank: ownRow?.rank ?? null, own_alliance_power: ownRow?.power ?? null
    };
  }).filter((s) => s.server).sort((a, b) => Number(a.server) - Number(b.server));
  const distribution = servers.slice().sort((a, b) => b.known_sum - a.known_sum);
  const ownServerResult = servers.find((s) => s.server === ownId) || null;
  const ownPower = ownServerResult?.own_alliance_power ?? null;
  const comparableAlliances = ownPower === null ? [] : servers
    .flatMap((s) => s.rows.filter((r) => r.confirmed && r.identity_confirmed && r.power && !(s.server === ownId &&
      String(r.alliance_tag || "").trim().normalize("NFKC").toLocaleLowerCase() === String(ownAllianceTag || "").trim().normalize("NFKC").toLocaleLowerCase()))
      .map((r) => ({ server: s.server, rank: r.rank, alliance_tag: r.alliance_tag, alliance_name: r.alliance_name,
        power: r.power, delta_ratio: (r.power - ownPower) / ownPower })))
    .filter((r) => Math.abs(r.delta_ratio) <= 0.15)
    .sort((a, b) => Math.abs(a.delta_ratio) - Math.abs(b.delta_ratio));
  return {
    captured_at: snapshot.captured_at || null,
    expected_server_count: snapshot.expected_server_count || 8,
    servers,
    distribution,
    own_alliance: ownServerResult ? {
      server: ownServerResult.server, rank: ownServerResult.own_alliance_rank, power: ownPower
    } : null,
    comparable_alliances: comparableAlliances,
    has_missing_data: servers.some((s) => s.partial),
    grouping_candidate: calculateS7AllianceGrouping(servers)
  };
}

export function calculateS7AllianceGrouping(servers = [], { rulesConfirmed = false } = {}) {
  if (!rulesConfirmed) return { available: false, reason: "grouping_rules_not_confirmed" };
  if (!Array.isArray(servers) || servers.length !== 8) return { available: false, reason: "eight_servers_required" };
  const scores = servers.map((s) => ({ server: String(s.server), power: Number(s.known_sum || 0), partial: Boolean(s.partial) }));
  let best = null;
  for (let mask = 1; mask < 1 << 8; mask++) {
    if ((mask & 1) === 0) continue; // Remove mirror duplicates; server at index 0 stays in A.
    const indexes = scores.map((_, i) => i).filter((i) => (mask & (1 << i)) !== 0);
    if (indexes.length !== 4) continue;
    const a = indexes.map((i) => scores[i]);
    const b = scores.filter((_, i) => !indexes.includes(i));
    const totalA = a.reduce((sum, row) => sum + row.power, 0);
    const totalB = b.reduce((sum, row) => sum + row.power, 0);
    const candidate = { group_a: a.map((r) => r.server), group_b: b.map((r) => r.server),
      confirmed_sum_a: totalA, confirmed_sum_b: totalB, difference: Math.abs(totalA - totalB),
      provisional: [...a, ...b].some((r) => r.partial), requires_rules_review: true };
    if (!best || candidate.difference < best.difference) best = candidate;
  }
  return best ? { available: true, ...best } : { available: false, reason: "no_balanced_split" };
}
