import assert from "node:assert/strict";
import {test} from "node:test";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {LANGUAGES} from "../i18n.js";
import {LEGAL_OPERATOR_ADDRESS,LEGAL_OPERATOR_ADDRESS_LABELS,legalOperatorAddressCopy} from "../lib/legal-operator-address.js";
import {TRUST_PAGE_COPY,TRUST_PAGE_KEYS,TRUST_PAGE_SOURCE} from "../lib/trust-page-copy-data.js";
import {publicRequestKey} from "../lib/public-static-files.mjs";

const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
for(const locale of locales)test(`${locale}: authorized postal address label preserved and isolated LTR`,()=>{
  const copy=legalOperatorAddressCopy(locale);
  assert.ok(LEGAL_OPERATOR_ADDRESS_LABELS[locale]);
  assert.ok(copy.includes(`<bdi dir="ltr">${LEGAL_OPERATOR_ADDRESS}</bdi>`));
  // The launch legal notice and privacy policy are French-only for now: no
  // stale translation may keep an older copy of the operator identity.
  if(locale!=="fr")for(const key of [...TRUST_PAGE_KEYS.legal,...TRUST_PAGE_KEYS.privacy])assert.equal(TRUST_PAGE_COPY[locale][key],undefined);
});
test("exact locale coverage, French source alignment and no silent address-label fallback",()=>{
  assert.equal(locales.length,23);
  assert.deepEqual(Object.keys(LEGAL_OPERATOR_ADDRESS_LABELS).sort(),[...locales].sort());
  const address=`<bdi dir="ltr">${LEGAL_OPERATOR_ADDRESS}</bdi>`;
  assert.ok(TRUST_PAGE_KEYS.legal.some(key=>TRUST_PAGE_SOURCE[key].includes(address)));
  assert.ok(TRUST_PAGE_KEYS.privacy.some(key=>TRUST_PAGE_SOURCE[key].includes(address)));
  assert.throws(()=>legalOperatorAddressCopy("unavailable"),RangeError);
});
test("built address appears only on the legal notice and privacy policy (controller identity), never on profile/analytics pages",()=>{
  const files=fs.readdirSync("web-dist",{recursive:true}).map(String);
  const containing=files.filter(path=>/\.(?:html|js)$/.test(path)&&fs.readFileSync("web-dist/"+path,"utf8").includes(LEGAL_OPERATOR_ADDRESS)).sort();
  assert.deepEqual(containing,["legal.html","lib/trust-page-copy-data.js","privacy.html"]);
  assert.equal(fs.existsSync("web-dist/docs"),false);
});
test("commercial address fields are filled while drafts remain blocked and absent from public routes",()=>{
  for(const name of ["CGV_FR.md","MENTIONS_LEGALES_FR.md","CONFIDENTIALITE_FR.md"]){
    const path="docs/commercial-drafts/"+name,text=fs.readFileSync(path,"utf8");
    assert.ok(text.includes(LEGAL_OPERATOR_ADDRESS));
    assert.match(text,/BROUILLON NON PUBLIÉ/);
    assert.match(text,/\[[^\]]*confirmer[^\]]*\]/);
    assert.equal(publicRequestKey("/"+path).status,403);
  }
});
test("business logic, payments, API function ceiling and no-auto-deploy safeguards stay unchanged",()=>{
  const unchanged=["api","app.js","i18n.js","publisher-ui.js","sw.js","supabase","vercel.json",
    "lib/stripe-test.js","lib/commercial-pro.js","lib/pro-access.js","lib/endgame-coach.js",
    "lib/endgame-coach-copy.js","lib/endgame-coach-evidence.js","lib/owner-statistics-menu.js","lib/owner-statistics-panel.js"];
  assert.equal(execFileSync("git",["--no-optional-locks","diff","--name-only","9273e16bda405edcccbdf96486322f8d0b7d58d3","--",...unchanged],{encoding:"utf8"}).trim(),"");
  assert.match(fs.readFileSync("lib/stripe-test.js","utf8"),/const precharge_country_guard=false;/);
  assert.equal(JSON.parse(fs.readFileSync("vercel.json","utf8")).git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
  assert.equal(fs.readdirSync("api").filter(name=>name.endsWith(".js")&&!name.startsWith("_")).length,12);
});
