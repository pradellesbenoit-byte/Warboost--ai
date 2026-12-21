import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createAdviceHandler} from "../api/advice.js";
import {FIXTURE} from "./fixtures/s7-alliance-ranking-summary.fixture.mjs";
import {
  appendS7AllianceRankingSnapshot,
  analyzeS7AllianceRankingSnapshot,
  calculateS7AllianceGrouping,
  compareS7AllianceRankingSnapshots,
  confirmS7AllianceRankingRow,
  createS7AllianceRankingSnapshot,
  mergeS7AllianceRankingRows,
  normalizeS7GroupingState,
  parseS7AlliancePower
} from "../lib/season7-alliance-ranking.js";
import {mergeNewest, normalizeState} from "../lib/normalize.js";
import {
  extractS7AllianceRankingRowsFromVision,
  MAX_S7_ALLIANCE_RANKING_IMAGES,
  MAX_S7_ALLIANCE_RANKING_IMAGES_PER_REQUEST,
  runS7AllianceRankingVisionOcr,
  validateS7AllianceRankingImages
} from "../lib/season7-alliance-ranking-ocr.js";
import {
  MAX_S7_OCR_CAPTURE_ATTEMPTS,
  classifyS7OcrFailure,
  processS7OcrCaptureQueue,
  s7OcrCaptureCandidates
} from "../lib/s7-ocr-capture-queue.js";
import {
  S7_ALLIANCE_RANKING_KEYS,
  S7_ALLIANCE_RANKING_LOCALE_AUDIT,
  s7AllianceRankingLocales,
  s7AllianceRankingText
} from "../lib/season7-alliance-ranking-i18n.js";

const equal = (actual, expected, label) => assert.equal(actual, expected, label);
const trueEnough = (condition, label) => assert.ok(condition, label);
const responseMock = () => ({
  statusCode:200,body:null,headers:{},
  setHeader(name,value){this.headers[name]=value;return this},
  status(code){this.statusCode=code;return this},
  json(body){this.body=body;return this}
});

equal(FIXTURE.rows.length, 79, "fixture has 79 expected rank slots");
equal(FIXTURE.rows.filter((row) => row.confirmed).length, 77, "fixture has 77 confirmed values");
equal(FIXTURE.rows.filter((row) => row.server === "884").length, 9, "#884 is Top 9 only");
equal(FIXTURE.rows.filter((row) => row.server === "884" && row.confirmed).length, 7, "#884 has seven confirmed values");
equal(FIXTURE.rows.filter((row) => row.server === "884" && row.rank === 10).length, 0, "#884 has no rank 10");
equal(FIXTURE.rows.filter((row) => row.server === "884" && row.alliance_tag === "ALL4").length, 1, "ALL4 is not duplicated in the fixture");

const expectedRows = FIXTURE.servers;
const snapshot = createS7AllianceRankingSnapshot({
  rows: FIXTURE.rows,
  serverSpecs: expectedRows,
  capturedAt: FIXTURE.captured_at,
  id: "fixture-snapshot"
});
const analysis = analyzeS7AllianceRankingSnapshot(snapshot, {ownServer: "884", ownAllianceTag: "ALL4"});
const byServer = (server) => analysis.servers.find((row) => row.server === server);

equal(byServer("864").known_sum, 232154340648, "#864 exact total");
equal(byServer("864").complete, true, "#864 complete total");
equal(byServer("884").known_sum, 96531128534, "#884 exact confirmed sum");
trueEnough(!JSON.stringify(snapshot).includes("data:image"),"saved ranking snapshot excludes screenshot payloads");
equal(byServer("884").expected_rows, 9, "#884 expected rank count");
equal(byServer("884").confirmed_count, 7, "#884 confirmed count");
equal(byServer("884").tiers["9"].complete, false, "#884 Top 9 remains partial");
equal(Object.hasOwn(byServer("884").tiers, "10"), false, "#884 does not produce Top 10");
equal(analysis.own_alliance.rank, 2, "own alliance rank is matched by exact tag");
equal(parseS7AlliancePower("23.507821272B"), 23507821272, "billions convert to exact integer");
equal(parseS7AlliancePower("23,507.821272M"), 23507821272, "millions convert to exact integer");
equal(parseS7AlliancePower("23,507,821,272"), 23507821272, "group separators preserve integer value");
equal(parseS7AlliancePower("hidden"), null, "unreadable power stays unknown");

