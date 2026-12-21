import {fetchWithTimeout} from "./http-timeout.js";
import {parseS7AlliancePower} from "./season7-alliance-ranking.js";
import {MAX_S7_GROUPING_IMAGE_LENGTH} from "./season7-grouping-ocr.js";

const REQUEST_TIMEOUT_MS = 60000;
export const MAX_S7_ALLIANCE_RANKING_IMAGES = 8;
export const MAX_S7_ALLIANCE_RANKING_IMAGES_PER_REQUEST = 1;

export function validateS7AllianceRankingImages(body = {}) {
  const raw = Array.isArray(body?.image_data_urls)
    ? body.image_data_urls
    : (body?.image_data_url ? [body.image_data_url] : []);
  if (!raw.length) return { ok: false, status: 400, error: "invalid_image_format" };
  if (raw.length > MAX_S7_ALLIANCE_RANKING_IMAGES_PER_REQUEST) {
    return { ok: false, status: 413, error: "image_batch_too_large", max_images: MAX_S7_ALLIANCE_RANKING_IMAGES_PER_REQUEST };
  }
  const images = raw.map((value) => String(value || ""));
  if (images.some((image) => !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image))) {
    return { ok: false, status: 400, error: "invalid_image_format" };
  }
  if (images.reduce((sum, image) => sum + image.length, 0) > MAX_S7_GROUPING_IMAGE_LENGTH) {
    return { ok: false, status: 413, error: "image_too_large" };
  }
  return { ok: true, images };
}

export const S7_ALLIANCE_RANKING_OCR_SCHEMA = Object.freeze({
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
          "capture_index", "server_raw", "rank_raw", "alliance_tag_raw",
          "alliance_name_raw", "power_raw", "power_unit_raw", "uncertain", "original_text"
        ],
        properties: {
          capture_index: { type: ["integer", "null"] },
          server_raw: { type: ["string", "null"] },
          rank_raw: { type: ["string", "null"] },
          alliance_tag_raw: { type: ["string", "null"] },
          alliance_name_raw: { type: ["string", "null"] },
          power_raw: { type: ["string", "null"] },
          power_unit_raw: { type: ["string", "null"] },
          uncertain: { type: "boolean" },
          original_text: { type: ["string", "null"] }
        }
      }
    }
  }
});

function cleanServer(value) {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  const number = Number(digits);
  return Number.isSafeInteger(number) && number > 0 && number <= 99999 ? String(number) : null;
}

function cleanRank(value) {
  const match = String(value ?? "").match(/\d{1,2}/);
  const rank = Number(match?.[0]);
  return Number.isInteger(rank) && rank >= 1 && rank <= 10 ? rank : null;
}

