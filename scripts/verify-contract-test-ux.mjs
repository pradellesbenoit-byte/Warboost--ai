import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import { createTestContractUi } from "../lib/test-contract-ui.js";
import { TEST_CONTRACT_COPY } from "../lib/test-contract-copy.js";
import { getTestOperationCopy } from "../lib/test-contract-operation-copy.js";
import { billingCountryOptions, BILLING_COUNTRY_COPY } from "../lib/billing-country-labels.js";
import { LANGUAGES, translator } from "../i18n.js";

// Small DOM double: runs the real component, not a reimplementation of its state.
class Element {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase(); this.ownerDocument = doc;
    this.children = []; this.attributes = {}; this.style = {}; this.dataset = {};
    this.listeners = {}; this._text = ""; this.hidden = false; this.disabled = false;
    this.className = ""; this.classList = { add: c => { this.className += " " + c; } };
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(""); }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  appendChild(child) { child.parent = this; this.children.push(child); return child; }
  append(...children) { children.forEach(c => this.appendChild(c)); }
  replaceChildren(...children) { this._text = ""; this.children = []; this.append(...children); }
  addEventListener(kind, fn) { (this.listeners[kind] ||= []).push(fn); }
  click() { if (!this.disabled) this.emit("click"); }
  emit(kind) { for (const fn of this.listeners[kind] || []) fn({ target: this }); }
  focus() { this.ownerDocument.activeElement = this; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); }
}
class Document {
  constructor() {
    this.visibilityState = "visible"; this.defaultView = { crypto: webcrypto };
    this.listeners = {}; this.head = new Element("head", this); this.body = new Element("body", this);
  }
  createElement(tag) { return new Element(tag, this); }
  createTextNode(text) { const n = new Element("#text", this); n.textContent = text; return n; }
  querySelector() { return null; }
  addEventListener(kind, fn) { (this.listeners[kind] ||= []).push(fn); }
  visibility(value) { this.visibilityState = value; this.listeners.visibilitychange.forEach(fn => fn()); }
}
const walk = node => [node, ...node.children.flatMap(walk)];
const find = (node, tag, label) => walk(node).find(n => n.tagName === tag.toUpperCase() && (!label || n.textContent === label));
const mainText = node => node.hidden || node.tagName === "DETAILS" ? "" : node._text + node.children.map(mainText).join(" ");
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const id = "10000000-0000-4000-8000-000000000001";
const date = "2026-12-02T10:00:00Z";
const content = "NON CONTRACTUEL / TEST — original français immuable";
const order = { id: "20000000-0000-4000-8000-000000000001", kind: "order", created_at: date, payload: { amount_paid: 499, currency: "eur", invoice_id: "in_private_long" } };
const withdrawal = { id: "30000000-0000-4000-8000-000000000001", kind: "withdrawal", created_at: date,
  payload: { refund_status: "pending_manual_test_review", cancellation_status: "not_executed", email_sent: false } };
function fixture({ language = "fr", saved = true, events = [order, withdrawal], requestOverride } = {}) {
  const doc = new Document(), host = doc.createElement("main");
  let session = { user: { id: "synthetic-owner" }, access_token: "synthetic" }, lang = language;
  const calls = [], originalContract = { id, terms_content: content, terms_version: "synthetic-v1", accepted_at: date };
  const document = { ok: true, test: true, contract: originalContract, events: structuredClone(events), email_sent: false, medium: "authenticated_download" };
  const request = async (action, body, options) => {
    calls.push({ action, body, options });
    if (requestOverride) { const result = await requestOverride(action, body); if (result !== undefined) return result; }
    if (action === "contract_test_initialize") return { ok: true, test: true,
      offer: { version: "synthetic-v1", content, sha256: "0".repeat(64) },
      contracts: saved ? [{ id, terms_version: "synthetic-v1", accepted_at: date }] : [] };
    if (action === "contract_test_document") return document;
    if (action === "contract_test_operations") return {ok:true,test:true,schema_ready:true,operation:null};
    if (action === "contract_test_accept") return { ok: true, test: true, contract_id: id, accepted_at: date };
    if (action === "contract_test_invoice_parameters") return { ok: true, test: true, parameters: {} };
    throw new Error("UNEXPECTED_FIXTURE_ACTION");
  };
  const controller = createTestContractUi({ host, getSession: () => session, request, getLocale: () => lang,
    translate: (key, vars) => translator(lang)(key, vars), onStartPayment: () => { throw new Error("NO_PAYMENT_ALLOWED"); } });
  controller.sync({ mode: "test" });
  return { doc, host, calls, controller, document, originalContract,
    setLanguage(value) { lang = value; controller.sync({ mode: "test" }); },
    logout() { session = null; controller.sync({ mode: "test" }); },
    async open() { find(host, "button").click(); await settle(); await settle(); },
    copy: TEST_CONTRACT_COPY[language] };
}

