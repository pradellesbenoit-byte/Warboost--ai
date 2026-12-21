import assert from "node:assert/strict";
import {FIXTURE} from "./fixtures/s7-alliance-ranking-summary.fixture.mjs";
import {PARTIAL_SUMMARY} from "./fixtures/s7-alliance-coach-partial-summary.fixture.mjs";
import {
  assessS7FactionSummary,
  buildSeasonAllianceCoach
} from "../lib/season7-alliance-coach.js";
import {
  SEASON_ALLIANCE_COACH_KEYS,
  SEASON_ALLIANCE_COACH_LOCALE_AUDIT,
  SEASON_ALLIANCE_COACH_LOCALES,
  seasonAllianceCoachText
} from "../lib/season7-alliance-coach-i18n.js";
import {renderSeasonAllianceCoachPanel,renderSeasonAllianceCoachPriorities} from "../lib/season7-alliance-coach-view.js";
import {createS7AllianceRankingSnapshot} from "../lib/season7-alliance-ranking.js";
import {LANGUAGES,canonicalLanguage,dirFor} from "../i18n.js";

const partialSnapshot = createS7AllianceRankingSnapshot({
  rows: FIXTURE.rows,
  serverSpecs: FIXTURE.servers,
  capturedAt: FIXTURE.captured_at,
  id: "private-s7-coach-partial"
});
const followupSnapshot = createS7AllianceRankingSnapshot({
  rows: FIXTURE.rows.map(row => row.server === "864" && row.rank === 1
    ? {...row, power: row.power + 500, captured_at: "2026-12-22T12:00:00.000Z"}
    : row),
  serverSpecs: FIXTURE.servers,
  capturedAt: "2026-12-22T12:00:00.000Z",
  id: "private-s7-coach-followup"
});
const seasonGuidance = {
  priorities:["Use the documented S7 progression priority"],
  topics:{resources:"Use only the existing sourced season guidance."},
  mobile_brief:{today_actions:["Review the confirmed in-game objective."]}
};
const managerState = {
  player:{role:"R4",server_id:"884"},
  alliance:{tag:"ALL4",server_id:"884"},
  season_grouping:{alliance_rankings:{snapshots:[partialSnapshot,followupSnapshot],rules_confirmed:true}}
};
const build = (overrides = {}) => buildSeasonAllianceCoach({
  season:{number:7,lifecycle:"active"},
  state:managerState,
  locale:"fr",
  canonicalRoleVerified:true,
  verifiedRole:"R4",
  seasonConfirmed:true,
  rulesConfirmed:true,
  seasonGuidance,
  now:Date.parse("2026-12-22T13:00:00.000Z"),
  ...overrides
});

const partial = build();
assert.equal(partial.visible,true,"verified R4 can open the local S7 coach");
assert.equal(partial.status,"active","confirmed active S7 uses ranking data");
assert.equal(partial.coverage.confirmed,77,"existing OCR regression fixture has 77 confirmed values");
assert.equal(partial.coverage.expected,79,"Top 9 #884 keeps 79 expected ranks");
assert.equal(partial.coverage.servers,8,"all eight server entries are represented");
assert.equal(partial.confidence,"confidenceMedium","77/79 complete values produce medium ranking confidence");
assert.equal(partial.own_alliance.tag,"ALL4","own alliance matches exact saved tag and server");
assert.equal(partial.grouping.available,true,"explicitly confirmed rules allow a 4+4 scenario");
assert.equal(partial.grouping.provisional,true,"missing values keep the grouping hypothetical");
assert.equal(partial.grouping_uncertainty.unbounded,true,"missing #884 top rank keeps scenario uncertainty unbounded");
assert.equal(partial.grouping_uncertainty.exceedsGap,true,"unbounded missing-rank uncertainty exceeds any apparent gap");
assert.equal(partial.priorities.length,3,"coach shows three priorities");
assert.equal(partial.priorities[2].title,seasonGuidance.priorities[0],"season progression priority reuses existing guidance");
assert.equal(partial.history.length>0,true,"dated same-alliance changes are available");
assert.equal(partial.history_previous_captured_at,partialSnapshot.captured_at,"history comparison retains both snapshot dates");

