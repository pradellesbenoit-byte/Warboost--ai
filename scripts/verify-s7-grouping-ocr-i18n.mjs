import assert from "node:assert/strict";
import fs from "node:fs";
import {
  parseLocalizedNumber,
  parseLocalizedPowerToBillions,
  validateS7GroupingImages,
  extractS7GroupingRowsFromVision,
  mergeS7GroupingDraft,
  finalizeConfirmedS7Grouping,
  runS7GroupingVisionOcr,
  MAX_S7_GROUPING_IMAGES,
  MAX_S7_GROUPING_IMAGES_PER_REQUEST,
  MAX_S7_GROUPING_IMAGE_LENGTH
} from "../lib/season7-grouping-ocr.js";
import {S7_GROUPING_I18N, formatS7GroupingWarning} from "../lib/season7-grouping-i18n.js";
import {parseServerGroupingCapture, compareServerGroup, buildS7DiplomacyBrief} from "../lib/season7-server-grouping.js";
import {createAdviceHandler} from "../api/advice.js";
import {LANGUAGES, translationEntry, dirFor} from "../i18n.js";
import {processS7OcrCaptureQueue} from "../lib/s7-ocr-capture-queue.js";

const NOW = Date.now();
const FRESH_TS = new Date(NOW - 3600 * 1000).toISOString();
const TINY_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const TINY_JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";
const TINY_WEBP = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";

function mockRes() {
  const res = { statusCode: 200, body: null, headers: {} };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (p) => { res.body = p; return res; };
  return res;
}

// 1. Localized numbers & M/B/G unit conversion (missing never becomes 0)
{
  assert.equal(parseLocalizedNumber("40.5"), 40.5);
  assert.equal(parseLocalizedNumber("40,5"), 40.5);
  assert.equal(parseLocalizedNumber("1 250,4"), 1250.4);
  assert.equal(parseLocalizedNumber("1,250.4"), 1250.4);
  assert.equal(parseLocalizedNumber("1.250,4"), 1250.4);
  assert.equal(parseLocalizedNumber(""), null);
  assert.equal(parseLocalizedNumber("0"), null);

  assert.equal(parseLocalizedPowerToBillions("40.5", "B").power_b, 40.5);
  assert.equal(parseLocalizedPowerToBillions("40,5", "G").power_b, 40.5);
  assert.equal(parseLocalizedPowerToBillions("40,5 Mrd").power_b, 40.5);
  assert.equal(parseLocalizedPowerToBillions("40500", "M").power_b, 40.5);
  assert.equal(parseLocalizedPowerToBillions("1 250,5 M").power_b, 1.2505);
  const noUnit = parseLocalizedPowerToBillions("40.5", "");
  assert.equal(noUnit.power_b, null);
  assert.equal(noUnit.unit_unconfirmed, true);
  assert.equal(parseLocalizedPowerToBillions("", "").power_b, null);

  // Text parser supports localized decimals & M->B conversion
  const parsed = parseServerGroupingCapture({
    source: "player_capture",
    metric_kind: "top10_power_b",
    ocr_text: "Serveur 1001 - 40,5 G Rang 1\nServer 1002 - 38500M Rank 2"
  }, { now: NOW });
  assert.equal(parsed.servers.length, 2);
  assert.equal(parsed.servers[0].power, 40.5);
  assert.equal(parsed.servers[1].power, 38.5);
}

