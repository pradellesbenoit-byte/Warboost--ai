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

export function renderDiagnosticShop(cards, { locale = "fr",languageProof=cards } = {}) {
  if(!adviceLanguage(locale))return `<p class="notice" role="status">${escapeHtml(adviceLanguageCopy(locale).unavailable)}</p>`;
  const entries = (Array.isArray(cards) ? cards : [])
    .filter(card => card && typeof card === "object")
    .slice(0, 3);
  if (!entries.length) return "";
  if(!adviceTextLanguageMatches({...languageProof,cards},locale))return `<p class="notice warn" role="status">${escapeHtml(adviceLanguageCopy(locale).mismatch)}</p>`;
  const ui=createAdviceUiCopy(locale),copy=ui.shop;
  const dateLabel=value=>{
    const raw=text(value);
    // Do not guess the order of an ambiguous scanned date.
    if(!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(raw)||!Number.isFinite(Date.parse(raw)))return copy.unknown;
    const dateOnly=raw.length===10;
    return new Intl.DateTimeFormat(localeFor(locale),dateOnly?
      {dateStyle:"medium",timeZone:"UTC"}:{dateStyle:"medium",timeStyle:"short"}).format(new Date(raw));
  };

  const cardsMarkup = entries.map((card, cardIndex) => {
    const title = text(card.title);
    const note = text(card.note);
    const options = (Array.isArray(card.options) ? card.options : [])
      .filter(option => option && typeof option === "object");

    const optionRows = options.slice(0,3).map(option => {
      const kind = ["free", "internal", "paid"].includes(option.type) ? option.type : "unknown";
      const badge = copy[kind];
      const observedAt = text(option.observedAt);
      const source = text(option.source);
      const verdictKey = ["buy_now", "claim_now", "hold", "verify"].includes(option.verdict) ? option.verdict : "verify";
      const costNote = kind === "paid" && option.priceObserved !== false
        ? `<span class="diagnosticShopCostNote">${escapeHtml(copy.observedMayVary)}</span>`
        : kind === "internal" && option.fresh === false
          ? `<span class="diagnosticShopCostNote">${escapeHtml(copy.observedNotLive)}</span>`
          : "";

      const why = text(option.why);
      const label=text(option.resourceLabel)||text(option.item);
      const original=option.reference!==true&&text(option.sourceItem)&&text(option.sourceItem)!==label?
        `<div class="diagnosticShopCostNote">${escapeHtml(copy.observedNotLive)}: <bdi data-observed-item>${escapeHtml(text(option.sourceItem))}</bdi></div>`:"";
      return `<li class="diagnosticShopOption"><div class="diagnosticShopOptionMain"><div class="diagnosticShopItem">${escapeHtml(label)}</div>${original}<div class="diagnosticShopStore">${escapeHtml(text(option.store))}</div><div class="diagnosticShopCost"><bdi>${escapeHtml(text(option.cost))}</bdi>${costNote}</div></div><div class="diagnosticShopOptionMeta"><span class="diagnosticShopBadge diagnosticShopBadge--${kind}">${escapeHtml(badge)}</span><span class="diagnosticShopVerdict diagnosticShopVerdict--${verdictKey}">${escapeHtml(copy.verdict[verdictKey])}</span>${option.fresh === false ? `<span class="diagnosticShopAvailability">${escapeHtml(copy.availability)}</span>` : ""}</div>${why ? `<p class="diagnosticShopWhy"><strong>${escapeHtml(copy.why)}:</strong> ${escapeHtml(why)}</p>` : ""}</li>`;
    });
    const optionMarkup=optionRows.slice(0,1).join("");
    const more=optionRows.length>1?`<details class="diagnosticShopProvenance"><summary>${escapeHtml(ui.extra.otherWays)}${options.some(o=>o.type==="paid")?` · ${escapeHtml(ui.extra.paidOptional)}`:""}</summary><ul class="diagnosticShopOptions">${optionRows.slice(1).join("")}</ul></details>`:"";

    const provenanceOptions = options.filter(option => text(option.observedAt) || text(option.source));
    const provenance = provenanceOptions.length
      ? `<details class="diagnosticShopProvenance"><summary>${escapeHtml(copy.provenance)}</summary><div class="diagnosticShopProvenanceBody"><p>${escapeHtml(copy.observationNote)}</p><ul>${provenanceOptions.map(option => `<li>${text(option.resourceLabel||option.item) ? `<strong>${escapeHtml(text(option.resourceLabel||option.item))}</strong>` : ""}${text(option.observedAt) ? `<span>${escapeHtml(copy.observedAt)} : ${escapeHtml(dateLabel(option.observedAt))}</span>` : ""}${text(option.source) ? `<span>${escapeHtml(copy.source)} : <bdi>${escapeHtml(text(option.source))}</bdi></span>` : ""}</li>`).join("")}</ul></div></details>`
      : "";

     return `<article class="diagnosticShopCard"><header class="diagnosticShopCardHead"><h3>${escapeHtml(title || ui.extra.option(cardIndex + 1))}</h3></header>${note ? `<p class="diagnosticShopNote">${escapeHtml(note)}</p>` : ""}${text(card.why) ? `<p class="diagnosticShopWhy"><strong>${escapeHtml(copy.why)}:</strong> ${escapeHtml(text(card.why))}</p>` : ""}${options.length ? `<ul class="diagnosticShopOptions">${optionMarkup}</ul>` : ""}${more}${provenance}</article>`;
  }).join("");

  return `<details class="diagnosticShop proDisclosure" data-pro-disclosure="shop" lang="${adviceLanguage(locale)}" aria-label="${escapeHtml(copy.heading)}"><summary class="diagnosticShopHead proDisclosureHeader"><div><span class="diagnosticShopEyebrow">${escapeHtml(ui.extra.playerGuide)}</span><h2>${escapeHtml(copy.heading)}</h2></div><span class="proDisclosureChevron" aria-hidden="true">›</span></summary><div class="diagnosticShopCards proDisclosureContent">${cardsMarkup}</div></details>`;
}