test("localized dynamic country names preserve exactly the approved ISO values", () => {
  const options = billingCountryOptions(["DE", "FR", "GB", "US"], "fr-FR");
  assert.deepEqual(options, [
    { value: "DE", label: "Allemagne" }, { value: "US", label: "États-Unis" },
    { value: "FR", label: "France" }, { value: "GB", label: "Royaume-Uni" }
  ]);
  assert.deepEqual(billingCountryOptions(["JP", "FR", "FR", "<script>", "fr", null], "ja").map(x => x.value).sort(), ["FR", "JP"]);
  assert.deepEqual(billingCountryOptions([], "fr"), []);
  assert.deepEqual(billingCountryOptions(null, "fr"), []);
});

for (const [lang] of LANGUAGES.filter(([code]) => code !== "auto")) {
  test(`${lang}: translated controls, saved states and names; no raw identifiers or false invoice`, async () => {
    const copy = TEST_CONTRACT_COPY[lang];
    assert.ok(copy && BILLING_COUNTRY_COPY[lang]);
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(TEST_CONTRACT_COPY.fr).sort());
    for (const [key, value] of Object.entries(copy)) {
      assert.equal(typeof value, "string"); assert.ok(value.trim(), key);
      assert.equal(translator(lang)(`testContract.${key}`), value);
    }
    for (const key of ["pro_test_countries_available", "pro_test_country_verification"])
      assert.notEqual(translator(lang)(key), key);
    assert.equal(billingCountryOptions(["DE", "FR", "GB", "US"], lang).length, 4);
    const ui = fixture({ language: lang });
    await ui.open();
    const visible = mainText(ui.host);
    for (const key of ["accepted", "paymentVerified", "withdrawRecorded", "refundPending", "noEmail"])
      assert.ok(visible.includes(copy[key]), key);
    for(const key of ["cancelUnknown","invoicePdf","mailBlocked"])assert.ok(visible.includes(getTestOperationCopy(lang)[key]),key);
    assert.doesNotMatch(visible, /10000000-|in_private|sha256|invoice_id|pending_manual_test_review|synthetic-v1/);
    assert.ok(visible.includes(content), "original document preserved verbatim");
    assert.deepEqual(ui.calls.map(c => c.action), ["contract_test_initialize", "contract_test_document","contract_test_operations"]);
    assert.ok(find(ui.host, "button", copy.payment).disabled, "no repeat payment when order already recorded");
    assert.equal(find(ui.host, "section").dir, lang === "ar" ? "rtl" : "ltr");
    assert.equal(find(ui.host, "select").children[0].textContent.includes("{"), false);
    ui.logout();
    assert.doesNotMatch(mainText(ui.host), /original français|in_private/);
  });
}

test("loading disables actions, close remains available; stale response cannot reopen panel", async () => {
  let resolve;
  const ui = fixture({ requestOverride: action => action === "contract_test_initialize" ? new Promise(r => { resolve = r; }) : undefined });
  find(ui.host, "button").click(); await settle();
  assert.equal(find(ui.host, "section").attributes["aria-busy"], "true");
  assert.ok(mainText(ui.host).includes(ui.copy.loading));
  assert.ok(find(ui.host, "button", ui.copy.refresh).disabled);
  const close = find(ui.host, "button", ui.copy.close); assert.equal(close.disabled, false); close.click();
  resolve({ ok: true, test: true, contracts: [], offer: {} }); await settle();
  assert.ok(find(ui.host, "section").hidden);
  assert.equal(ui.calls.length, 1);
});

test("network error is human-readable; machine code only in closed technical disclosure", async () => {
  const ui = fixture({ requestOverride: () => { throw new Error("TEST_COUNTRY_EVIDENCE_REQUIRED"); } });
  await ui.open();
  assert.ok(mainText(ui.host).includes(ui.copy.error));
  assert.doesNotMatch(mainText(ui.host), /TEST_COUNTRY_EVIDENCE_REQUIRED/);
  const detail = find(ui.host, "details");
  assert.equal(detail.open, false); assert.match(detail.textContent, /TEST_COUNTRY_EVIDENCE_REQUIRED/);
  assert.ok(walk(ui.host).some(n => n.attributes.role === "alert"));
});