// 2. Per-capture image validation (PNG/JPEG/WebP and safe Vercel request size)
{
  assert.equal(MAX_S7_GROUPING_IMAGES,6,"player/server mode can queue six captures");
  assert.equal(MAX_S7_GROUPING_IMAGES_PER_REQUEST,1,"player/server OCR sends one capture per request");
  assert.equal(validateS7GroupingImages({ image_data_urls: [TINY_PNG] }).ok, true);
  assert.equal(validateS7GroupingImages({ image_data_urls: [TINY_PNG,TINY_JPEG] }).error, "image_batch_too_large");
  assert.equal(validateS7GroupingImages({ image_data_urls: [] }).error, "invalid_image_format");
  assert.equal(validateS7GroupingImages({ image_data_url: "data:image/gif;base64,R0lGODlh" }).error, "invalid_image_format");
  assert.equal(validateS7GroupingImages({ image_data_urls: Array(MAX_S7_GROUPING_IMAGES + 1).fill(TINY_PNG) }).error, "image_batch_too_large");
  const huge = `data:image/jpeg;base64,${"A".repeat(MAX_S7_GROUPING_IMAGE_LENGTH + 100)}`;
  assert.equal(validateS7GroupingImages({ image_data_url: huge }).error, "image_too_large");
}

// 3. Vision extraction: no silent metric assumption, preserves original reading, flags unreadable
{
  const res = extractS7GroupingRowsFromVision({
    rows: [
      { server_raw: "#1001", power_raw: "42,5", power_unit_raw: "B", rank_raw: "1", alliance_tag_raw: "[ALL4]", detected_metric: "top10_power_b", uncertain: false, original_text: "#1001 42,5B Rank 1" },
      { server_raw: "1002", power_raw: "39.1", power_unit_raw: "B", rank_raw: "2", alliance_tag_raw: null, detected_metric: "unknown", uncertain: false, original_text: "1002 39.1B" },
      { server_raw: "1003", power_raw: "95.0", power_unit_raw: "B", rank_raw: null, alliance_tag_raw: null, detected_metric: "server_power_b", uncertain: false, original_text: "1003 95.0B Server" },
      { server_raw: "1004", power_raw: null, power_unit_raw: null, rank_raw: null, alliance_tag_raw: null, detected_metric: "unknown", uncertain: true, original_text: "1004 ???" }
    ]
  }, { selectedMetric: "top10_power_b", now: NOW });

  assert.equal(res.rows.length, 4);
  assert.equal(res.rows[0].metric_kind, "top10_power_b");
  assert.equal(res.rows[0].alliance_tag, "ALL4");
  assert.equal(res.rows[0].original_reading.power_raw, "42,5");

  // Row 2: metric unknown -> MUST NOT silently assume top10_power_b
  assert.equal(res.rows[1].metric_kind, "unknown");
  assert.equal(res.rows[1].metric_needs_confirm, true);
  assert.ok(res.ocr_warnings.includes("server_1002_metric_unconfirmed"));

  // Row 3: screenshot showed server_power_b while selectedMetric was top10_power_b -> mismatch flagged
  assert.equal(res.rows[2].metric_kind, "server_power_b");
  assert.equal(res.rows[2].metric_mismatch, true);
  assert.ok(res.ocr_warnings.includes("server_1003_metric_mismatch"));

  // Row 4: unreadable -> power stays null (never 0)
  assert.equal(res.rows[3].power, null);
  assert.equal(res.rows[3].rank, null);
  assert.equal(res.rows[3].needs_manual_review, true);
  assert.ok(res.ocr_warnings.includes("server_1004_partial_ocr"));
}