export function extractS7AllianceRankingRowsFromVision(extracted = {}, {
  captureServers = [],
  now = Date.now()
} = {}) {
  const capturedAt = new Date(now).toISOString();
  const warnings = [];
  const rows = [];
  for (const [index, rawValue] of (Array.isArray(extracted?.rows) ? extracted.rows : []).entries()) {
    const raw = rawValue || {};
    const captureIndex = Number.isSafeInteger(Number(raw.capture_index)) && Number(raw.capture_index) >= 1
      ? Number(raw.capture_index) : null;
    const capture = captureIndex ? captureServers[captureIndex - 1] : null;
    const detectedServer = cleanServer(raw.server_raw);
    const hintedServer = cleanServer(capture?.server);
    const serverConflict = Boolean(detectedServer && hintedServer && detectedServer !== hintedServer);
    const server = serverConflict ? null : (detectedServer || hintedServer);
    const serverConfirmation = serverConflict ? null : detectedServer ? "ocr" : hintedServer ? "manual" : null;
    const rank = cleanRank(raw.rank_raw);
    const power = parseS7AlliancePower(raw.power_raw, raw.power_unit_raw || "");
    const uncertain = Boolean(raw.uncertain) || serverConflict;
    if (!server) warnings.push(`alliance_row_${index + 1}_server_unconfirmed`);
    if (!rank) warnings.push(`alliance_row_${index + 1}_rank_unreadable`);
    if (power === null) warnings.push(`alliance_row_${index + 1}_power_unreadable`);
    if (serverConflict) warnings.push(`alliance_capture_${captureIndex}_server_mismatch`);
    rows.push({
      server,
      server_confirmed: Boolean(server),
      server_confirmation: serverConfirmation,
      rank,
      rank_confirmed: false,
      alliance_tag: raw.alliance_tag_raw === null ? null : String(raw.alliance_tag_raw ?? "").trim().slice(0, 32) || null,
      alliance_name: raw.alliance_name_raw === null ? null : String(raw.alliance_name_raw ?? "").trim().slice(0, 96) || null,
      power,
      power_confirmed: false,
      identity_confirmed: false,
      confirmed: false,
      needs_review: true,
      uncertain,
      has_conflict: false,
      conflicts: [],
      captured_at: capturedAt,
      source: "player_capture",
      capture_index: captureIndex,
      row_index: index + 1,
      original_reading: {
        server_raw: raw.server_raw ?? null,
        rank_raw: raw.rank_raw ?? null,
        alliance_tag_raw: raw.alliance_tag_raw ?? null,
        alliance_name_raw: raw.alliance_name_raw ?? null,
        power_raw: raw.power_raw ?? null,
        power_unit_raw: raw.power_unit_raw ?? null,
        original_text: raw.original_text ? String(raw.original_text).slice(0, 180) : null
      }
    });
  }
  return { rows, warnings: [...new Set(warnings)], needs_review: true };
}

export async function runS7AllianceRankingVisionOcr({
  images = [],
  captureServers = [],
  apiKey = String(process.env.OPENAI_API_KEY || "").trim(),
  model = String(process.env.WARBOOST_VISION_MODEL || "gpt-6.1-sol").trim(),
  fetchImpl = fetchWithTimeout,
  timeoutMs = REQUEST_TIMEOUT_MS,
  now = Date.now()
} = {}) {
  if (!apiKey) {
    const error = new Error("Vision provider not configured");
    error.status = 503;
    error.code = "SCAN_NOT_CONFIGURED";
    throw error;
  }
  const prompt = [
    "Read only visible Season 7 alliance power ranking rows from the supplied Last War screenshots.",
    "Images are ordered; set capture_index to the 1-based image number for every row.",
    "Read a server number only if it is visibly printed in that image. Do not infer a server from alliance data or context.",
    "Read rank, alliance tag, alliance name and power as shown. Preserve alliance names exactly, including all Unicode characters; never translate, transliterate, or normalize their display spelling.",
    "Power values in this ranking are exact integers. Preserve every visible digit and grouping separator. Use null for obscured, clipped or uncertain values.",
    "Do not invent hidden rows, ranks, alliance identities, or powers. Repeated display rows may be returned, they will be reviewed and deduplicated separately.",
    "Mark uncertain=true if a row is cropped, covered by a notification, blurred, duplicated ambiguously, or otherwise not fully readable."
  ].join(" ");
  const content = [
    { type: "input_text", text: prompt },
    ...images.map((image) => ({ type: "input_image", image_url: image, detail: "high" }))
  ];
  const response = await fetchImpl("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      max_output_tokens: 9000,
      input: [{ role: "user", content }],
      text: {
        format: {
          type: "json_schema",
          name: "warboost_s7_alliance_power_ranking",
          strict: true,
          schema: S7_ALLIANCE_RANKING_OCR_SCHEMA
        }
      }
    })
  }, timeoutMs, { code: "VISION_TIMEOUT", message: "Alliance ranking OCR timed out" });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error("Vision HTTP error");
    error.status = response.status === 429 ? 429 : 503;
    error.code = "VISION_HTTP_ERROR";
    throw error;
  }
  const rawText = payload?.output_text ||
    payload?.output?.flatMap((output) => output?.content || []).find((item) => typeof item?.text === "string")?.text || "";
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const error = new Error("Invalid alliance ranking OCR JSON");
    error.status = 502;
    error.code = "VISION_INVALID_JSON";
    throw error;
  }
  return extractS7AllianceRankingRowsFromVision(parsed, { captureServers, now });
}
