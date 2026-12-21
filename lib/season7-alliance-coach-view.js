import {seasonAllianceCoachText} from "./season7-alliance-coach-i18n.js";
import {s7AllianceRankingText} from "./season7-alliance-ranking-i18n.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
}[char]));
const coachText = (locale, key) => seasonAllianceCoachText(locale, key);
const rankText = (locale, key) => s7AllianceRankingText(locale, key);

function formatBillions(value, locale) {
  if (!Number.isSafeInteger(Number(value))) return "—";
  const number = new Intl.NumberFormat(locale, {maximumFractionDigits: 9})
    .format(Number(value) / 1e9);
  return `${number} ${coachText(locale, "billionUnit")}`;
}

function formatDate(value, locale) {
  const time = Date.parse(value || "");
  return Number.isFinite(time)
    ? new Intl.DateTimeFormat(locale, {dateStyle: "medium", timeStyle: "short"}).format(new Date(time))
    : "—";
}

function rowLabel(row) {
  const name = String(row?.alliance_name || "").trim();
  const tag = String(row?.alliance_tag || row?.tag || "").trim();
  return tag && name && tag.normalize("NFKC").toLowerCase() !== name.normalize("NFKC").toLowerCase()
    ? `${tag} · ${name}` : (tag || name || "—");
}

function renderPriorityDisclosure(priority, locale, actionOverride = null) {
  const action = actionOverride && priority.id === "data" ? actionOverride : priority.action;
  return `<li><strong>${esc(priority.title)}</strong><details class="compactDetails"><summary>${esc(coachText(locale, "whyLabel"))} · ${esc(coachText(locale, priority.confidence))}</summary><p><strong>${esc(coachText(locale, "whyLabel"))}:</strong> ${esc(priority.why)}</p><p><strong>${esc(coachText(locale, "actionLabel"))}:</strong> ${esc(action)}</p><small>${esc(coachText(locale, "confidenceLabel"))}: ${esc(coachText(locale, priority.confidence))}</small></details></li>`;
}

function renderMetrics(analysis, locale) {
  return (analysis?.servers || []).map(server => {
    const tiers = Object.entries(server.tiers || {}).map(([count, tier]) => {
      const incomplete = !tier.complete;
      const suffix = incomplete
        ? ` · ${esc(rankText(locale, "partial"))} ${tier.known_count}/${tier.expected_count}`
        : ` · ${esc(rankText(locale, "complete"))}`;
      return `<li><strong>${esc(rankText(locale, `top${count}`))}:</strong> ${esc(formatBillions(tier.sum, locale))}${suffix}</li>`;
    }).join("");
    const serverTotal = server.complete
      ? `${esc(rankText(locale, "complete"))}: ${esc(formatBillions(server.known_sum, locale))}`
      : `${esc(coachText(locale, "partialWarning"))} ${esc(formatBillions(server.known_sum, locale))}`;
    return `<details class="compactDetails"><summary>#${esc(server.server)} · ${server.confirmed_count}/${server.expected_rows} · ${server.complete ? esc(rankText(locale, "complete")) : esc(rankText(locale, "partial"))}</summary><p>${serverTotal}</p><ul>${tiers}</ul></details>`;
  }).join("");
}

function renderRankGaps(coach, locale) {
  const byServer = new Map();
  for (const row of coach.missing_ranks || []) {
    if (!byServer.has(row.server)) byServer.set(row.server, []);
    byServer.get(row.server).push(row.rank);
  }
  const lines = [...byServer].map(([server, ranks]) =>
    `<li>#${esc(server)}: ${ranks.map(esc).join(", ")}</li>`
  ).join("");
  const omitted = coach.omitted_missing_ranks
    ? `<li>+${esc(coach.omitted_missing_ranks)}</li>` : "";
  return lines || omitted ? `<p><strong>${esc(coachText(locale, "missingRanks"))}</strong></p><ul>${lines}${omitted}</ul>` : "";
}

function renderMissingSummary(coach, locale) {
  if (!coach.missing_ranks?.length) return "";
  const byServer = new Map();
  for (const row of coach.missing_ranks) {
    if (!byServer.has(row.server)) byServer.set(row.server, []);
    byServer.get(row.server).push(row.rank);
  }
  const groups = [...byServer];
  const visible = groups.slice(0, 4).map(([server, ranks]) => `#${server}: ${ranks.join(", ")}`);
  const rest = Math.max(0, groups.length - visible.length) + Number(coach.omitted_missing_ranks || 0);
  if (rest) visible.push(`+${rest}`);
  return `<p class="notice warn"><strong>${esc(coachText(locale, "missingRanks"))}:</strong> ${visible.map(esc).join(" · ")}</p>`;
}

function renderAllianceRows(rows, locale, emptyText) {
  if (!rows?.length) return `<p class="privacyText">${esc(emptyText)}</p>`;
  return `<ul>${rows.map(row => `<li>${esc(rowLabel(row))} · #${esc(row.server)} · ${esc(formatBillions(row.power, locale))}</li>`).join("")}</ul>`;
}

