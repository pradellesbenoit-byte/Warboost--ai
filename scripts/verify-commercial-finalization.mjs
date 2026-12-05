import assert from "node:assert/strict";
import {test} from "node:test";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {LANGUAGES} from "../i18n.js";
import {CM2C_FRENCH_TEXT,CM2C_URL,MEDIATION_TEXT,mediationCopy,mountPrecontractMediation} from "../lib/consumer-mediation.js";
import {TRUST_PAGE_KEYS,TRUST_PAGE_SOURCE,TRUST_PAGE_COPY} from "../lib/trust-page-copy-data.js";
import {prepareFrenchTestInvoice,FR_DECEMBER_2026_VAT_NOTICE} from "../lib/test-invoice-preparation.js";
import {publicRequestKey} from "../lib/public-static-files.mjs";
import {PUBLIC_LEGAL_NOTICE_URL,publicOfferCopy} from "../lib/public-offer.js";
const read=path=>fs.readFileSync(path,"utf8");
const text=html=>html.replace(/<[^>]*>/g,"");
const base="f5cc6391657ca9271768c0784732f4e92404a086";
const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
for(const locale of locales)test(`${locale}: CM2C public clause and precontract UI update without touching billing`,()=>{
  const copy=mediationCopy(locale);
  // The launch legal notice is French-only: French carries the clause verbatim,
  // other locales get the localized clause in the precontract UI below.
  if(locale==="fr")assert.ok(TRUST_PAGE_KEYS.legal.some(key=>TRUST_PAGE_COPY.fr[key]===copy));
  else assert.ok(TRUST_PAGE_KEYS.legal.every(key=>TRUST_PAGE_COPY[locale][key]===undefined));
  assert.ok(copy.includes(CM2C_URL));assert.ok(copy.includes("01 89 47 00 14"));
  assert.ok(copy.includes("49 rue de Ponthieu, 75008 Paris"));
  let active="fr",observerCallback,disconnected=false;
  const section={children:[],append(p){this.children.push(p);}};
  const doc={documentElement:{},getElementById(id){return id==="proSection"?section:null;},createElement(tag){return {tag,children:[],replaceChildren(...nodes){this.children=nodes;},remove(){this.removed=true;}};}};
  class Observer{constructor(callback){observerCallback=callback;}observe(root,options){assert.equal(root,doc.documentElement);assert.deepEqual(options.attributeFilter,["lang"]);}disconnect(){disconnected=true;}}
  const stop=mountPrecontractMediation({doc,getLocale:()=>active,Observer});
  active=locale;observerCallback();
  assert.equal(section.children.length,1);
  // The account panel carries a compact link to the official legal notice,
  // which holds the full clause (verified for French above and below).
  const [link]=section.children[0].children;
  assert.equal(section.children[0].children.length,1);assert.equal(link.tag,"a");
  assert.equal(link.href,PUBLIC_LEGAL_NOTICE_URL);assert.equal(link.textContent,publicOfferCopy(locale).legal);
  assert.equal(section.children[0].innerHTML,undefined);
  assert.equal(section.children[0].lang,locale);assert.equal(section.children[0].dir,locale==="ar"?"rtl":"ltr");
  stop();assert.equal(disconnected,true);assert.equal(section.children[0].removed,true);
});
test("French wording is verbatim across public/precontract notices and commercial drafts; no English fallback",()=>{
  assert.equal(locales.length,23);
  assert.deepEqual(Object.keys(MEDIATION_TEXT).sort(),[...locales].sort());
  assert.ok(TRUST_PAGE_KEYS.legal.some(key=>text(TRUST_PAGE_SOURCE[key])===CM2C_FRENCH_TEXT));
  assert.ok(text(read("legal.html")).includes(CM2C_FRENCH_TEXT));
  for(const path of ["docs/commercial-drafts/CGV_FR.md","docs/commercial-drafts/MENTIONS_LEGALES_FR.md"]){
    assert.ok(read(path).includes(CM2C_FRENCH_TEXT));assert.match(read(path),/19\/08\/2029/);
    assert.match(read(path),/BROUILLON NON PUBLIÉ/);
  }
  assert.throws(()=>mediationCopy("unknown"),RangeError);
  assert.match(read("index.html"),/mountPrecontractMediation/);
});
const input=()=>({
  mode:"test",country:"FR",taxRegime:"FR_FRANCHISE_CONFIRMED",invoiceDate:"2026-12-01",
  product:{id:"prod_synthetic",active:true,livemode:false,tax_code:"txcd_10105001"},
  price:{id:"price_synthetic",product:"prod_synthetic",active:true,livemode:false,unit_amount:499,currency:"eur",tax_behavior:"inclusive",type:"recurring",recurring:{interval:"month",interval_count:1,usage_type:"licensed"}}
});
test("French TEST preparation is 499 cents without a zero rate, automatic collection or fake invoice proof",()=>{
  const spec=prepareFrenchTestInvoice(input());
  assert.equal(spec.total_centimes,499);assert.equal(spec.currency,"eur");
  assert.equal(spec.legal_notice,FR_DECEMBER_2026_VAT_NOTICE);
  assert.equal(spec.candidate_draft_parameters.footer,FR_DECEMBER_2026_VAT_NOTICE);
  assert.deepEqual(spec.candidate_draft_parameters.default_tax_rates,[]);
  assert.equal(spec.candidate_draft_parameters.auto_advance,false);
  assert.equal(spec.tax_rate_id,null);assert.equal(spec.provider_invoice_id,null);
  assert.equal(spec.charge_authorized,false);
  assert.equal(spec.status,"TEST_PARAMETERS_ONLY_NOT_AN_ISSUED_INVOICE");
  assert.ok(spec.missing_before_issuance.includes("DURABLE_CONTRACT_DELIVERY"));
  assert.ok(Object.isFrozen(spec));
});
for(const [name,change,code] of [
  ["LIVE",x=>{x.mode="live";},"TEST_MODE_REQUIRED"],
  ["LIVE price",x=>{x.price.livemode=true;},"TEST_MODE_REQUIRED"],
  ["LIVE product",x=>{x.product.livemode=true;},"TEST_MODE_REQUIRED"],
  ["foreign taxable operation",x=>{x.country="DE";x.taxRegime="DESTINATION_VAT";},"FRENCH_FRANCHISE_SCOPE_REQUIRED"],
  ["unconfirmed French exemption",x=>{x.taxRegime=null;},"FRENCH_FRANCHISE_SCOPE_REQUIRED"],
  ["2027 reference",x=>{x.invoiceDate="2027-01-01";},"INVOICE_LEGAL_REFERENCE_DATE_UNVALIDATED"],
  ["unreviewed earlier date",x=>{x.invoiceDate="2026-11-30";},"INVOICE_LEGAL_REFERENCE_DATE_UNVALIDATED"],
  ["invalid date",x=>{x.invoiceDate="2026-12-32";},"INVOICE_LEGAL_REFERENCE_DATE_UNVALIDATED"],
  ["unexpected extra charge",x=>{x.price.unit_amount=599;},"TEST_PRICE_CONTRACT_MISMATCH"],
  ["exclusive price",x=>{x.price.tax_behavior="exclusive";},"TEST_PRICE_CONTRACT_MISMATCH"],
  ["wrong currency",x=>{x.price.currency="usd";},"TEST_PRICE_CONTRACT_MISMATCH"],
  ["different product",x=>{x.price.product="prod_other";},"TEST_PRICE_CONTRACT_MISMATCH"],
  ["inactive product",x=>{x.product.active=false;},"TEST_PRICE_CONTRACT_MISMATCH"],
  ["nonmonthly recurrence",x=>{x.price.recurring.interval="year";},"TEST_PRICE_CONTRACT_MISMATCH"],
  ["tax code difference requiring review",x=>{x.product.tax_code="txcd_other";},"TEST_PRODUCT_TAX_CODE_REVIEW_REQUIRED"]
])test(`Invoice preparation refuses ${name}`,()=>{
  const fixture=input();change(fixture);
  assert.throws(()=>prepareFrenchTestInvoice(fixture),error=>error.code===code);
});
test("existing TEST portal is account-scoped and rejects non-TEST/unsafe results; cancellation preserves access until expiry",()=>{
  // Existing implementation, clean subprocess, synthetic credentials and fake
  // HTTP only. No real cancellation, invoice, subscription or refund is made.
  const env={WARBOOST_COMMERCIAL_MODE:"test",STRIPE_SECRET_KEY:"sk_test_synthetic_not_a_credential",STRIPE_WEBHOOK_SECRET:"synthetic",
    STRIPE_PRICE_PRO_MONTHLY:"price_synthetic",STRIPE_PRODUCT_PRO:"prod_synthetic",
    SUPABASE_URL:"https://billing-store.example",SUPABASE_SERVICE_ROLE_KEY:"synthetic",
    WARBOOST_APP_URL:"https://warboost.example"};
  const code=`
    import assert from "node:assert/strict";
    import {createPortalForUser,subscriptionActive} from "./lib/commercial-pro.js";
    import {commercialConfig} from "./lib/stripe-test.js";
    let reply="ok",requests=[];
    globalThis.fetch=async(url,options={})=>{
      const u=new URL(url);requests.push({path:u.pathname,method:options.method||"GET"});
      if(u.origin==="https://billing-store.example"){
        const id=u.searchParams.get("user_id")?.slice(3);
        return Response.json(id==="missing"?[]:[{user_id:id,stripe_customer_id:"cus_"+id}]);
      }
      assert.equal(u.origin,"https://api.stripe.com");assert.equal(u.pathname,"/v1/billing_portal/sessions");
      assert.equal(options.method,"POST");
      const p=new URLSearchParams(options.body);
      assert.ok(["cus_alpha","cus_beta"].includes(p.get("customer")));
      assert.equal(p.get("return_url"),"https://warboost.example/?billing=test-portal-return");
      return Response.json({url:reply==="unsafe"?"https://unsafe.invalid/session":"https://billing.stripe.com/session/synthetic",livemode:reply==="live"});
    };
    const one=await createPortalForUser({id:"alpha"},{mode:"test"});
    assert.equal(one.test,true);await createPortalForUser({id:"beta"},{mode:"test"});
    await assert.rejects(createPortalForUser({id:"missing"},{mode:"test"}),e=>e.code==="BILLING_CUSTOMER_MISSING");
    reply="live";await assert.rejects(createPortalForUser({id:"alpha"},{mode:"test"}),e=>e.code==="STRIPE_TEST_OBJECT_REQUIRED");
    reply="unsafe";await assert.rejects(createPortalForUser({id:"alpha"},{mode:"test"}),e=>e.code==="BILLING_PORTAL_URL_MISSING");
    const row={livemode:false,plan:"pro",status:"active",stripe_price_id:"price_synthetic",stripe_product_id:"prod_synthetic",cancel_at_period_end:true,current_period_end:"2026-12-31T00:00:00Z"};
    const before=JSON.stringify(row);
    assert.equal(subscriptionActive(row,Date.parse("2026-12-01")),true);
    assert.equal(subscriptionActive(row,Date.parse("2026-12-31")),false);
    assert.equal(JSON.stringify(row),before);
    assert.ok(requests.every(r=>r.method==="GET"||r.path==="/v1/billing_portal/sessions"));
    assert.equal(commercialConfig().live_payments_enabled,false);
    console.log("PASS synthetic portal/account isolation, URL/mode rejection, expiry rules; no financial operation");
  `;
  assert.match(execFileSync(process.execPath,["--input-type=module","-e",code],{env,encoding:"utf8"}),/PASS synthetic portal/);
});
test("unchanged authorized operator address, private drafts, 12 routes and closed LIVE guard",()=>{
  assert.equal(read("lib/legal-operator-address.js"),execFileSync("git",["--no-optional-locks","show",base+":lib/legal-operator-address.js"],{encoding:"utf8"}));
  for(const name of ["CGV_FR.md","MENTIONS_LEGALES_FR.md","CONFIDENTIALITE_FR.md"]){
    const path="docs/commercial-drafts/"+name;
    assert.equal(publicRequestKey("/"+path).status,403);
    assert.match(read(path),/BROUILLON NON PUBLIÉ/);
  }
  const unchanged=["api","app.js","lib/stripe-test.js","lib/commercial-pro.js","lib/billing-store.js",
    "lib/pro-access.js","lib/owner-statistics-menu.js","lib/owner-statistics-panel.js","lib/endgame-coach.js","supabase","vercel.json"];
  assert.equal(execFileSync("git",["--no-optional-locks","diff","--name-only",base,"--",...unchanged],{encoding:"utf8"}).trim(),"");
  assert.match(read("lib/stripe-test.js"),/const precharge_country_guard=false;/);
  assert.equal(JSON.parse(read("vercel.json")).git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
  assert.equal(fs.readdirSync("api").filter(p=>p.endsWith(".js")&&!p.startsWith("_")).length,12);
});