const directTotals = Object.fromEntries(Object.entries({
  "864": [37052366966,31928455206,31163588159,25649919377,25219734960,24003128107,21163038422,14417426651,11652073720,9904609080],
  "884": [23507821272,23101441320,22445689370,14951401515,5546588556,4837374393,2140812108]
}).map(([server, values]) => [server, values.reduce((sum, value) => sum + value, 0)]));
equal(directTotals["864"], byServer("864").known_sum, "independent #864 sum agrees");
equal(directTotals["884"], byServer("884").known_sum, "independent #884 sum agrees");

const confirmedAll4 = FIXTURE.rows.find((row) => row.server === "884" && row.alliance_tag === "ALL4");
const duplicate = mergeS7AllianceRankingRows([confirmedAll4], [{...confirmedAll4}]);
equal(duplicate.rows.length, 1, "same alliance/rank/power deduplicates");
equal(duplicate.rows[0].confirmed, true, "deduplication preserves confirmed value");
const conflict = mergeS7AllianceRankingRows([confirmedAll4], [{...confirmedAll4, power: confirmedAll4.power + 1}]);
equal(conflict.rows.length, 1, "conflict does not create a second authoritative row");
equal(conflict.rows[0].power, confirmedAll4.power, "conflict does not overwrite saved power");
equal(conflict.rows[0].confirmed, false, "conflict requires renewed confirmation");
equal(conflict.rows[0].conflicts.length, 1, "conflicting value is retained for review");
equal(confirmS7AllianceRankingRow(conflict.rows[0]).error,"alliance_row_conflict_unresolved","conflict cannot be confirmed without explicit resolution");
equal(confirmS7AllianceRankingRow(conflict.rows[0],{resolveConflict:true}).row.confirmed,true,"manual resolution allows explicit reconfirmation");
equal(confirmS7AllianceRankingRow(conflict.rows[0],{resolveConflict:true}).row.conflicts.length,1,"resolved conflict history remains recorded");
const separateAlliance = mergeS7AllianceRankingRows([confirmedAll4], [{
  ...confirmedAll4, alliance_tag: "DIFF", alliance_name: "別の同盟", power: 20000000000
}]);
equal(separateAlliance.rows.length, 2, "different alliance at same rank is preserved");
trueEnough(separateAlliance.rows.some((row) => row.alliance_name === "別の同盟"), "Unicode alliance name survives merge");
const unidentifiedRows = mergeS7AllianceRankingRows([], [
  {...confirmedAll4, alliance_tag: null, alliance_name: null, power: 20000000000},
  {...confirmedAll4, alliance_tag: null, alliance_name: null, power: 19000000000}
]);
equal(unidentifiedRows.rows.length, 2, "unknown identities at one rank are not collapsed");
const identicalUnknowns=mergeS7AllianceRankingRows([],[
  {...confirmedAll4,alliance_tag:null,alliance_name:null},
  {...confirmedAll4,alliance_tag:null,alliance_name:null}
]);
equal(identicalUnknowns.rows.length,2,"unidentified rows are kept separate instead of risking data loss");

const duplicateCaptureRows = extractS7AllianceRankingRowsFromVision({
  rows: [
    {capture_index:1,server_raw:null,rank_raw:"2",alliance_tag_raw:"ALL4",alliance_name_raw:"ALL FOR 1",power_raw:"23.507821272",power_unit_raw:"B",uncertain:false,original_text:"ALL4"},
    {capture_index:1,server_raw:"864",rank_raw:"1",alliance_tag_raw:"X",alliance_name_raw:"X",power_raw:"3",power_unit_raw:"B",uncertain:true,original_text:"covered"}
  ]
}, {captureServers:[{server:"884",expected_rows:9}],now:Date.parse(FIXTURE.captured_at)});
equal(duplicateCaptureRows.rows[0].server, "884", "manual capture mapping supplies hidden server");
equal(duplicateCaptureRows.rows[0].server_confirmation, "manual", "manual server assignment is explicit");
equal(duplicateCaptureRows.rows[0].confirmed, false, "OCR results always wait for manual review");
equal(duplicateCaptureRows.rows[1].server, null, "mismatched server is not silently assigned");
trueEnough(duplicateCaptureRows.warnings.some((warning) => warning.includes("server_mismatch")), "server mismatch produces warning");