function renderGrouping(coach, locale) {
  const grouping = coach.grouping;
  if (!grouping?.available) {
    const reason = grouping?.reason === "grouping_rules_not_confirmed"
      ? rankText(locale, "rulesRequired") : coachText(locale, "groupingBlocked");
    return `<details class="compactDetails"><summary>${esc(rankText(locale, "grouping"))}</summary><p>${esc(reason)}</p></details>`;
  }
  const provisional = Boolean(grouping.provisional);
  const sumLabel = provisional ? coachText(locale, "partialWarning") : rankText(locale, "complete");
  const sums = `<p>${esc(sumLabel)} · A ${esc(formatBillions(grouping.confirmed_sum_a, locale))} · B ${esc(formatBillions(grouping.confirmed_sum_b, locale))}</p>`;
  const uncertainty = provisional && coach.grouping_uncertainty?.exceedsGap
    ? `<p class="notice warn">${esc(coachText(locale, "uncertaintyGap"))}</p>` : "";
  return `<details class="compactDetails"><summary>${esc(rankText(locale, "grouping"))}</summary><p>${esc(coachText(locale, provisional ? "groupingHypothesis" : "groupingCandidate"))}</p><p>A: ${grouping.group_a.map(esc).join(", ")}<br>B: ${grouping.group_b.map(esc).join(", ")}</p>${sums}${uncertainty}</details>`;
}

function renderHistory(coach, locale) {
  const changes = coach.history || [];
  const comparison = changes.length
    ? `<ul>${changes.map(change => `<li>#${esc(change.server)} · ${esc(rankText(locale, "rank"))} ${esc(change.rank)} · ${esc(rowLabel(change))}: ${esc(formatBillions(change.previous_power, locale))} → ${esc(formatBillions(change.current_power, locale))}</li>`).join("")}</ul>`
    : `<p class="privacyText">${esc(coachText(locale, "whyTrack"))}</p>`;
  const previous = coach.history_previous_captured_at
    ? `<p>${esc(formatDate(coach.history_previous_captured_at, locale))} → ${esc(formatDate(coach.snapshot?.captured_at, locale))}</p>`
    : "";
  return `<details class="compactDetails"><summary>${esc(rankText(locale, "history"))}</summary>${previous}${comparison}</details>`;
}

export function renderSeasonAllianceCoachPanel(coach, locale = "en-GB") {
  if (!coach?.visible) return "";
  const title = `<strong>${esc(coachText(locale, "title"))}</strong>`;
  const intro = `<p class="privacyText">${esc(coachText(locale, "intro"))}</p>`;
  if (coach.status === "season_unconfirmed") {
    return `${title}${intro}<p class="notice warn">${esc(coachText(locale, "seasonUnconfirmed"))}</p><p>${esc(coachText(locale, "localMethod"))}</p>`;
  }
  if (!coach.analysis) {
    return `${title}${intro}<p>${esc(rankText(locale, "noData"))}</p><p>${esc(coachText(locale, "localMethod"))}</p>`;
  }
  const coverage = coach.coverage.expected === null
    ? `${coach.coverage.confirmed}/? · ${coach.coverage.servers}/${coach.coverage.expectedServers}`
    : `${coach.coverage.confirmed}/${coach.coverage.expected} · ${coach.coverage.servers}/${coach.coverage.expectedServers}`;
  const freshness = `<p><strong>${esc(rankText(locale, "freshness"))}:</strong> ${esc(formatDate(coach.snapshot?.captured_at, locale))} · <strong>${esc(rankText(locale, "reliable"))}:</strong> ${esc(coverage)} · <strong>${esc(coachText(locale, "confidenceLabel"))}:</strong> ${esc(coachText(locale, coach.confidence))}</p>`;
  const conflictWarning = coach.conflict_count
    ? `<p class="notice warn">${esc(rankText(locale, "conflict"))} · ${esc(coach.conflict_count)}</p>` : "";
  const own = coach.own_alliance
    ? `<p>${esc(rankText(locale, "ownRank"))}: ${esc(rowLabel(coach.own_alliance))} · #${esc(coach.own_alliance.server)} · ${esc(formatBillions(coach.own_alliance.power, locale))}</p>`
    : `<p class="privacyText">${esc(coachText(locale, "noAlliance"))}</p>`;
  const allianceDetails = `<details class="compactDetails"><summary>${esc(coachText(locale, "priorityAlliance"))}</summary>${own}<strong>${esc(coachText(locale, "partners"))}</strong>${renderAllianceRows(coach.partners, locale, rankText(locale, "notEnough"))}<strong>${esc(coachText(locale, "competitors"))}</strong>${renderAllianceRows(coach.competitors, locale, rankText(locale, "notEnough"))}</details>`;
  const expectedTotal = coach.coverage.expected === null
    ? rankText(locale, "notEnough")
    : `${coach.coverage.confirmed}/${coach.coverage.expected}`;
  const metrics = `<details class="compactDetails"><summary>${esc(rankText(locale, "distribution"))} · ${esc(expectedTotal)}</summary><p>${esc(coachText(locale, "localMethod"))}</p>${renderRankGaps(coach, locale)}${renderMetrics(coach.analysis, locale)}</details>`;
  const method = `<p class="privacyText">${esc(coachText(locale, "localMethod"))}</p>`;
  return `${title}${intro}${freshness}${renderMissingSummary(coach, locale)}${conflictWarning}${method}${allianceDetails}${metrics}${renderGrouping(coach, locale)}${renderHistory(coach, locale)}`;
}

export function renderSeasonAllianceCoachPriorities(coach, locale = "en-GB", {dataAction = null} = {}) {
  if (!coach?.visible || !Array.isArray(coach.priorities)) return "";
  return `<strong>${esc(rankText(locale, "outputHeader"))} · ${esc(coachText(locale, "title"))}</strong><ol>${coach.priorities.map(priority => renderPriorityDisclosure(priority, locale, dataAction)).join("")}</ol>`;
}
