export const MAX_S7_OCR_CAPTURE_ATTEMPTS = 3;

const PROVIDER_CODES = new Set([
  "SCAN_NOT_CONFIGURED",
  "VISION_UNAVAILABLE",
  "VISION_HTTP_ERROR",
  "VISION_INVALID_JSON",
  "VISION_PROVIDER_ERROR",
  "VISION_INVALID_RESPONSE"
]);

export function classifyS7OcrFailure({error, response, json = {}} = {}) {
  const code = String(json?.error || error?.code || "");
  const status = Number(response?.status || error?.status || 0);

  if (error) {
    if (error.s7Kind) return error.s7Kind;
    if (status === 401 || status === 403 || error.code === "auth_required") return "auth";
    if (status === 429) return "rate_limit";
    if (status === 413) return "too_large";
    if (["AbortError", "TimeoutError"].includes(error.name) ||
        ["request_timeout", "VISION_TIMEOUT"].includes(code)) return "timeout";
    if (error.code === "S7_IMAGE_TOO_LARGE") return "too_large";
    if (error.code === "S7_IMAGE_PREPARE_FAILED") return "image_prepare_failed";
    if (error.code === "S7_IMAGE_INVALID") return "invalid_format";
    if (PROVIDER_CODES.has(code)) return "provider";
    if (error.name === "TypeError" || status === 0 || /network|fetch|load failed/i.test(String(error.message || ""))) return "network";
    return "provider";
  }

  if (status === 401 || status === 403 ||
      ["auth_required", "alliance_manager_role_required", "alliance_scope_mismatch"].includes(code)) return "auth";
  if (status === 429) return "rate_limit";
  if (status === 413 || code === "image_too_large" || code === "image_batch_too_large") return "too_large";
  if (status === 408 || status === 504 || code === "VISION_TIMEOUT") return "timeout";
  if (code === "invalid_image_format") return "invalid_format";
  if (PROVIDER_CODES.has(code)) return "provider";
  if (!response?.ok || json?.ok !== true) return "http";
  if (!Array.isArray(json?.rows) || json.rows.length === 0) return "no_rows";
  return null;
}

export function s7OcrCaptureCandidates(captures = [], {retryFailed = false} = {}) {
  return captures
    .map((capture, index) => ({capture, index}))
    .filter(({capture}) => {
      if (!capture || Number(capture.attempts || 0) >= MAX_S7_OCR_CAPTURE_ATTEMPTS) return false;
      if (retryFailed) return capture.status === "failed" && capture.retryable !== false;
      return capture.status === "pending";
    });
}

export async function processS7OcrCaptureQueue(captures = [], {
  request,
  retryFailed = false,
  onProgress = () => {},
  onSuccess = () => {},
  onFailure = () => {}
} = {}) {
  if (typeof request !== "function") throw new TypeError("request must be a function");
  const candidates = s7OcrCaptureCandidates(captures, {retryFailed});
  const failures = [];
  let succeeded = 0;
  let attempted = 0;
  let stopped = false;

  for (const {capture, index} of candidates) {
    capture.status = "processing";
    capture.attempts = Number(capture.attempts || 0) + 1;
    attempted += 1;
    const progress = {
      current: index + 1,
      total: captures.length,
      index,
      capture,
      attempt: capture.attempts,
      completed: succeeded
    };
    onProgress({...progress, phase: "start"});
    let outcome;
    try {
      outcome = await request(capture, index);
      const failureKind = classifyS7OcrFailure(outcome || {});
      if (failureKind) {
        const error = new Error(failureKind);
        error.s7Kind = failureKind;
        error.status = Number(outcome?.response?.status || 0);
        throw error;
      }
      await onSuccess(outcome, capture, index, progress);
      capture.status = "succeeded";
      capture.errorKind = null;
      capture.data_url = "";
      capture.file = null;
      succeeded += 1;
      onProgress({...progress, phase: "done", completed: succeeded});
    } catch (error) {
      const kind = classifyS7OcrFailure({
        error,
        response: outcome?.response,
        json: outcome?.json || {}
      }) || "provider";
      capture.status = "failed";
      capture.errorKind = kind;
      failures.push({capture, index, kind});
      onFailure({capture, index, kind, error, progress});
      onProgress({...progress, phase: "failed", kind, completed: succeeded});
      if (kind === "auth" || kind === "rate_limit") {
        stopped = true;
        break;
      }
    }
  }

  return {
    attempted,
    succeeded,
    failures,
    stopped,
    remaining: s7OcrCaptureCandidates(captures, {retryFailed: false}).length
  };
}
