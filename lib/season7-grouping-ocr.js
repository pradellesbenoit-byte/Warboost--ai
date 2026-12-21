// Isolated OCR image validation, Vision extraction, unit/decimal parsing,
// and non-destructive multi-capture staging for S7 8-server grouping (R4/R5).
// Completely separate from api/scan.js and player/hero/formation scans.
import {fetchWithTimeout} from "./http-timeout.js";

export const MAX_S7_GROUPING_IMAGES = 6;
export const MAX_S7_GROUPING_IMAGES_PER_REQUEST = 1;
// Keep JSON payload well below Vercel's 4.5 MB request body ceiling.
export const MAX_S7_GROUPING_IMAGE_LENGTH = 3_700_000;
const REQUEST_TIMEOUT_MS = 45000;
const ALLOWED_METRICS = new Set(["alliance_power_b", "server_power_b", "top10_power_b", "recorded_rank", "unknown"]);

function cleanServer(value) {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isInteger(n) && n >= 1 && n <= 99999 ? String(n) : null;
}

function cleanRank(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const m = text.match(/\d{1,4}/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isInteger(n) && n >= 1 && n <= 10000 ? n : null;
}

function cleanMetric(value) {
  const s = String(value || "unknown").trim().toLowerCase();
  return ALLOWED_METRICS.has(s) ? s : "unknown";
}

function cleanTag(value) {
  const s = String(value ?? "").trim().replace(/[\[\]]/g, "").slice(0, 16);
  return s || null;
}

// Parse localized numeric string (supports "40.5", "40,5", "1 250,4", "1,250.4", "1.250,4").
export function parseLocalizedNumber(raw) {
  const text = String(raw ?? "").trim().replace(/[\u00A0\u202F\s]/g, "");
  if (!text) return null;
  const numPart = text.match(/\d[\d.,]*/)?.[0];
  if (!numPart) return null;
  let normalized = numPart;
  const hasDot = normalized.includes(".");
  const hasComma = normalized.includes(",");
  if (hasDot && hasComma) {
    // Last separator is decimal; earlier ones are thousands separators.
    if (normalized.lastIndexOf(",") > normalized.lastIndexOf(".")) {
      normalized = normalized.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = normalized.replace(/,/g, "");
    }
  } else if (hasComma) {
    // Single comma with 1-2 trailing digits (or not 3-digit grouping) -> decimal.
    const parts = normalized.split(",");
    if (parts.length === 2 && parts[1].length !== 3) {
      normalized = `${parts[0]}.${parts[1]}`;
    } else {
      normalized = normalized.replace(/,/g, "");
    }
  } else if (hasDot) {
    const parts = normalized.split(".");
    if (parts.length > 2) {
      const last = parts.pop();
      normalized = last.length === 3 ? `${parts.join("")}${last}` : `${parts.join("")}.${last}`;
    }
  }
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Convert visible power + unit into billions (B) without inventing missing units or turning missing into 0.
export function parseLocalizedPowerToBillions(rawPower, rawUnit = "") {
  const combined = `${String(rawPower ?? "").trim()} ${String(rawUnit ?? "").trim()}`.trim();
  if (!combined) return { power_b: null, unit: null, unit_unconfirmed: false };
  const n = parseLocalizedNumber(rawPower ?? combined);
  if (n === null) return { power_b: null, unit: null, unit_unconfirmed: false };

  const unitToken = String(rawUnit || "").trim() || (combined.match(/(?:mrd|bn|gb|g|b|m|mil|mio|十亿|억|млрд|مليار)/i)?.[0] || "");
  const u = unitToken.toLowerCase();
  if (!u) {
    return { power_b: null, unit: null, unit_unconfirmed: true };
  }
  if (/^(b|bn|g|gb|mrd|十亿|억|млрд|مليار)$/i.test(u)) {
    return { power_b: Math.round(n * 1000) / 1000, unit: "B", unit_unconfirmed: false };
  }
  if (/^(m|mil|mio)$/i.test(u)) {
    return { power_b: Math.round((n / 1000) * 10000) / 10000, unit: "M", unit_unconfirmed: false };
  }
  return { power_b: null, unit: null, unit_unconfirmed: true };
}

export function validateS7GroupingImages(body = {}) {
  const rawList = Array.isArray(body?.image_data_urls)
    ? body.image_data_urls
    : (body?.image_data_url ? [body.image_data_url] : []);
  if (!rawList.length) {
    return { ok: false, status: 400, error: "invalid_image_format" };
  }
  if (rawList.length > MAX_S7_GROUPING_IMAGES_PER_REQUEST) {
    return { ok: false, status: 413, error: "image_batch_too_large", max_images: MAX_S7_GROUPING_IMAGES_PER_REQUEST };
  }
  const images = rawList.map((v) => String(v || ""));
  if (images.some((img) => !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(img))) {
    return { ok: false, status: 400, error: "invalid_image_format" };
  }
  const totalLen = images.reduce((sum, img) => sum + img.length, 0);
  if (totalLen > MAX_S7_GROUPING_IMAGE_LENGTH) {
    return { ok: false, status: 413, error: "image_too_large" };
  }
  return { ok: true, images };
}

export const S7_GROUPING_OCR_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["rows"],
  properties: {
    rows: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "server_raw", "power_raw", "power_unit_raw", "rank_raw",
          "alliance_tag_raw", "detected_metric", "uncertain", "original_text"
        ],
        properties: {
          server_raw: { type: ["string", "null"] },
          power_raw: { type: ["string", "null"] },
          power_unit_raw: { type: ["string", "null"] },
          rank_raw: { type: ["string", "null"] },
          alliance_tag_raw: { type: ["string", "null"] },
          detected_metric: { type: "string", enum: ["alliance_power_b", "server_power_b", "top10_power_b", "unknown"] },
          uncertain: { type: "boolean" },
          original_text: { type: ["string", "null"] }
        }
      }
    }
  }
});

