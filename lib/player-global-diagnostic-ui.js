import {adviceLanguage,adviceLanguageCopy,adviceTextLanguageMatches} from "./advice-language.js";
import {createAdviceUiCopy} from "./advice-ui-copy.js";
import {localeFor} from "../i18n.js";
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function text(value) {
  return typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : "";
}

function strings(values) {
  return (Array.isArray(values) ? values : []).map(text).filter(Boolean);
}

function list(items, className) {
  return `<ul class="${className}">${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

export function renderGlobalDiagnostic(report, { locale = "fr" } = {}) {
  if(!adviceLanguage(locale))return `<p class="notice" role="status" lang="${String(locale).startsWith("ja")?"ja":"en"}">${escapeHtml(adviceLanguageCopy(locale).unavailable)}</p>`;
  if(report?.locale&&adviceLanguage(report.locale)!==adviceLanguage(locale)||
    !adviceTextLanguageMatches(report,locale))
    return `<p class="notice warn" role="status">${escapeHtml(adviceLanguageCopy(locale).mismatch)}</p>`;
  const copy=createAdviceUiCopy(locale).global;
  const formatNumber=value=>new Intl.NumberFormat(localeFor(locale)).format(value);

  const data = report && typeof report === "object" ? report : {};
  const priorities = (Array.isArray(data.priorities) ? data.priorities : [])
    .filter(item => item && typeof item === "object")
    .slice(0, 3);
  const today = strings(data.today).slice(0, 3);
  const plan = (Array.isArray(data.seven_days) ? data.seven_days : [])
    .filter(item => item && typeof item === "object")
    .slice(0, 7)
    .map(item => ({ day: text(item.day), action: text(item.action) }))
    .filter(item => item.day || item.action);
  const keep = strings(data.resources && data.resources.keep);
  const spend = strings(data.resources && data.resources.spend);
  const purchases = (Array.isArray(data.purchases) ? data.purchases : [])
    .filter(item => item && typeof item === "object")
    .map(item => ({ name: text(item.name), reason: text(item.reason) }))
    .filter(item => item.name || item.reason);
  const missing = strings(data.missing);
  const notices = strings(data.notices).slice(0, 2);

  const priorityMarkup = priorities.map((item, index) => {
    const title = text(item.title);
    const why = text(item.why);
    const impact = text(item.impact);
    const action = text(item.action);
    const details = why || impact
      ? `<details class="globalDiagnosticWhy"><summary>${escapeHtml(copy.details)}</summary><div class="globalDiagnosticWhyBody">${why ? `<p><strong>${escapeHtml(copy.why)} :</strong> ${escapeHtml(why)}</p>` : ""}${impact ? `<p><strong>${escapeHtml(copy.impact)} :</strong> ${escapeHtml(impact)}</p>` : ""}</div></details>`
      : "";
    return `<li class="globalDiagnosticPriority"><div class="globalDiagnosticPriorityTop"><span class="globalDiagnosticRank">${escapeHtml(copy.priority)} ${formatNumber(index + 1)}</span><h3>${escapeHtml(title || action)}</h3></div>${action && action !== title ? `<p class="globalDiagnosticAction"><strong>${escapeHtml(copy.action)} :</strong> ${escapeHtml(action)}</p>` : ""}${details}</li>`;
  }).join("");

  const sections = [];
  if (plan.length) {
    sections.push(`<details class="globalDiagnosticDisclosure"><summary>${escapeHtml(copy.week)}</summary><div class="globalDiagnosticDisclosureBody"><ol class="globalDiagnosticPlan">${plan.map(item => `<li><b>${escapeHtml(item.day)}</b><span>${escapeHtml(item.action)}</span></li>`).join("")}</ol></div></details>`);
  }
  if (keep.length || spend.length) {
    sections.push(`<details class="globalDiagnosticDisclosure"><summary>${escapeHtml(copy.resources)}</summary><div class="globalDiagnosticDisclosureBody">${keep.length ? `<div class="globalDiagnosticResourceGroup"><h4>${escapeHtml(copy.keep)}</h4>${list(keep, "globalDiagnosticMissing")}</div>` : ""}${spend.length ? `<div class="globalDiagnosticResourceGroup"><h4>${escapeHtml(copy.spend)}</h4>${list(spend, "globalDiagnosticMissing")}</div>` : ""}</div></details>`);
  }
  if (purchases.length) {
    sections.push(`<details class="globalDiagnosticDisclosure"><summary>${escapeHtml(copy.shop)}</summary><div class="globalDiagnosticDisclosureBody">${list(purchases.map(item => item.name && item.reason ? `${item.name} — ${item.reason}` : item.name || item.reason), "globalDiagnosticMissing")}</div></details>`);
  }
  if (missing.length) {
    sections.push(`<details class="globalDiagnosticDisclosure globalDiagnosticMissingDetails"><summary>${escapeHtml(copy.missing)} · ${formatNumber(missing.length)}</summary><div class="globalDiagnosticDisclosureBody">${list(missing, "globalDiagnosticMissing")}</div></details>`);
  }

  return `<section class="globalDiagnostic" lang="${adviceLanguage(locale)}" aria-label="${escapeHtml(copy.title)}"><header class="globalDiagnosticHead"><span class="globalDiagnosticEyebrow">${escapeHtml(copy.label)}</span><h2>${escapeHtml(copy.title)}</h2><p>${escapeHtml(copy.intro)}</p>${notices.map(notice=>`<p class="globalDiagnosticSquadNotice">${escapeHtml(notice)}</p>`).join("")}</header>${priorityMarkup ? `<ol class="globalDiagnosticPriorities">${priorityMarkup}</ol>` : `<p class="globalDiagnosticEmpty">${escapeHtml(copy.empty)}</p>`}${today.length ? `<section class="globalDiagnosticToday" aria-label="${escapeHtml(copy.today)}"><h3>${escapeHtml(copy.today)}</h3>${list(today, "globalDiagnosticTodayList").replace("globalDiagnosticTodayList", "globalDiagnosticTodayItems").replace("<ul", "<ol").replace("</ul>", "</ol>")}</section>` : ""}${sections.join("")}</section>`;
}