// 4. Multi-capture merge: 4+4=8, deduplication, conflict detection, >8 never truncated, finalize feeds comparator
{
  const cap1 = [1001, 1002, 1003, 1004].map((s, i) => ({
    server: String(s), power: 40 - i, rank: i + 1, metric_kind: "top10_power_b", observed_at: FRESH_TS, source: "player_capture"
  }));
  const cap2 = [1005, 1006, 1007, 1008].map((s, i) => ({
    server: String(s), power: 36 - i, rank: i + 5, metric_kind: "top10_power_b", observed_at: FRESH_TS, source: "player_capture"
  }));

  const step1 = mergeS7GroupingDraft([], cap1, { now: NOW });
  assert.equal(step1.count, 4);
  assert.ok(step1.ocr_warnings.includes("expected_8_servers_found_4"));

  const step2 = mergeS7GroupingDraft(step1.servers, cap2, { now: NOW });
  assert.equal(step2.count, 8);
  assert.equal(step2.over_eight_limit, false);

  // Conflict on server 1001 -> existing reliable row preserved, conflict flagged
  const conflictMerge = mergeS7GroupingDraft(step2.servers, [
    { server: "1001", power: 25.0, rank: 8, metric_kind: "top10_power_b", observed_at: FRESH_TS }
  ], { now: NOW });
  assert.equal(conflictMerge.count, 8);
  const srv1001 = conflictMerge.servers.find((r) => r.server === "1001");
  assert.equal(srv1001.power, 40, "existing reliable value must be preserved");
  assert.equal(srv1001.has_conflict, true);
  assert.ok(conflictMerge.ocr_warnings.includes("conflict_server_1001"));

  // >8 servers -> never silently truncated AND save MUST be refused while >8 remain selected
  const overMerge = mergeS7GroupingDraft(step2.servers, [
    { server: "1009", power: 20, rank: 9, metric_kind: "top10_power_b", observed_at: FRESH_TS },
    { server: "1010", power: 19, rank: 10, metric_kind: "top10_power_b", observed_at: FRESH_TS }
  ], { now: NOW });
  assert.equal(overMerge.count, 10, "must not silently truncate >8 servers");
  assert.equal(overMerge.over_eight_limit, true);
  assert.ok(overMerge.ocr_warnings.includes("more_than_8_servers_detected_10"));

  const refusedOver8 = finalizeConfirmedS7Grouping(overMerge.servers, { now: NOW });
  assert.equal(refusedOver8.ok, false, "save must be refused when >8 servers remain selected");
  assert.equal(refusedOver8.error, "too_many_servers_selected");
  assert.equal(refusedOver8.selected_count, 10);
  assert.equal(refusedOver8.servers.length, 10, "all 10 staging rows must be preserved without truncation");
  assert.ok(refusedOver8.ocr_warnings.includes("more_than_8_servers_detected_10"));

  // Unresolved conflict or unconfirmed unknown metric MUST also block save until explicitly confirmed
  const refusedConflict = finalizeConfirmedS7Grouping(conflictMerge.servers, { now: NOW });
  assert.equal(refusedConflict.ok, false, "unresolved conflict must require explicit confirmation");
  assert.equal(refusedConflict.error, "unresolved_review_items");
  assert.deepEqual(refusedConflict.unresolved_conflicts, ["1001"]);
  assert.equal(refusedConflict.servers.length, 8, "existing rows must remain preserved");

  const unknownMetricRows = step2.servers.map((r) => r.server === "1002" ? { ...r, metric_kind: "unknown", metric_needs_confirm: true } : r);
  const refusedUnknownMetric = finalizeConfirmedS7Grouping(unknownMetricRows, { now: NOW });
  assert.equal(refusedUnknownMetric.ok, false, "unknown metric must require explicit confirmation");
  assert.equal(refusedUnknownMetric.error, "unresolved_review_items");
  assert.deepEqual(refusedUnknownMetric.unresolved_metrics, ["1002"]);

  // R4/R5 unchecks 1009 & 1010 and confirms exact 8 -> succeeds & feeds compareServerGroup & buildS7DiplomacyBrief
  overMerge.servers.forEach((r) => { if (r.server === "1009" || r.server === "1010") r.selected = false; });
  const confirmed = finalizeConfirmedS7Grouping(overMerge.servers, { now: NOW });
  assert.equal(confirmed.ok, true);
  assert.equal(confirmed.servers.length, 8);
  const comp = compareServerGroup(confirmed, { own_server: "1004", own_alliance: "ALL4", now: NOW });
  assert.equal(comp.homogeneous_metrics, true);
  const brief = buildS7DiplomacyBrief(confirmed, { own_server: "1004", own_alliance: "ALL4", locale: "fr", canonicalRoleVerified: true, now: NOW });
  assert.equal(brief.ok, true);
  assert.equal(brief.server_count, 8);

  // Each selected Top-10 capture is an independent request; a third-image failure
  // does not erase successful captures or replace previously confirmed rows.
  const oldModeCaptures=Array.from({length:6},(_,index)=>({
    capture_index:index+1,status:"pending",attempts:0,retryable:true,data_url:`private-top-${index+1}`
  }));
  let topThirdFailed=false;
  let oldModeStaging=step2.servers;
  let oldModeCalls=0;
  const mergeOldMode=({json})=>{
    const merged=mergeS7GroupingDraft(oldModeStaging,json.rows,{now:NOW});
    oldModeStaging=merged.servers;
  };
  const oldModeFirst=await processS7OcrCaptureQueue(oldModeCaptures,{
    request:async(capture)=>{
      oldModeCalls+=1;
      if(capture.capture_index===3&&!topThirdFailed){topThirdFailed=true;throw new TypeError("network")}
      const row=capture.capture_index===1
        ?{server:"1001",power:12,rank:2,metric_kind:"top10_power_b",observed_at:FRESH_TS}
        :{server:String(2000+capture.capture_index),power:30-capture.capture_index,rank:capture.capture_index,metric_kind:"top10_power_b",observed_at:FRESH_TS};
      return {response:{ok:true,status:200},json:{ok:true,rows:[row]}};
    },
    onSuccess:mergeOldMode
  });
  assert.equal(oldModeFirst.succeeded,5);
  assert.equal(oldModeFirst.failures[0].capture.capture_index,3);
  assert.equal(oldModeStaging.find(row=>row.server==="1001").power,40,"existing Top-10 value is preserved during progressive merge");
  assert.equal(oldModeStaging.find(row=>row.server==="1001").has_conflict,true,"conflicting old-mode OCR stays marked for review");
  assert.equal(oldModeCaptures[2].data_url,"private-top-3","failed player capture remains available for retry");
  const oldModeRetry=await processS7OcrCaptureQueue(oldModeCaptures,{
    retryFailed:true,
    request:async(capture)=>{
      oldModeCalls+=1;
      return {response:{ok:true,status:200},json:{ok:true,rows:[{server:String(2000+capture.capture_index),power:30-capture.capture_index,rank:capture.capture_index,metric_kind:"top10_power_b",observed_at:FRESH_TS}]}};
    },
    onSuccess:mergeOldMode
  });
  assert.equal(oldModeRetry.attempted,1,"player retry sends only its failed screenshot");
  assert.equal(oldModeCalls,7,"six captures plus one failed-capture retry");
  assert.equal(oldModeStaging.filter(row=>row.server==="1001").length,1,"player merge does not duplicate an existing server");
  assert.equal(oldModeStaging.find(row=>row.server==="1001").power,40,"retry still preserves the confirmed existing value");
}