export function extractS7GroupingRowsFromVision(extracted = {}, { selectedMetric = "unknown", now = Date.now() } = {}) {
  const observedAt = new Date(now).toISOString();
  const selMetric = cleanMetric(selectedMetric);
  const rawRows = Array.isArray(extracted?.rows) ? extracted.rows : [];
  const rows = [];
  const warnings = [];

  for (let i = 0; i < rawRows.length; i++) {
    const raw = rawRows[i] || {};
    const server = cleanServer(raw.server_raw ?? raw.server);
    if (!server) {
      warnings.push(`row_${i + 1}_invalid_server`);
      continue;
    }
    const parsedPower = parseLocalizedPowerToBillions(raw.power_raw ?? raw.power, raw.power_unit_raw ?? raw.unit);
    const rank = cleanRank(raw.rank_raw ?? raw.rank);
    const allianceTag = cleanTag(raw.alliance_tag_raw ?? raw.alliance_tag);
    const detectedMetric = cleanMetric(raw.detected_metric);

    let metricKind = detectedMetric;
    let metricNeedsConfirm = false;
    let metricMismatch = false;

    if (parsedPower.power_b !== null) {
      if (detectedMetric === "unknown") {
        // Never silently assume selectedMetric if the screenshot did not establish it.
        metricKind = "unknown";
        metricNeedsConfirm = true;
        warnings.push(`server_${server}_metric_unconfirmed`);
      } else if (selMetric !== "unknown" && detectedMetric !== selMetric) {
        metricKind = detectedMetric;
        metricNeedsConfirm = true;
        metricMismatch = true;
        warnings.push(`server_${server}_metric_mismatch`);
      }
    }

    const unreadable = Boolean(raw.uncertain) || parsedPower.unit_unconfirmed || (parsedPower.power_b === null && rank === null);
    if (unreadable) warnings.push(`server_${server}_partial_ocr`);

    rows.push({
      server,
      alliance_tag: allianceTag,
      power: parsedPower.power_b,
      rank,
      metric_kind: metricKind,
      detected_metric: detectedMetric,
      metric_needs_confirm: metricNeedsConfirm,
      metric_mismatch: metricMismatch,
      observed_at: observedAt,
      source: "player_capture",
      needs_manual_review: unreadable || metricNeedsConfirm,
      has_conflict: false,
      conflicts: [],
      selected: true,
      original_reading: {
        server_raw: raw.server_raw ?? null,
        power_raw: raw.power_raw ?? null,
        power_unit_raw: raw.power_unit_raw ?? null,
        rank_raw: raw.rank_raw ?? null,
        alliance_tag_raw: raw.alliance_tag_raw ?? null,
        detected_metric: detectedMetric,
        original_text: raw.original_text ? String(raw.original_text).slice(0, 140) : null
      }
    });
  }

  return { rows, ocr_warnings: warnings, needs_manual_review: warnings.length > 0 || rows.some((r) => r.needs_manual_review) };
}

