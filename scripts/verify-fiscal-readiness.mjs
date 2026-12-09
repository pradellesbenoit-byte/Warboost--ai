import assert from "node:assert/strict";
import {test} from "node:test";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {BETA_FISCAL_COPY} from "../lib/beta-fiscal-copy.js";
import {TRUST_PAGE_SOURCE,TRUST_PAGE_COPY} from "../lib/trust-page-copy-data.js";
import {LANGUAGES} from "../i18n.js";
import {PRO_PLAN} from "../lib/stripe-test.js";
import {publicRequestKey} from "../lib/public-static-files.mjs";
import {trustPageSources} from "./trust-page-sources.mjs";

const read=path=>fs.readFileSync(path,"utf8");
const base="782f7593ae0d45580dd9ad952d8516e3d9bcd9db";
const draftPaths=["README.md","CGV_FR.md","MENTIONS_LEGALES_FR.md","CONFIDENTIALITE_FR.md"];
test("informative fiscal copy stays complete while the launch legal notice states the French VAT franchise",async()=>{
  const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
  assert.equal(locales.length,23);
  assert.deepEqual(Object.keys(BETA_FISCAL_COPY).sort(),[...locales].sort());
  const sources=await trustPageSources();
  assert.ok(sources.pages.legal.some(key=>sources.messages[key].includes("« TVA non applicable, article 293 B du CGI »")));
  // The former beta/TEST fiscal paragraph must not stay on any public trust page.
  for(const locale of locales)assert.ok(Object.values(TRUST_PAGE_COPY[locale]).every(text=>text!==BETA_FISCAL_COPY[locale]),locale);
  for(const locale of locales){
    const text=BETA_FISCAL_COPY[locale];
    assert.ok(text.includes("TVA non applicable, article 293 B du CGI"),locale);
    assert.match(text,/4[,.]99/);
    assert.doesNotMatch(text,/<script|\{[^}]+\}|mailto:/i);
  }
  assert.match(BETA_FISCAL_COPY.fr,/ni d’une TVA récupérable/);
  assert.match(BETA_FISCAL_COPY.fr,/aucune exonération mondiale/);
});
test("price remains exactly 499 EUR cents monthly and the public beta remains non-LIVE",()=>{
  assert.equal(PRO_PLAN.amount,499);assert.equal(PRO_PLAN.currency,"eur");assert.equal(PRO_PLAN.interval,"month");
  assert.match(read("legal.html"),/4,99 € TTC par mois/);assert.match(read("legal.html"),/Aucun paiement réel n’est disponible/);
  assert.match(read("docs/COMMERCIAL_FISCAL_READINESS_FR.md"),/Aucune tolérance 2027/);
});
test("even fully populated synthetic LIVE flags cannot bypass the precharge guard or call a provider",()=>{
  // Clean child environment: no workspace secrets, database or payment network.
  const env={
    WARBOOST_COMMERCIAL_MODE:"live",WARBOOST_LIVE_PAYMENTS_ENABLED:"true",
    WARBOOST_LIVE_TAX_READY:"true",WARBOOST_LIVE_AUTOMATIC_TAX_ENABLED:"true",
    WARBOOST_LIVE_APPROVED_BILLING_COUNTRIES:"FR",STRIPE_LIVE_TAX_CODE:"synthetic_tax",
    STRIPE_LIVE_SECRET_KEY:"sk_live_synthetic_not_a_credential",
    STRIPE_LIVE_WEBHOOK_SECRET:"synthetic_not_a_secret",
    STRIPE_LIVE_PRICE_PRO_MONTHLY:"price_synthetic",STRIPE_LIVE_PRODUCT_PRO:"prod_synthetic",
    SUPABASE_URL:"https://synthetic.invalid",SUPABASE_SERVICE_ROLE_KEY:"synthetic_not_a_credential",
    WARBOOST_APP_URL:"https://warboost.example",WARBOOST_LEGAL_BUSINESS_NAME:"Synthetic EI",
    WARBOOST_SUPPORT_EMAIL:"support@example.invalid",
    WARBOOST_TERMS_URL:"https://warboost.example/terms",WARBOOST_PRIVACY_URL:"https://warboost.example/privacy"
  };
  const script=`
    import assert from "node:assert/strict";
    import {commercialConfig,priceMatches} from "./lib/stripe-test.js";
    import {createCheckoutForUser} from "./lib/commercial-pro.js";
    let requests=0;globalThis.fetch=()=>{requests++;throw Error("NETWORK_FORBIDDEN")};
    const cfg=commercialConfig();
    assert.equal(cfg.activation_requirements.live.precharge_country_guard,false);
    assert.equal(cfg.live_payments_enabled,false);
    await assert.rejects(createCheckoutForUser({id:"synthetic"},{mode:"live"}),
      error=>error.code==="LIVE_ACTIVATION_REQUIREMENTS_MISSING");
    assert.equal(requests,0);
    const price={id:"price_synthetic",product:"prod_synthetic",unit_amount:499,currency:"eur",
      livemode:true,tax_behavior:"inclusive",type:"recurring",billing_scheme:"per_unit",
      recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
    assert.equal(priceMatches(price,"live"),true);
    assert.equal(priceMatches({...price,unit_amount:599},"live"),false);
    assert.equal(priceMatches({...price,tax_behavior:"exclusive"},"live"),false);
    console.log("synthetic LIVE denied before any network; unchanged inclusive 499 EUR-cent contract");
  `;
  const output=execFileSync(process.execPath,["--input-type=module","-e",script],{env,encoding:"utf8"});
  assert.match(output,/LIVE denied before any network/);
});
test("commercial drafts are not public routes and carry explicit missing-data warnings",()=>{
  for(const name of draftPaths){
    const path=`docs/commercial-drafts/${name}`,text=read(path);
    assert.match(text,/NON PUBLI|non publié/i);
    assert.equal(publicRequestKey("/"+path).status,403);
    assert.equal(fs.existsSync("web-dist/"+path),false);
    assert.ok(!read("scripts/build-web.mjs").includes(name));
  }
  const terms=read("docs/commercial-drafts/CGV_FR.md");
  for(const requirement of ["4,99 EUR","14 jours","Renoncer au contrat ici","Confirmer la rétractation","support durable","date et l’heure","Aucune renonciation automatique","garantie légale","médiateur","droits de juridiction"])
    assert.ok(terms.toLowerCase().replaceAll("’","'").includes(requirement.toLowerCase().replaceAll("’","'")),requirement);
});
test("fiscal qualification and missing operational rights remain explicit blockers, not a simulated implementation",()=>{
  const report=read("docs/COMMERCIAL_FISCAL_READINESS_FR.md");
  for(const requirement of ["37 500","41 250","10 000","100 000","B2B","OSS","autoliquidation","1er septembre 2026","1er septembre 2027","précontrôle","remboursement","non implémenté"])
    assert.ok(report.includes(requirement),requirement);
  assert.match(report,/aucune tolérance présumée/i);
  assert.match(report,/pas simplement déclarée/);
  assert.match(report,/aucun handler dédié/i);
  assert.match(read("docs/commercial-drafts/MENTIONS_LEGALES_FR.md"),/CM2C, 49 rue de Ponthieu, 75008 Paris/);
});
test("payment, security, PRO AI, scans, QG35 and owner statistics implementation are untouched",()=>{
  const paths=["api","lib/stripe-test.js","lib/commercial-pro.js","lib/billing-store.js","lib/pro-access.js",
    "app.js","lib/endgame-coach.js","lib/endgame-coach-copy.js","lib/endgame-coach-evidence.js",
    "lib/owner-statistics-menu.js","lib/owner-statistics-panel.js","lib/idle-lifecycle.js","supabase","vercel.json"];
  assert.equal(execFileSync("git",["--no-optional-locks","diff","--name-only",base,"--",...paths],{encoding:"utf8"}).trim(),"");
});
test("12 function ceiling and commercial no-auto-deploy guard remain in place",()=>{
  assert.equal(fs.readdirSync("api").filter(f=>f.endsWith(".js")&&!f.startsWith("_")).length,12);
  const config=JSON.parse(read("vercel.json"));
  assert.equal(config.git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
});