const partialPanel=renderSeasonAllianceCoachPanel(partial,"fr");
assert.ok(!partialPanel.includes("581,500,057,544")&&!partialPanel.includes("0.236260842"),"owner-specific faction summary is absent from app output");
assert.ok(partialPanel.includes(seasonAllianceCoachText("fr","partialWarning")),"partial values are clearly labeled");
assert.ok(partialPanel.includes(seasonAllianceCoachText("fr","uncertaintyGap")),"uncertainty is shown beside a partial split");
assert.ok(partialPanel.includes(seasonAllianceCoachText("fr","groupingHypothesis")),"partial grouping is explicitly a hypothesis");
assert.ok(partialPanel.includes("#884: 1, 9"),"missing #884 ranks are visible without opening details");
assert.ok(partialPanel.includes("Md"),"powers render in readable localized billions");
for(const tier of ["Top 1","Top 3","Top 5","Top 9","Top 10"])
  assert.ok(partialPanel.includes(tier),`${tier} comparisons are shown where applicable`);
const priorityPanel=renderSeasonAllianceCoachPriorities(partial,"fr");
assert.equal((priorityPanel.match(/<li>/g)||[]).length,3,"exactly three visible priorities render");
assert.ok(priorityPanel.includes("<details"),"reason and action are expandable for mobile");
const injectedPanel=renderSeasonAllianceCoachPanel({
  ...partial,
  own_alliance:{...partial.own_alliance,tag:"<script>alert(1)</script>"},
  partners:[{server:"864",rank:1,alliance_tag:"<img src=x onerror=alert(1)>",power:1000000000}]
},"fr");
assert.equal(injectedPanel.includes("<script>"),false,"alliance values render as escaped text");
assert.equal(injectedPanel.includes("<img"),false,"Unicode/user alliance labels cannot inject markup");
assert.ok(injectedPanel.includes("&lt;script&gt;"),"alliance tag is retained as escaped text");

const exactFactionSummary=assessS7FactionSummary({
  expectedRows:PARTIAL_SUMMARY.expected_rows,
  confirmedRows:PARTIAL_SUMMARY.confirmed_rows,
  factionA:PARTIAL_SUMMARY.faction_a_confirmed_subtotal,
  factionB:PARTIAL_SUMMARY.faction_b_confirmed_subtotal,
  uncertaintyExceedsGap:PARTIAL_SUMMARY.uncertainty_exceeds_apparent_gap
});
assert.equal(exactFactionSummary.confirmed_rows,65,"private owner summary records 65 confirmed ranks");
assert.equal(exactFactionSummary.expected_rows,79,"private owner summary records 79 expected ranks");
assert.equal(exactFactionSummary.apparent_difference,236260842,"confirmed group subtotals differ by exactly 236,260,842");
assert.equal(exactFactionSummary.apparent_difference_billions,0.236260842,"apparent gap is exactly 0.236260842 billion");
assert.equal(exactFactionSummary.scenario_only,true,"incomplete faction summaries are explicitly hypothetical");
assert.equal(exactFactionSummary.may_recommend_split,false,"incomplete faction summaries cannot recommend a split");
assert.equal(exactFactionSummary.uncertainty_exceeds_apparent_gap,true,"fixture records uncertainty greater than the apparent gap");
assert.equal(exactFactionSummary.conclusion,"no_balance_claim","no winning/balance claim is generated");
const completeButUnconfirmedRules=assessS7FactionSummary({
  expectedRows:79,confirmedRows:79,factionA:500000000000,factionB:499000000000
});
assert.equal(completeButUnconfirmedRules.may_recommend_split,false,"complete totals alone do not authorize a split");
const completeWithRules=assessS7FactionSummary({
  expectedRows:79,confirmedRows:79,factionA:500000000000,factionB:499000000000,rulesConfirmed:true
});
assert.equal(completeWithRules.may_recommend_split,true,"a complete balanced candidate still requires rule confirmation");
assert.equal(completeWithRules.conclusion,"candidate_requires_faction_review","complete scenario remains subject to faction review");

const fullRows=FIXTURE.rows.map(row=>{
  if(row.server==="884"&&row.rank===1)return {
    ...row,alliance_tag:"SYN1",alliance_name:"Synthetic One",power:25000000000,
    confirmed:true,server_confirmed:true,rank_confirmed:true,power_confirmed:true,identity_confirmed:true,
    has_conflict:false,uncertain:false
  };
  if(row.server==="884"&&row.rank===9)return {
    ...row,alliance_tag:"SYN9",alliance_name:"Synthetic Nine",power:1250000000,
    confirmed:true,server_confirmed:true,rank_confirmed:true,power_confirmed:true,identity_confirmed:true,
    has_conflict:false,uncertain:false
  };
  return row;
});
const fullSnapshot=createS7AllianceRankingSnapshot({
  rows:fullRows,serverSpecs:FIXTURE.servers,capturedAt:"2026-12-23T12:00:00.000Z",id:"synthetic-complete"
});
const full=build({
  state:{...managerState,season_grouping:{alliance_rankings:{snapshots:[fullSnapshot],rules_confirmed:true}}},
  now:Date.parse("2026-12-23T13:00:00.000Z")
});
assert.equal(full.coverage.confirmed,79,"complete test-only snapshot has 79 confirmed ranks");
assert.equal(full.coverage.expected,79,"complete snapshot expects 79 ranks");
assert.equal(full.confidence,"confidenceHigh","complete conflict-free snapshot has high data confidence");
assert.equal(full.grouping.provisional,false,"complete snapshot scenario has complete sums");
assert.ok(Object.hasOwn(full.analysis.servers.find(server=>server.server==="884").tiers,"9"));
assert.ok(!Object.hasOwn(full.analysis.servers.find(server=>server.server==="884").tiers,"10"));