const oneImage = "data:image/png;base64,AQID";
equal(MAX_S7_ALLIANCE_RANKING_IMAGES,8,"alliance mode can queue eight images client-side");
equal(MAX_S7_ALLIANCE_RANKING_IMAGES_PER_REQUEST,1,"server accepts one image per OCR request");
equal(validateS7AllianceRankingImages({image_data_urls:[oneImage]}).ok, true, "single screenshot request accepted");
equal(validateS7AllianceRankingImages({image_data_urls:Array(2).fill(oneImage)}).error, "image_batch_too_large", "multiple images per request rejected");
equal(validateS7AllianceRankingImages({image_data_urls:["data:image/gif;base64,AQID"]}).error, "invalid_image_format", "unsupported image format rejected");
const tooLarge = "data:image/png;base64," + "A".repeat(3_800_000);
equal(validateS7AllianceRankingImages({image_data_urls:[tooLarge]}).error, "image_too_large", "aggregate image payload limit enforced");

let mockRequestBody = null;
const mockOcr = await runS7AllianceRankingVisionOcr({
  images:[oneImage],
  captureServers:[{server:"884",expected_rows:9}],
  apiKey:"mock-key",
  model:"mock-vision",
  now:Date.parse(FIXTURE.captured_at),
  fetchImpl:async(_url,options)=>{
    mockRequestBody=JSON.parse(options.body);
    return {
      ok:true,
      status:200,
      json:async()=>({output_text:JSON.stringify({rows:[{
        capture_index:1,server_raw:null,rank_raw:"2",alliance_tag_raw:"ALL4",
        alliance_name_raw:"联盟名",power_raw:"23.507821272",power_unit_raw:"B",
        uncertain:false,original_text:"ALL4 联盟名 23.507821272B"
      }]})})
    };
  }
});
equal(mockRequestBody.input[0].content.filter((item)=>item.type==="input_image").length, 1, "mock provider receives screenshot content");
equal(mockOcr.rows[0].alliance_name, "联盟名", "OCR parser preserves non-Latin name");
equal(mockOcr.rows[0].power, 23507821272, "mock OCR output parses exact power");
equal(mockOcr.rows[0].confirmed, false, "mock OCR output is not auto-saved");

const nextSnapshot=createS7AllianceRankingSnapshot({
  rows:FIXTURE.rows.map((row)=>row.server==="864"&&row.rank===1?{...row,power:row.power+10}:row),
  serverSpecs:expectedRows,
  capturedAt:"2026-12-22T12:00:00.000Z",
  id:"fixture-snapshot-next"
});
const appended=appendS7AllianceRankingSnapshot([snapshot],nextSnapshot);
equal(appended.ok,true,"second dated snapshot appends without overwriting first");
equal(appended.snapshots.length,2,"history keeps both snapshots");
equal(compareS7AllianceRankingSnapshots(nextSnapshot,snapshot).changes[0].delta,10,"snapshot comparison reports exact delta");
equal(appendS7AllianceRankingSnapshot(Array(40).fill(snapshot),nextSnapshot).error,"alliance_snapshot_history_full","history limit fails explicitly");
equal(calculateS7AllianceGrouping(analysis.servers).reason,"grouping_rules_not_confirmed","no 4+4 candidate before rules confirmation");
equal(calculateS7AllianceGrouping(analysis.servers,{rulesConfirmed:true}).available,true,"4+4 candidate needs explicit rule confirmation");

const privateState=normalizeState({player_id:"test-owner",season_grouping:{servers:[{server:"864",rank:1,power:123,alliance_tag:"TEST"}],alliance_rankings:{snapshots:[snapshot],rules_confirmed:true}}});
equal(privateState.season_grouping.servers[0].power,123,"existing Top 10 data survives profile normalization");
equal(privateState.season_grouping.alliance_rankings.snapshots[0].id,"fixture-snapshot","alliance ranking snapshot survives normalization");
const mergedPrivate=mergeNewest(privateState,{player_id:"test-owner",season_grouping:{alliance_rankings:{snapshots:[nextSnapshot],rules_confirmed:true}}});
equal(mergedPrivate.season_grouping.servers[0].power,123,"missing legacy rows are preserved during merge");
equal(mergedPrivate.season_grouping.alliance_rankings.snapshots.length,2,"private history appends across profile merge");
equal(normalizeS7GroupingState({alliance_rankings:{snapshots:[snapshot]}}).alliance_rankings.snapshots.length,1,"private S7 grouping state normalizes");

