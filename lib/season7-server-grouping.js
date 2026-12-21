import {canonicalLanguage} from "../i18n.js";
import {seasonPlanCopy, fillTemplate} from "./season-canonical-i18n.js";
import {parseLocalizedPowerToBillions} from "./season7-grouping-ocr.js";

const ALLOWED_SOURCES = new Set(["player_capture","manual_entry","authorized_public_source"]);
const ALLOWED_METRICS = new Set(["alliance_power_b","server_power_b","top10_power_b","recorded_rank","unknown"]);

function cleanServerNumber(value) {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isInteger(n) && n >= 1 && n <= 99999 ? String(n) : null;
}

function cleanPositiveNumber(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(String(value).trim().replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function cleanPositiveInt(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(String(value).trim());
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 10000 ? parsed : null;
}

function cleanIsoDate(value) {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const parsed = Date.parse(s);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function cleanSource(value) {
  const s = String(value || "player_capture").trim().toLowerCase();
  if (!ALLOWED_SOURCES.has(s)) return null;
  return s;
}

function cleanMetricKind(value) {
  const s = String(value || "unknown").trim().toLowerCase();
  return ALLOWED_METRICS.has(s) ? s : "unknown";
}

// Parse optional OCR text or structured capture lines for an 8-server grouping.
// Never assumes fixed servers; surfaces OCR errors cleanly for manual R4/R5 correction.
export function parseServerGroupingCapture(input = {}, {now = Date.now()} = {}) {
  const source = cleanSource(input.source || "player_capture");
  if (!source) {
    return {
      ok:false,
      error:"UNAUTHORIZED_OR_UNKNOWN_SOURCE",
      message:"Only player captures, manual entries, or authorized public sources are accepted.",
      servers:[],
      ocr_warnings:["unauthorized_source_rejected"],
      needs_manual_review:true
    };
  }
  const observedAt = cleanIsoDate(input.observed_at) || new Date(now).toISOString();
  const metricKind = cleanMetricKind(input.metric_kind || "unknown");
  const warnings = [];
  const rows = [];
  const seen = new Set();

  if (Array.isArray(input.rows)) {
    for (let i = 0; i < input.rows.length; i++) {
      const raw = input.rows[i] || {};
      const server = cleanServerNumber(raw.server ?? raw.server_id);
      if (!server) {
        warnings.push(`row_${i + 1}_invalid_server`);
        continue;
      }
      if (seen.has(server)) {
        warnings.push(`duplicate_server_${server}`);
        continue;
      }
      seen.add(server);
      const power = cleanPositiveNumber(raw.power);
      const rank = cleanPositiveInt(raw.rank);
      const rowMetric = cleanMetricKind(raw.metric_kind || metricKind);
      const rowObservedAt = cleanIsoDate(raw.observed_at) || observedAt;
      const rowSource = cleanSource(raw.source || source);
      if (!rowSource) {
        warnings.push(`server_${server}_unauthorized_source_skipped`);
        continue;
      }
      const needsReview = Boolean(raw.ocr_uncertain) || (power === null && rank === null);
      if (needsReview) warnings.push(`server_${server}_needs_manual_review`);
      rows.push({
        server,
        alliance_tag:String(raw.alliance_tag || "").trim().slice(0, 16) || null,
        power,
        rank,
        metric_kind:rowMetric,
        observed_at:rowObservedAt,
        source:rowSource,
        needs_manual_review:needsReview
      });
    }
  } else if (typeof input.ocr_text === "string") {
    const lines = input.ocr_text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const serverMatch = line.match(/(?:server|srv|s|#)?\s*(\d{2,5})/i);
      const server = serverMatch ? cleanServerNumber(serverMatch[1]) : null;
      if (!server) {
        warnings.push(`line_${i + 1}_unreadable_ocr`);
        continue;
      }
      if (seen.has(server)) {
        warnings.push(`duplicate_server_${server}`);
        continue;
      }
      seen.add(server);
      const powerMatch = line.match(/(\d[\d\s.,]*)\s*(mrd|bn|gb|g|b|m|mil|mio|十亿|억|млрд|مليار)\b/i);
      const rankMatch = line.match(/(?:rank|rang|rango|grado|posici[oó]n|po[rř]ad[ií]|sıra|hạng|peringkat|순위|順位|排名|ранг|الترتيب|#)\s*(\d{1,4})\b/i);
      const parsedPower = powerMatch ? parseLocalizedPowerToBillions(powerMatch[1], powerMatch[2]) : { power_b: null };
      const power = parsedPower.power_b;
      const rank = rankMatch ? cleanPositiveInt(rankMatch[1]) : null;
      const needsReview = power === null && rank === null;
      if (needsReview) warnings.push(`server_${server}_partial_ocr`);
      rows.push({
        server,
        alliance_tag:null,
        power,
        rank,
        metric_kind:power !== null ? (metricKind === "unknown" ? "server_power_b" : metricKind) : metricKind,
        observed_at:observedAt,
        source,
        needs_manual_review:needsReview
      });
    }
  } else {
    warnings.push("empty_capture_input");
  }

  if (rows.length > 0 && rows.length !== 8) {
    warnings.push(`expected_8_servers_found_${rows.length}`);
  }

  return {
    ok:true,
    observed_at:observedAt,
    source,
    servers:rows,
    ocr_warnings:warnings,
    needs_manual_review:warnings.length > 0 || rows.some(r => r.needs_manual_review)
  };
}

export function applyServerGroupingCorrections(group = {}, corrections = [], {now = Date.now()} = {}) {
  const byServer = new Map((group.servers || []).map(r => [String(r.server), {...r}]));
  const rejected = [];
  for (const item of Array.isArray(corrections) ? corrections : []) {
    const server = cleanServerNumber(item?.server ?? item?.server_id);
    if (!server) {rejected.push("invalid_server"); continue;}
    if (item.remove === true) {byServer.delete(server); continue;}
    const source = cleanSource(item.source || "manual_entry");
    if (!source) {rejected.push(`server_${server}_unauthorized_source`); continue;}
    const prev = byServer.get(server) || {server, alliance_tag:null, power:null, rank:null, metric_kind:"unknown", observed_at:new Date(now).toISOString(), source:"manual_entry"};
    const nextPower = Object.hasOwn(item, "power") ? cleanPositiveNumber(item.power) : prev.power;
    const nextRank = Object.hasOwn(item, "rank") ? cleanPositiveInt(item.rank) : prev.rank;
    const nextMetric = Object.hasOwn(item, "metric_kind") ? cleanMetricKind(item.metric_kind) : prev.metric_kind;
    const nextObserved = Object.hasOwn(item, "observed_at") ? (cleanIsoDate(item.observed_at) || prev.observed_at) : new Date(now).toISOString();
    byServer.set(server, {
      ...prev,
      alliance_tag:Object.hasOwn(item, "alliance_tag") ? (String(item.alliance_tag || "").trim().slice(0, 16) || null) : prev.alliance_tag,
      power:nextPower,
      rank:nextRank,
      metric_kind:nextMetric,
      observed_at:nextObserved,
      source,
      needs_manual_review:nextPower === null && nextRank === null
    });
  }
  const servers = [...byServer.values()];
  return {
    ...group,
    ok:true,
    servers,
    rejected_corrections:rejected,
    needs_manual_review:rejected.length > 0 || servers.some(r => r.needs_manual_review) || (servers.length > 0 && servers.length !== 8)
  };
}

export function compareServerGroup(group = {}, {own_server = null, own_alliance = null, now = Date.now()} = {}) {
  const servers = Array.isArray(group.servers) ? group.servers : [];
  const ownId = cleanServerNumber(own_server);
  const warnings = [];
  if (!servers.length) {
    return {
      ok:true,
      own_server:ownId,
      own_alliance:String(own_alliance || "").trim().slice(0, 16) || null,
      homogeneous_metrics:false,
      metric_kind:null,
      warnings:["no_servers_provided"],
      ranked:[]
    };
  }
  const metricKinds = new Set(servers.filter(s => s.power !== null).map(s => s.metric_kind));
  const homogeneous = metricKinds.size === 1 && !metricKinds.has("unknown");
  if (!homogeneous && metricKinds.size > 0) {
    warnings.push("heterogeneous_or_unknown_power_metrics");
  }
  const maxAgeMs = 14 * 86400000;
  for (const s of servers) {
    const ts = Date.parse(s.observed_at || "");
    if (!Number.isFinite(ts) || now - ts > maxAgeMs) warnings.push(`stale_data_server_${s.server}`);
  }
  const ownRow = ownId ? servers.find(s => String(s.server) === ownId) || null : null;
  const comparablePower = homogeneous && ownRow && ownRow.power !== null;
  const ranked = servers.slice().sort((a, b) => {
    if (homogeneous && a.power !== null && b.power !== null) return b.power - a.power;
    if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
    return Number(a.server) - Number(b.server);
  }).map(row => {
    let relativeTier = "unknown";
    if (ownId && String(row.server) === ownId) {
      relativeTier = "own_server";
    } else if (comparablePower && row.power !== null) {
      const ratio = row.power / ownRow.power;
      relativeTier = ratio >= 1.15 ? "stronger" : ratio <= 0.85 ? "lighter" : "comparable";
    }
    return {...row, relative_tier:relativeTier};
  });

  return {
    ok:true,
    own_server:ownId,
    own_alliance:String(own_alliance || "").trim().slice(0, 16) || null,
    homogeneous_metrics:homogeneous,
    metric_kind:homogeneous ? [...metricKinds][0] : null,
    warnings,
    ranked
  };
}

export function buildS7DiplomacyBrief(group = {}, {own_server = null, own_alliance = null, locale = "fr", canonicalRoleVerified = false, now = Date.now()} = {}) {
  if (!canonicalRoleVerified) {
    return {
      ok:false,
      restricted:true,
      restriction_code:"R4_R5_CANONICAL_ROLE_REQUIRED",
      presumes_agreements:false,
      assumed_alliances:[]
    };
  }
  const tpl = seasonPlanCopy(canonicalLanguage(locale) || "en-GB");
  const comparison = compareServerGroup(group, {own_server, own_alliance, now});
  const stronger = comparison.ranked.filter(r => r.relative_tier === "stronger").map(r => r.server);
  const comparable = comparison.ranked.filter(r => r.relative_tier === "comparable").map(r => r.server);
  const lighter = comparison.ranked.filter(r => r.relative_tier === "lighter").map(r => r.server);

  return {
    ok:true,
    restricted:false,
    own_server:comparison.own_server,
    own_alliance:comparison.own_alliance,
    server_count:comparison.ranked.length,
    homogeneous_metrics:comparison.homogeneous_metrics,
    metric_kind:comparison.metric_kind,
    warnings:comparison.warnings,
    presumes_agreements:false,
    assumed_alliances:[],
    overview:comparison.homogeneous_metrics
      ? fillTemplate(tpl.diplomacyOverviewHomogeneous, {metric:comparison.metric_kind, count:comparison.ranked.length, stronger:stronger.length, comparable:comparable.length, lighter:lighter.length})
      : fillTemplate(tpl.diplomacyOverviewMixed, {count:comparison.ranked.length}),
    diplomacy_options:[...tpl.diplomacyOptions],
    faction_scenarios:[
      {id:"balanced_split", heading:tpl.scenarioBalancedHead, guidance_text:tpl.scenarioBalancedBody},
      {id:"heavy_opposition", heading:tpl.scenarioHeavyHead, guidance_text:tpl.scenarioHeavyBody}
    ],
    defense_posture:tpl.defensePosture,
    tiers:{stronger,comparable,lighter}
  };
}