test("failed refresh keeps a visible error and does not mask it with a follow-up document request", async () => {
  let fail = false;
  const ui = fixture({ requestOverride: action => {
    if (fail && action === "contract_test_initialize") throw new Error("TEST_NETWORK_FAILURE");
  } });
  await ui.open(); fail = true;
  find(ui.host, "button", ui.copy.refresh).click(); await settle();
  assert.ok(mainText(ui.host).includes(ui.copy.error));
  assert.equal(ui.calls.length, 4);
  ui.setLanguage("ja");
  assert.ok(mainText(ui.host).includes(TEST_CONTRACT_COPY.ja.error));
  assert.ok(!mainText(ui.host).includes(ui.copy.error));
});

test("absence of order never claims payment; invoice parameters never become a paid invoice", async () => {
  const ui = fixture({ events: [] });
  await ui.open();
  assert.ok(mainText(ui.host).includes(ui.copy.paymentNotVerified));
  assert.ok(!mainText(ui.host).includes(ui.copy.paymentVerified));
  find(ui.host, "button", ui.copy.invoiceAction).click(); await settle();
  assert.ok(mainText(ui.host).includes(ui.copy.invoiceUnavailable));
  assert.ok(!mainText(ui.host).includes(ui.copy.paymentVerified));
});

test("language change rerenders labels/dates without fetching, mutating or accepting again", async () => {
  const ui = fixture();
  await ui.open(); ui.setLanguage("ja");
  assert.ok(mainText(ui.host).includes(TEST_CONTRACT_COPY.ja.paymentVerified));
  const expected = new Intl.DateTimeFormat("ja", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));
  assert.ok(mainText(ui.host).includes(expected));
  assert.equal(ui.calls.length, 3);
  assert.deepEqual(ui.originalContract, ui.document.contract);
  ui.doc.visibility("hidden");
  assert.ok(find(ui.host, "section").hidden);
  assert.doesNotMatch(mainText(ui.host), /original français/);
});

test("download preserves exact document/events, never acknowledges receipt or calls provider", async () => {
  const ui = fixture();
  await ui.open();
  let blob;
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
  URL.createObjectURL = value => { blob = value; return "blob:synthetic"; };
  URL.revokeObjectURL = () => {};
  try {
    find(ui.host, "button", ui.copy.download).click();
    assert.deepEqual(JSON.parse(await blob.text()), {
      contract: ui.document.contract, events: ui.document.events, medium: "authenticated_download", email_sent: false
    });
    assert.equal(ui.calls.length, 3);
  } finally { URL.createObjectURL = create; URL.revokeObjectURL = revoke; }
});

test("withdrawal confirmation remains explicit, one request, no false refund/email success", async () => {
  const ui = fixture({ events: [order], requestOverride: action => {
    if (action === "contract_test_withdraw_preview") return { ok: true, test: true, confirmation_token: "synthetic-challenge", expires_at: "2099-01-01T00:00:00Z" };
    if (action === "contract_test_withdraw") return { ok: true, test: true, recorded: true, refunded: false, email_sent: false, receipt: withdrawal };
  } });
  await ui.open();
  find(ui.host, "button", ui.copy.withdrawPreview).click(); await settle();
  assert.ok(find(ui.host, "button", ui.copy.withdrawSend).disabled);
  const check = walk(ui.host).find(n => n.tagName === "INPUT" && n.type === "checkbox");
  check.checked = true; check.emit("change");
  const send = find(ui.host, "button", ui.copy.withdrawSend);
  send.click(); find(ui.host, "button", ui.copy.withdrawSend).click(); await settle();
  assert.equal(ui.calls.filter(c => c.action === "contract_test_withdraw").length, 1);
  const visible = mainText(ui.host);
  assert.ok(visible.includes(ui.copy.withdrawRecorded));
  assert.ok(visible.includes(ui.copy.refundPending));
  assert.ok(visible.includes(ui.copy.noEmail));
  assert.ok(!visible.includes(ui.copy.refundConfirmed));
});

test("presentation-only integration keeps dynamic server lists and production guards", async () => {
  const app = await readFile("app.js", "utf8");
  assert.match(app, /billingCountryOptions\(allowed,locale\)/);
  assert.match(app, /allowed\.includes\(country\)/);
  assert.match(app, /test_payment_element_countries/);
  const style = await readFile("lib/test-contract-style.js", "utf8");
  assert.match(style, /wct-btn-primary/); assert.match(style, /wct-btn-danger/);
  assert.match(style, /focus-visible/); assert.match(style, /max-width:430px/);
  const source = await readFile("lib/test-contract-ui.js", "utf8");
  assert.doesNotMatch(source, /innerHTML|localStorage|service_role/);
});