// 5. Server endpoint api/advice.js?action=s7_grouping_ocr (FREE R4/R5, cross-alliance blocked, R3 blocked, errors safe, PRO untouched)
{
  const makeServices = (role = "R5") => ({
    configured: () => true,
    getProfile: async () => ({ state: { player: { name: "LeaderOne", server_id: "1001" }, alliance: { tag: "SYN4" } } }),
    getAllianceMembership: async () => ({ player_id: "u1", alliance_id: "alliance-syn-1", role, updated_at: FRESH_TS }),
    getAllianceRoster: async () => ({
      membership: { player_id: "u1", alliance_id: "alliance-syn-1", role, updated_at: FRESH_TS },
      alliance: {
        id: "alliance-syn-1", tag: "SYN4", name: "Synthetic Four", server_id: "1001",
        owner_player_id: role === "R5" ? "u1" : "other-owner",
        roster: [{ player_id: "u1", name: "LeaderOne", role, server_id: "1001", alliance_tag: "SYN4", warboost_linked: true, identity_basis: "lastwar_nickname_server_alliance" }]
      }
    })
  });

  // 5a. Verified R4/R5 allowed WITHOUT pro:true (free scan policy!)
  let authOptsSeen = null;
  const handlerOk = createAdviceHandler({
    authenticate: async (_req, opts) => { authOptsSeen = opts; return { user: { id: "u1" } }; },
    allianceServices: makeServices("R4"),
    s7GroupingOcr: async () => ({
      rows: [{ server: "1001", power: 40.5, rank: 1, metric_kind: "top10_power_b", observed_at: FRESH_TS }],
      ocr_warnings: [], needs_manual_review: false
    })
  });
  const resOk = mockRes();
  await handlerOk({
    method: "POST", query: { action: "s7_grouping_ocr" },
    body: { image_data_urls: [TINY_PNG], metric_kind: "top10_power_b", alliance_id: "alliance-syn-1", alliance_tag: "SYN4" }
  }, resOk);
  assert.equal(resOk.statusCode, 200);
  assert.equal(resOk.body.ok, true);
  assert.equal(authOptsSeen?.pro, undefined, "s7_grouping_ocr must NOT add a PRO paywall");
  assert.equal(authOptsSeen?.consent, true);

  const resMulti = mockRes();
  await handlerOk({
    method: "POST", query: { action: "s7_grouping_ocr" },
    body: { image_data_urls: [TINY_PNG,TINY_JPEG], metric_kind: "top10_power_b" }
  }, resMulti);
  assert.equal(resMulti.statusCode, 413, "player-mode API rejects multi-image request bodies");
  assert.equal(resMulti.body.error, "image_batch_too_large");

  // 5b. Cross-alliance rejected -> 403
  const resCross = mockRes();
  await handlerOk({
    method: "POST", query: { action: "s7_grouping_ocr" },
    body: { image_data_urls: [TINY_PNG], alliance_id: "other-alliance-999" }
  }, resCross);
  assert.equal(resCross.statusCode, 403);
  assert.equal(resCross.body.error, "alliance_scope_mismatch");

  // 5c. R3 rejected -> 403
  const handlerR3 = createAdviceHandler({
    authenticate: async () => ({ user: { id: "u1" } }),
    allianceServices: makeServices("R3")
  });
  const resR3 = mockRes();
  await handlerR3({ method: "POST", query: { action: "s7_grouping_ocr" }, body: { image_data_urls: [TINY_PNG] } }, resR3);
  assert.equal(resR3.statusCode, 403);
  assert.equal(resR3.body.error, "alliance_manager_role_required");

  // 5d. Vision timeout error handled cleanly without exposing secrets
  const handlerTimeout = createAdviceHandler({
    authenticate: async () => ({ user: { id: "u1" } }),
    allianceServices: makeServices("R5"),
    s7GroupingOcr: async () => { const e = new Error("timeout"); e.status = 504; e.code = "VISION_TIMEOUT"; throw e; }
  });
  const resTime = mockRes();
  await handlerTimeout({ method: "POST", query: { action: "s7_grouping_ocr" }, body: { image_data_urls: [TINY_PNG] } }, resTime);
  assert.equal(resTime.statusCode, 504);
  assert.equal(resTime.body.error, "VISION_TIMEOUT");

  // 5e. runS7GroupingVisionOcr missing key fails cleanly with SCAN_NOT_CONFIGURED
  await assert.rejects(
    () => runS7GroupingVisionOcr({ images: [TINY_PNG], apiKey: "" }),
    (err) => err?.code === "SCAN_NOT_CONFIGURED" && err?.status === 503
  );
}