const locales=s7AllianceRankingLocales();
equal(locales.length,22,"all 22 current locales have new UI strings");
for(const locale of locales){
  equal(S7_ALLIANCE_RANKING_LOCALE_AUDIT[locale].missing.length,0,`${locale} has no missing keys`);
  equal(S7_ALLIANCE_RANKING_LOCALE_AUDIT[locale].empty.length,0,`${locale} has no empty strings`);
  for(const key of S7_ALLIANCE_RANKING_KEYS)trueEnough(s7AllianceRankingText(locale,key)!==key,`${locale} translates ${key}`);
}
trueEnough(s7AllianceRankingText("es","captureServer").includes("captura"),"Spanish uses captura");
trueEnough(locales.includes("ar"),"Arabic/RTL locale strings exist");
trueEnough(S7_ALLIANCE_RANKING_KEYS.length>=35,"alerts and review states are translated");

const apiAdvice=await readFile(new URL("../api/advice.js",import.meta.url),"utf8");
const apiState=await readFile(new URL("../api/state.js",import.meta.url),"utf8");
const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
trueEnough(apiAdvice.includes('action==="s7_alliance_ranking_ocr"'),"separate alliance OCR action exists");
trueEnough(apiAdvice.includes("resolveAuthorizedAllianceAdviceContext(rankingUser?.id"),"OCR action verifies canonical server-side alliance access");
trueEnough(apiState.includes("allianceRankingChanged&&!incoming?.alliance?.management_verified"),"profile writes protect changed rankings behind verified manager scope");
trueEnough(!/authenticate\(req,\{consent:true,pro:true\}\).*s7_alliance_ranking_ocr/s.test(apiAdvice),"OCR route does not require PRO");
trueEnough(html.includes('id="s7GroupingMode"')&&html.includes('id="s7AllianceRankingFiles"'),"separate UI mode and multi-image input exist");
trueEnough(app.includes('alliance_rankings:{...currentRankings,snapshots:appended.snapshots'),"UI saves dated private snapshots by append");
trueEnough(app.includes("row.has_conflict"),"conflicted rows are not confirmable");
trueEnough(app.includes("row.server_confirmed"),"server assignment requires confirmation");

const servicesForRole=(role="R4")=>({
  configured:()=>true,
  getProfile:async()=>({state:{player:{name:"LeaderOne",server_id:"1001"},alliance:{tag:"SYN4"}}}),
  getAllianceMembership:async()=>({player_id:"u1",alliance_id:"alliance-syn-1",role,updated_at:FIXTURE.captured_at}),
  getAllianceRoster:async()=>({
    membership:{player_id:"u1",alliance_id:"alliance-syn-1",role,updated_at:FIXTURE.captured_at},
    alliance:{id:"alliance-syn-1",tag:"SYN4",name:"Synthetic Four",server_id:"1001",
      owner_player_id:role==="R5"?"u1":"other-owner",
      roster:[{player_id:"u1",name:"LeaderOne",role,server_id:"1001",alliance_tag:"SYN4",warboost_linked:true,identity_basis:"lastwar_nickname_server_alliance"}]}
  })
});
let authOptions=null,ocrBatchCount=0;
const apiLogs=[];
const apiHandler=createAdviceHandler({
  authenticate:async(_req,options)=>{authOptions=options;return {user:{id:"u1"}}},
  allianceServices:servicesForRole("R4"),
  ocrLogger:{info:(...args)=>apiLogs.push(args)},
  s7AllianceRankingOcr:async({images,captureServers})=>{
    ocrBatchCount=images.length;
    equal(captureServers[0].server,"884","single request keeps the manually confirmed #884 hint");
    equal(captureServers[0].expected_rows,9,"single request keeps the selected Top 9 hint");
    return {rows:duplicateCaptureRows.rows,warnings:duplicateCaptureRows.warnings};
  }
});
const batchResponse=responseMock();
await apiHandler({
  method:"POST",query:{action:"s7_alliance_ranking_ocr"},
  body:{
    image_data_urls:[oneImage],capture_index:8,
    capture_servers:[{server:"884",expected_rows:9}],
    alliance_id:"alliance-syn-1",alliance_tag:"SYN4"
  }
},batchResponse);
equal(batchResponse.statusCode,200,"verified R4 may run a single-image alliance OCR request");
equal(ocrBatchCount,1,"one screenshot reaches Vision per request");
equal(authOptions.pro,undefined,"alliance ranking OCR is free and has no PRO auth flag");
equal(batchResponse.headers["Cache-Control"],"no-store","OCR response is not cached");
const serializedApiLogs=apiLogs.map(([label,record])=>`${label} ${record}`).join("\n");
trueEnough(apiLogs.some(([,record])=>JSON.parse(record).capture_index===8),"logs include the safe capture ordinal");
for(const privateValue of ["alliance-syn-1","SYN4","LeaderOne",oneImage,"ALL4"])
  equal(serializedApiLogs.includes(privateValue),false,`S7 logs exclude private value ${privateValue}`);