// Non-destructive merge across successive captures:
// - Deduplicates by server
// - Preserves existing reliable rows on incomplete or conflicting imports
// - Flags contradictions explicitly instead of silently overwriting
// - Never silently truncates when >8 servers are detected
export function mergeS7GroupingDraft(existingRows = [], incomingRows = [], { now = Date.now() } = {}) {
  const byServer = new Map();
  const warnings = [];

  for (const row of Array.isArray(existingRows) ? existingRows : []) {
    const srv = cleanServer(row?.server);
    if (!srv) continue;
    byServer.set(srv, {
      ...row,
      server: srv,
      conflicts: Array.isArray(row.conflicts) ? [...row.conflicts] : [],
      selected: row.selected !== false
    });
  }

  for (const inc of Array.isArray(incomingRows) ? incomingRows : []) {
    const srv = cleanServer(inc?.server);
    if (!srv) continue;
    const prev = byServer.get(srv);
    if (!prev) {
      byServer.set(srv, {
        ...inc,
        server: srv,
        conflicts: Array.isArray(inc.conflicts) ? [...inc.conflicts] : [],
        selected: inc.selected !== false
      });
      continue;
    }

    warnings.push(`duplicate_server_${srv}`);
    const powerConflict = prev.power !== null && inc.power !== null && Math.abs(prev.power - inc.power) > 0.05;
    const rankConflict = prev.rank !== null && inc.rank !== null && prev.rank !== inc.rank;
    const metricConflict = prev.metric_kind && prev.metric_kind !== "unknown" && inc.metric_kind && inc.metric_kind !== "unknown" && prev.metric_kind !== inc.metric_kind;

    if (powerConflict || rankConflict || metricConflict) {
      warnings.push(`conflict_server_${srv}`);
      const nextConflicts = [...(prev.conflicts || []), {
        power: inc.power,
        rank: inc.rank,
        metric_kind: inc.metric_kind,
        original_reading: inc.original_reading || null
      }];
      // Preserve reliable existing row intact; flag conflict for R4/R5 decision.
      byServer.set(srv, {
        ...prev,
        has_conflict: true,
        needs_manual_review: true,
        conflicts: nextConflicts
      });
    } else {
      // Fill missing fields only; never erase existing reliable data with nulls.
      byServer.set(srv, {
        ...prev,
        power: prev.power !== null ? prev.power : inc.power,
        rank: prev.rank !== null ? prev.rank : inc.rank,
        alliance_tag: prev.alliance_tag || inc.alliance_tag || null,
        metric_kind: (prev.metric_kind && prev.metric_kind !== "unknown") ? prev.metric_kind : (inc.metric_kind || "unknown"),
        metric_needs_confirm: prev.metric_needs_confirm && (!inc.metric_kind || inc.metric_kind === "unknown"),
        observed_at: prev.observed_at || inc.observed_at || new Date(now).toISOString(),
        original_reading: prev.original_reading || inc.original_reading || null,
        needs_manual_review: Boolean(prev.needs_manual_review && inc.needs_manual_review)
      });
    }
  }

  const servers = [...byServer.values()];
  const overEight = servers.length > 8;
  if (overEight) warnings.push(`more_than_8_servers_detected_${servers.length}`);
  else if (servers.length > 0 && servers.length < 8) warnings.push(`expected_8_servers_found_${servers.length}`);

  return {
    ok: true,
    servers,
    count: servers.length,
    over_eight_limit: overEight,
    ocr_warnings: [...new Set(warnings)],
    needs_manual_review: overEight || warnings.length > 0 || servers.some((r) => r.needs_manual_review || r.has_conflict || r.metric_needs_confirm)
  };
}