// 6. All 22 languages (+ en-US) & RTL (ar) + zero raw snake_case warnings
{
  const localeCodes = LANGUAGES.map((l) => typeof l === "string" ? l : (l?.code || l?.id || l?.[0])).filter((c) => c && c !== "auto");
  assert.ok(localeCodes.length >= 22);
  assert.equal(dirFor("ar"), "rtl");

  const uiKeys = Object.keys(S7_GROUPING_I18N["en-GB"]);
  for (const loc of localeCodes) {
    for (const key of uiKeys) {
      const entry = translationEntry(loc, key);
      assert.notEqual(entry.status, "missing", `Missing ${key} for ${loc}`);
      assert.ok(entry.text && entry.text.trim().length > 0, `Empty ${key} for ${loc}`);
      if (loc === "fr") {
        assert.notEqual(entry.text, S7_GROUPING_I18N["en-GB"][key], `French fallback to English on ${key}`);
      }
    }
    const sampleWarnings = [
      "expected_8_servers_found_4",
      "more_than_8_servers_detected_10",
      "line_2_unreadable_ocr",
      "duplicate_server_1001",
      "conflict_server_1002",
      "server_1003_partial_ocr",
      "server_1004_metric_unconfirmed",
      "server_1005_metric_mismatch",
      "heterogeneous_or_unknown_power_metrics",
      "stale_data_server_1006"
    ];
    for (const code of sampleWarnings) {
      const text = formatS7GroupingWarning(code, loc);
      assert.ok(text.length > 5, `Empty warning for ${code} in ${loc}`);
      assert.equal(text.includes("_"), false, `Raw internal code leaked for ${code} in ${loc}: ${text}`);
    }
  }
  const esMetricWarn = formatS7GroupingWarning("server_1004_metric_unconfirmed", "es");
  assert.ok(esMetricWarn.includes("la captura"), `Spanish warning must use 'la captura', got: ${esMetricWarn}`);
  assert.equal(esMetricWarn.includes("la capture"), false, "Spanish typo 'la capture' must be fixed");
}