const crossedResponse=responseMock();
await apiHandler({method:"POST",query:{action:"s7_alliance_ranking_ocr"},body:{image_data_urls:[oneImage],alliance_id:"other"}},crossedResponse);
equal(crossedResponse.statusCode,403,"cross-alliance OCR scope is denied");
const invalidImageResponse=responseMock();
await apiHandler({method:"POST",query:{action:"s7_alliance_ranking_ocr"},body:{image_data_urls:["data:image/gif;base64,AQID"]}},invalidImageResponse);
equal(invalidImageResponse.statusCode,400,"unsupported format fails before OCR provider");
const tooManyImagesResponse=responseMock();
await apiHandler({method:"POST",query:{action:"s7_alliance_ranking_ocr"},body:{image_data_urls:Array(9).fill(oneImage)}},tooManyImagesResponse);
equal(tooManyImagesResponse.statusCode,413,"more than one screenshot per request is rejected");
const timeoutHandler=createAdviceHandler({
  authenticate:async()=>({user:{id:"u1"}}),allianceServices:servicesForRole("R5"),
  s7AllianceRankingOcr:async()=>{const error=new Error("private upstream details");error.status=504;error.code="VISION_TIMEOUT";throw error}
});
const timeoutResponse=responseMock();
await timeoutHandler({method:"POST",query:{action:"s7_alliance_ranking_ocr"},body:{image_data_urls:[oneImage]}},timeoutResponse);
equal(timeoutResponse.statusCode,504,"Vision timeout is surfaced as a retryable service error");
equal(timeoutResponse.body.error,"VISION_TIMEOUT","upstream error body does not leak exception message");
const r3Handler=createAdviceHandler({authenticate:async()=>({user:{id:"u1"}}),allianceServices:servicesForRole("R3")});
const r3Response=responseMock();
await r3Handler({method:"POST",query:{action:"s7_alliance_ranking_ocr"},body:{image_data_urls:[oneImage]}},r3Response);
equal(r3Response.statusCode,403,"R3 cannot run alliance OCR");