export function finalizeConfirmedS7Grouping(stagingRows = [], { now = Date.now() } = {}) {
  const observedAt = new Date(now).toISOString();
  const allRows = Array.isArray(stagingRows) ? stagingRows : [];
  const selectedRows = allRows.filter((r) => r && r.selected !== false && cleanServer(r.server));

  if (selectedRows.length > 8) {
    return {
      ok: false,
      error: "too_many_servers_selected",
      selected_count: selectedRows.length,
      max_servers: 8,
      servers: allRows,
      ocr_warnings: [`more_than_8_servers_detected_${selectedRows.length}`],
      needs_manual_review: true
    };
  }

  const unresolvedConflicts = selectedRows.filter((r) => Boolean(r.has_conflict) && !r.conflict_resolved);
  const unresolvedMetrics = selectedRows.filter(
    (r) => typeof r.power === "number" && Number.isFinite(r.power) && r.power > 0 &&
      (cleanMetric(r.metric_kind) === "unknown" || Boolean(r.metric_needs_confirm))
  );
  if (unresolvedConflicts.length > 0 || unresolvedMetrics.length > 0) {
    const warnings = [
      ...unresolvedConflicts.map((r) => `conflict_server_${cleanServer(r.server)}`),
      ...unresolvedMetrics.map((r) => `server_${cleanServer(r.server)}_metric_unconfirmed`)
    ];
    return {
      ok: false,
      error: "unresolved_review_items",
      unresolved_conflicts: unresolvedConflicts.map((r) => cleanServer(r.server)),
      unresolved_metrics: unresolvedMetrics.map((r) => cleanServer(r.server)),
      servers: allRows,
      ocr_warnings: [...new Set(warnings)],
      needs_manual_review: true
    };
  }

  const kept = selectedRows.map((r) => ({
    server: cleanServer(r.server),
    alliance_tag: cleanTag(r.alliance_tag),
    power: typeof r.power === "number" && Number.isFinite(r.power) && r.power > 0 ? r.power : null,
    rank: cleanRank(r.rank),
    metric_kind: cleanMetric(r.metric_kind),
    observed_at: r.observed_at || observedAt,
    source: r.source === "manual_entry" ? "manual_entry" : "player_capture",
    needs_manual_review: (typeof r.power !== "number" || r.power <= 0) && cleanRank(r.rank) === null
  }));
  const warnings = [];
  if (kept.length > 0 && kept.length < 8) warnings.push(`expected_8_servers_found_${kept.length}`);
  return {
    ok: true,
    observed_at: observedAt,
    source: "player_capture",
    servers: kept,
    ocr_warnings: warnings,
    needs_manual_review: warnings.length > 0 || kept.some((r) => r.needs_manual_review)
  };
}

export async function runS7GroupingVisionOcr({
  images = [],
  selectedMetric = "unknown",
  apiKey = String(process.env.OPENAI_API_KEY || "").trim(),
  model = String(process.env.WARBOOST_VISION_MODEL || "gpt-4.1-mini").trim(),
  fetchImpl = fetchWithTimeout,
  timeoutMs = REQUEST_TIMEOUT_MS,
  now = Date.now()
} = {}) {
  if (!apiKey) {
    const err = new Error("Vision provider not configured");
    err.status = 503;
    err.code = "SCAN_NOT_CONFIGURED";
    throw err;
  }
  const prompt = [
    "Read ONLY clearly visible Last War Season 7 server grouping / ranking rows from the provided screenshot(s).",
    "NEVER invent missing servers, powers, ranks, tags, or dates. Use null when a field is unreadable or absent.",
    "Preserve the exact visible power string (power_raw) and visible unit (power_unit_raw such as B, G, M, Bn, Mrd).",
    "Set detected_metric ONLY if the screenshot header/label explicitly shows it: top10_power_b (Top 10 power), server_power_b (Server total power), alliance_power_b (Alliance power). Otherwise set detected_metric to unknown.",
    "Set uncertain=true if any number is blurred, cropped, or ambiguous."
  ].join(" ");

  const content = [
    { type: "input_text", text: prompt },
    ...images.map((img) => ({ type: "input_image", image_url: img, detail: "high" }))
  ];

  const response = await fetchImpl("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      max_output_tokens: 2500,
      input: [{ role: "user", content }],
      text: {
        format: {
          type: "json_schema",
          name: "warboost_s7_grouping_ocr",
          strict: true,
          schema: S7_GROUPING_OCR_SCHEMA
        }
      }
    })
  }, timeoutMs, { code: "VISION_TIMEOUT", message: "OCR timed out" });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const err = new Error("Vision HTTP error");
    err.status = response.status === 429 ? 429 : 503;
    err.code = "VISION_HTTP_ERROR";
    throw err;
  }
  const rawText = payload?.output_text ||
    payload?.output?.flatMap((o) => o?.content || []).find((c) => typeof c?.text === "string")?.text || "";
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const err = new Error("Invalid OCR JSON");
    err.status = 502;
    err.code = "VISION_INVALID_JSON";
    throw err;
  }
  return extractS7GroupingRowsFromVision(parsed, { selectedMetric, now });
}