// 7. UI checks, save-refusal guard & Vercel 12-function Hobby limit
{
  const appJs = fs.readFileSync("app.js", "utf8");
  assert.ok(appJs.includes('if(!finalized.ok){'), "app.js must refuse saving when finalizeConfirmedS7Grouping returns ok:false");
  assert.ok(appJs.includes('too_many_servers_selected'), "app.js must display localized over-8 notice on refused save");
  const html = fs.readFileSync("index.html", "utf8");
  assert.ok(html.includes('<option value="" selected>Choisir un classement…</option>'),"S7 mode requires an explicit choice");
  assert.ok(html.includes('id="s7GroupingModeHelp"'),"mode help separates player and alliance rankings");
  assert.ok(html.includes('id="s7GroupingUploadBtn"'));
  assert.ok(html.includes('id="s7GroupingFiles" type="file" accept="image/png,image/jpeg,image/webp" multiple'));
  assert.ok(html.includes('id="s7GroupingAnalyzeBtn"'));
  assert.ok(html.includes('id="s7GroupingRetryFailedBtn"'),"player mode retries only failed screenshots");
  assert.ok(html.includes('id="s7AllianceRankingRetryFailedBtn"'),"alliance mode retries only failed screenshots");
  assert.ok(html.includes('id="s7GroupingReviewList"'));
  assert.ok(html.includes('id="s7GroupingConfirmBtn"'));
  assert.ok(appJs.includes("image_data_urls:[capture.data_url]"),"frontend sends one capture per request");
  assert.ok(appJs.includes("s7OcrCaptureCandidates(captures,{retryFailed})"),"retry path selects only failed captures");
  assert.ok(appJs.includes('s7AllianceText("progressCapture"'),"S7 shows per-capture progress");
  assert.equal(html.includes('placeholder="Server"'), false, "Hardcoded English placeholder Server removed");
  assert.equal(html.includes('placeholder="Power B"'), false, "Hardcoded English placeholder Power B removed");
  assert.equal(html.includes('placeholder="Rank"'), false, "Hardcoded English placeholder Rank removed");

  const apiFiles = fs.readdirSync("api").filter((f) => f.endsWith(".js") && !f.startsWith("_"));
  assert.equal(apiFiles.length, 12, `Vercel Hobby limit: expected 12 API functions, found ${apiFiles.length}`);
}

console.log("PASS verify-s7-grouping-ocr-i18n (all 7 suites, 22 locales + en-US, RTL, 12 API functions)");