const queueCaptures=FIXTURE.servers.map((spec,index)=>({
  capture_index:index+1,status:"pending",attempts:0,retryable:true,data_url:`private-image-${index+1}`,
  server:spec.server,server_confirmed:true,expected_rows:spec.expected_rows
}));
let thirdCaptureAttempts=0;
const queueRows=[];
const progress=[];
const queueRequestCalls=[];
let activeRequests=0,maxActiveRequests=0;
const onQueueSuccess=({json},capture)=>queueRows.push(...json.rows.map(row=>({...row,capture_index:capture.capture_index})));
const initialQueue=await processS7OcrCaptureQueue(queueCaptures,{
  request:async(capture,index)=>{
    activeRequests+=1;maxActiveRequests=Math.max(maxActiveRequests,activeRequests);
    try{
      queueRequestCalls.push(capture.capture_index);
      equal(index+1,capture.capture_index,"queue index stays aligned to selected image ordinal");
      equal(queueCaptures.length,8,"all eight selected captures remain visible in the queue");
      equal(capture.expected_rows,capture.server==="884"?9:10,"per-capture Top 9 hint remains attached");
      if(capture.capture_index===8)equal(capture.server,"884","eighth image stays mapped to #884");
      await Promise.resolve();
      if(capture.capture_index===3&&thirdCaptureAttempts++===0)
        return {response:{ok:false,status:502},json:{}};
      return {response:{ok:true,status:200},json:{ok:true,rows:FIXTURE.rows.filter(row=>row.server===capture.server),warnings:[]}};
    }finally{activeRequests-=1}
  },
  onProgress:event=>progress.push([event.phase,event.current,event.total]),
  onSuccess:onQueueSuccess
});
equal(initialQueue.succeeded,7,"one failed screenshot does not discard the other seven results");
equal(maxActiveRequests,1,"OCR requests are strictly sequential");
equal(initialQueue.failures.length,1,"only the third screenshot is marked failed");
equal(initialQueue.failures[0].capture.capture_index,3,"third capture is preserved for retry");
equal(queueCaptures[2].data_url,"private-image-3","failed screenshot content remains available for retry");
equal(queueRows.length,69,"seven successful server screenshots merge progressively");
equal(queueCaptures[7].status,"succeeded","#884 Top 9 screenshot remains processable after another image fails");
trueEnough(progress.some(([phase,current,total])=>phase==="start"&&current===1&&total===8),"progress starts at 1/8");
trueEnough(progress.some(([phase,current,total])=>phase==="start"&&current===8&&total===8),"progress reaches 8/8");
const callsBeforeRetry=queueRequestCalls.length;
const retryQueue=await processS7OcrCaptureQueue(queueCaptures,{
  retryFailed:true,
  request:async(capture)=>{
    queueRequestCalls.push(capture.capture_index);
    return {response:{ok:true,status:200},json:{ok:true,rows:FIXTURE.rows.filter(row=>row.server===capture.server),warnings:[]}};
  },
  onSuccess:onQueueSuccess
});
equal(retryQueue.attempted,1,"retry submits only the failed capture");
equal(queueRequestCalls.length-callsBeforeRetry,1,"retry does not resubmit seven successful screenshots");
equal(queueRequestCalls.at(-1),3,"retry request targets only screenshot three");
equal(queueRows.length,79,"retry merges the 79 fixture rank rows");
equal(new Set(queueRows.map(row=>`${row.server}:${row.rank}:${row.alliance_tag||""}`)).size,79,"retry merge creates no duplicate ranks");
equal(queueCaptures[2].data_url,"","successful retry releases the in-memory image");
equal(queueCaptures[7].expected_rows,9,"#884 remains Top 9 after retry");
equal(queueCaptures[7].status,"succeeded","#884 stays successfully analyzed");
equal(s7OcrCaptureCandidates(queueCaptures,{retryFailed:true}).length,0,"no successful capture appears in retry list");
equal(MAX_S7_OCR_CAPTURE_ATTEMPTS,3,"manual retries are bounded");
equal(s7OcrCaptureCandidates([{status:"failed",attempts:MAX_S7_OCR_CAPTURE_ATTEMPTS,retryable:true}],{retryFailed:true}).length,0,"retry limit prevents repeated requests");
const authStopCaptures=Array.from({length:3},(_,index)=>({capture_index:index+1,status:"pending",attempts:0,retryable:true}));
let authStopCalls=0;
const authStop=await processS7OcrCaptureQueue(authStopCaptures,{
  request:async()=>{authStopCalls+=1;return {response:{ok:false,status:403},json:{error:"auth_required"}}}
});
equal(authStop.stopped,true,"authentication failure stops the queue");
equal(authStopCalls,1,"authentication failure does not fan out duplicate requests");
equal(authStopCaptures[1].status,"pending","later captures remain available after auth failure");
equal(classifyS7OcrFailure({response:{status:429,ok:false},json:{}}),"rate_limit","429 is distinguished");
equal(classifyS7OcrFailure({response:{status:413,ok:false},json:{}}),"too_large","413 is distinguished");
equal(classifyS7OcrFailure({response:{status:502,ok:false},json:{}}),"http","proxy/HTTP failure is distinguished");
equal(classifyS7OcrFailure({response:{status:503,ok:false},json:{error:"VISION_HTTP_ERROR"}}),"provider","Vision provider failure is distinguished");
equal(classifyS7OcrFailure({error:Object.assign(new Error("timeout"),{name:"TimeoutError"})}),"timeout","timeout is distinguished");
equal(classifyS7OcrFailure({error:Object.assign(new TypeError("network"),{})}),"network","network failure is distinguished");
equal(classifyS7OcrFailure({response:{status:200,ok:true},json:{ok:true,rows:[]}}),"no_rows","empty provider response is distinguished");

console.log(`PASS verify-s7-alliance-ranking: 79 rows / 77 confirmed; #864=232154340648; #884=96531128534 Top 9; ${locales.length} locales; OCR provider mocked`);