const missingAlliance=build({
  state:{...managerState,player:{role:"R4",server_id:"884"},alliance:{tag:"NOT-ALL4",server_id:"884"}}
});
assert.equal(missingAlliance.own_alliance,null,"coach never substitutes ALL4 for the user's saved alliance");
assert.equal(missingAlliance.partners.length,0,"no diplomatic partners are inferred without an exact own alliance row");
assert.equal(build({canonicalRoleVerified:false}).visible,false,"unverified declared R4 cannot view the coach");
assert.equal(build({verifiedRole:"R3"}).visible,false,"non-R4/R5 cannot view the coach");
assert.equal(build({verifiedRole:"R5"}).visible,true,"verified R5 can view the coach");
assert.equal(build({season:{number:6,lifecycle:"active"}}).visible,false,"S7 advice is not applied to another season");
const unconfirmed=build({seasonConfirmed:false});
assert.equal(unconfirmed.status,"season_unconfirmed","unknown lifecycle blocks current S7 recommendations");
assert.equal(unconfirmed.analysis,null,"unconfirmed season does not analyze saved ranking as current");
const noRules=build({
  rulesConfirmed:false,
  state:{...managerState,season_grouping:{alliance_rankings:{snapshots:[partialSnapshot],rules_confirmed:true}}}
});
assert.equal(noRules.grouping.available,false,"saved stale rule consent is not enough without current explicit confirmation");

const unresolved=FIXTURE.rows.map(row=>row.server==="864"&&row.rank===1
  ? {...row,confirmed:false,power_confirmed:false,has_conflict:true,conflict_resolved:false}
  : row);
const conflictSnapshot=createS7AllianceRankingSnapshot({
  rows:unresolved,serverSpecs:FIXTURE.servers,capturedAt:FIXTURE.captured_at,id:"unresolved-conflict"
});
const conflicted=build({
  state:{...managerState,season_grouping:{alliance_rankings:{snapshots:[conflictSnapshot],rules_confirmed:false}}}
});
assert.equal(conflicted.conflict_count,1,"unresolved conflict is counted");
assert.equal(conflicted.confidence,"confidenceLow","unresolved values lower confidence");

for(const locale of SEASON_ALLIANCE_COACH_LOCALES){
  assert.equal(SEASON_ALLIANCE_COACH_LOCALE_AUDIT[locale].missing.length,0,`${locale} has all coach keys`);
  assert.equal(SEASON_ALLIANCE_COACH_LOCALE_AUDIT[locale].empty.length,0,`${locale} has no empty coach strings`);
  for(const key of SEASON_ALLIANCE_COACH_KEYS)assert.notEqual(seasonAllianceCoachText(locale,key),key,`${locale} translates ${key}`);
}
assert.equal(SEASON_ALLIANCE_COACH_LOCALES.length,22,"all current 22 languages are covered");
const supportedCodes=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
assert.equal(new Set(supportedCodes.map(code=>canonicalLanguage(code)==="en-US"?"en-GB":canonicalLanguage(code))).size,22,"all supported locale options map to the 22 language translations");
for(const locale of supportedCodes)for(const key of SEASON_ALLIANCE_COACH_KEYS)
  assert.notEqual(seasonAllianceCoachText(locale,key),key,`${locale} resolves ${key}`);
assert.equal(dirFor("ar"),"rtl","Arabic keeps right-to-left direction");

const coachSource=await (await import("node:fs/promises")).readFile(new URL("../lib/season7-alliance-coach.js",import.meta.url),"utf8");
assert.equal(/\bfetch\s*\(|requestAdvice|openai|api\/advice/.test(coachSource),false,"coach calculation sends no ranking data to an AI/API");
console.log("PASS verify-season7-alliance-coach: 65/79 private summary; 77/79 OCR fixture; 79/79 synthetic; exact gap; role/season/rules/conflict gates; 22 locales");
