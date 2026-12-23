// Public FREE launch on warboost.fr: scans stay free; PRO is optional, no TEST
// or purchase surface is rendered, and the API refuses every Stripe TEST path
// on the public hosts while the isolated test host keeps working.
// Synthetic only: PGlite fixture, mocked fetch, no network, no real account.
import vm from "node:vm";
import assert from "node:assert/strict";
import fs from "node:fs";
import {billingFixture,userA,userBeta,userFree} from "./billing-test-fixture.mjs";
import {LANGUAGES,translator} from "../i18n.js";
import {PUBLIC_OFFER_COPY,PUBLIC_LAUNCH_HOSTS,commercialSurface,isPublicLaunchHost,publicOfferCopy,PUBLIC_LEGAL_NOTICE_URL} from "../lib/public-offer.js";
import {commercialConfig} from "../lib/stripe-test.js";
import {entitlementForUser} from "../lib/pro-access.js";
import proHandler from "../api/pro.js";

let passed=0;
const test=async(name,fn)=>{await fn();passed++;console.log(`PUBLIC OFFER ✓ ${name}`)};
const read=p=>fs.readFileSync(p,"utf8");
const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
const FORBIDDEN=/\bTEST\b|Checkout|Après la bêta|After beta|sur invitation|invite only|Stripe/i;

async function call(host,id,{method="GET",query={},body=null,headers={}}={}){
  const url=new URL(`https://${host}/api/pro`);
  for(const [k,v] of Object.entries(query))url.searchParams.set(k,String(v));
  const h={host,authorization:`Bearer ${id}`,"x-warboost-beta-consent":"2026-09-05-safe-launch-v2",...headers};
  const opts={method,headers:h};
  if(method==="POST"){h["content-type"]="application/json";opts.body=JSON.stringify(body||{})}
  const r=await proHandler.fetch(new Request(url,opts));
  return {code:r.status,data:await r.json()};
}

await test("23 locales carry the public offer copy, without beta/TEST wording",async()=>{
  assert.equal(locales.length,23);
  assert.deepEqual(Object.keys(PUBLIC_OFFER_COPY).sort(),[...locales].sort());
  for(const locale of locales){
    const t=translator(locale),offer=publicOfferCopy(locale);
    for(const value of Object.values(offer))assert.ok(value&&!FORBIDDEN.test(value),`${locale}: ${value}`);
    assert.match(offer.price,/4[.,]99/);
    assert.equal(t("commercial_preview_title"),`WarBoost PRO · ${offer.status}`);
    for(const key of ["commercial_preview_title","commercial_preview_note","commercial_payment_not_ready","beta_release_label","beta_pro_short","beta_access_title","tagline"])
      assert.ok(!FORBIDDEN.test(t(key)),`${locale}.${key}: ${t(key)}`);
  }
  assert.equal(PUBLIC_OFFER_COPY.fr.status,"PRO en option");
  assert.equal(PUBLIC_OFFER_COPY.fr.price,"4,99 € TTC / mois");
  assert.match(PUBLIC_OFFER_COPY.fr.note,/Scans gratuits et illimités/);
  assert.match(PUBLIC_OFFER_COPY.fr.note,/renouvellement automatique/);
  assert.match(PUBLIC_OFFER_COPY.fr.note,/résiliation à tout moment/);
  assert.match(PUBLIC_OFFER_COPY.fr.note,/disponibilité du paiement est indiquée dans l’application/);
  const trustKeys=["public_trust_title","public_trust_credentials","public_trust_no_direct_access","public_trust_no_bot","public_trust_screenshots","public_trust_independent"];
  for(const locale of locales){
    const t=translator(locale);
    for(const key of trustKeys)assert.ok(t(key).trim()&&t(key)!==key,`${locale}.${key} must be localized`);
  }
});

await test("surface: public hosts never get TEST; LIVE needs a server-ready state; native stays native",async()=>{
  for(const host of ["warboost.fr","WWW.WARBOOST.FR","warboost.fr.","warboost.fr:443"])assert.ok(isPublicLaunchHost(host),host);
  for(const host of ["checkout-test.warboost.fr","beta.warboost.fr","localhost","evil-warboost.fr"])assert.equal(isPublicLaunchHost(host),false,host);
  assert.deepEqual([...PUBLIC_LAUNCH_HOSTS],["warboost.fr","www.warboost.fr"]);
  assert.equal(commercialSurface({mode:"test",host:"warboost.fr"}),"free");
  assert.equal(commercialSurface({mode:"test",host:"www.warboost.fr"}),"free");
  assert.equal(commercialSurface({mode:"test",host:"checkout-test.warboost.fr"}),"test");
  for(const mode of ["off","preview",undefined,"bogus"])assert.equal(commercialSurface({mode,host:"warboost.fr"}),"free");
  assert.equal(commercialSurface({mode:"live",liveReady:false,host:"warboost.fr"}),"free");
  assert.equal(commercialSurface({mode:"live",liveReady:true,host:"warboost.fr"}),"live");
  assert.equal(commercialSurface({mode:"test",host:"checkout-test.warboost.fr",native:true}),"native");
});

await test("PRO modal fallback, app rendering path, mediation link and cache bump",async()=>{
  const html=read("index.html"),app=read("app.js"),sw=read("sw.js"),mediation=read("lib/consumer-mediation.js");
  const pro=html.slice(html.indexOf('id="proSection"'),html.indexOf('id="proPortalBtn"')+200);
  assert.ok(!/·\s*TEST|Checkout|Après la bêta/.test(pro),"static PRO section must not show TEST/beta-only wording");
  assert.match(pro,/4,99 € TTC \/ mois/);assert.match(pro,/Abonnement mensuel/);assert.doesNotMatch(pro,/Conseils Saison avancés/);
  // The rendering path that overwrote the static fix: free surface returns
  // before any TEST label, portal, country or Checkout control is set.
  const render=app.slice(app.indexOf("function renderPro(){"),app.indexOf("function renderPro(){")+4000);
  const free=render.slice(render.indexOf('proCommercialSurface()==="free"'),render.indexOf("const live=proState.mode"));
  assert.ok(free.length>100);assert.ok(!/TEST|Checkout/.test(free));
  assert.match(free,/portalBtn\?\.classList\.add\("hidden"\)/);assert.match(free,/btn\.classList\.add\("hidden"\);btn\.disabled=true/);
  assert.match(free,/BÊTA GRATUITE/,"real beta grants stay visible");
  const source=app.split("\n").find(line=>line.startsWith("async function openProAction("));
  const ctx={cloudSession:{user:{id:"a"}},proState:{},isNativeWarBoost:false,proCommercialSurface:()=>"free",
    t:key=>key,proMessage:m=>ctx.message=m,openDrawer:name=>ctx.drawer=name};
  vm.runInNewContext(source,ctx);
  for(const portal of [false,true]){
    ctx.message=null;await ctx.openProAction(portal);assert.equal(ctx.message,"commercial_payment_not_ready");
  }
  ctx.proState.can_manage_live=true;ctx.message=null;
  await ctx.openProAction(false);assert.equal(ctx.message,"commercial_payment_not_ready");
  ctx.cloudSession=null;await ctx.openProAction(true);assert.equal(ctx.drawer,"account");
  assert.match(app,/result==="test-success"&&surface==="test"/);
  assert.match(app,/host:location\.hostname/);
  assert.match(mediation,/PUBLIC_LEGAL_NOTICE_URL/);assert.equal(PUBLIC_LEGAL_NOTICE_URL,"/legal.html?lang=fr&official=1");
  assert.match(sw,/free-launch-offer-r1/);assert.match(sw,/\/lib\/public-offer\.js/);
  assert.match(html,/offer=free-launch-offer-r1/);
  assert.ok(fs.existsSync("web-dist/lib/public-offer.js"),"run npm run build:web first");
});

const fixture=await billingFixture();
try{
  for(const p of fixture.migrations)await fixture.pg.exec(read(p));
  await test("isolated test host keeps Stripe TEST (fixture checkout and contract endpoints reachable)",async()=>{
    const get=await call("checkout-test.warboost.fr",userA);
    assert.equal(get.code,200);assert.equal(get.data.mode,"test");assert.equal(get.data.test_checkout_enabled,true);
    const checkout=await call("checkout-test.warboost.fr",userA,{method:"POST",body:{action:"checkout",billing_country:"FR"}});
    assert.equal(checkout.code,200,JSON.stringify(checkout.data));assert.ok(checkout.data.url);
    const contract=await call("checkout-test.warboost.fr",userA,{query:{action:"contract_test_document"}});
    assert.notEqual(contract.data.error,"TEST_COMMERCE_NOT_AVAILABLE");
  });
  for(const [label,extra] of [["Host warboost.fr",{host:"warboost.fr"}],["Host www.warboost.fr",{host:"www.warboost.fr"}],
    ["x-forwarded-host warboost.fr behind a test host",{host:"checkout-test.warboost.fr",headers:{"x-forwarded-host":"warboost.fr"}}]]){
    await test(`${label}: TEST mode reported OFF; checkout, portal, contract and TEST webhook refused`,async()=>{
      const host=extra.host,o={headers:extra.headers||{}};
      const before=fixture.calls.filter(c=>c.host==="api.stripe.com").length;
      const get=await call(host,userFree,o);
      assert.equal(get.code,200);assert.equal(get.data.mode,"off");
      assert.equal(get.data.test_checkout_enabled,false);assert.equal(get.data.test_payments_enabled,false);
      assert.equal(get.data.payments_enabled,false);assert.equal(get.data.live_payments_enabled,false);
      const checkout=await call(host,userFree,{...o,method:"POST",body:{action:"checkout",billing_country:"FR",mode:"test",test:true}});
      assert.equal(checkout.code,403);assert.equal(checkout.data.error,"SAFE_LAUNCH_PAYMENT_DISABLED");
      const portal=await call(host,userA,{...o,method:"POST",body:{action:"portal"}});
      assert.equal(portal.code,403);
      for(const r of [await call(host,userFree,{...o,query:{action:"contract_test_document"}}),
        await call(host,userFree,{...o,method:"POST",body:{action:"contract_test_accept"}})]){
        assert.equal(r.code,403);assert.equal(r.data.error,"TEST_COMMERCE_NOT_AVAILABLE");
      }
      const url=new URL(`https://${host}/api/pro?action=webhook&mode=test`);
      const hook=await proHandler.fetch(new Request(url,{method:"POST",headers:{host,...(extra.headers||{}),"stripe-signature":"t=1,v1=x"},body:"{}"}));
      assert.equal(hook.status,403);
      assert.equal(fixture.calls.filter(c=>c.host==="api.stripe.com").length,before,"no Stripe call on the public host");
    });
  }
  await test("canonical app URL warboost.fr disables TEST even for an unknown host; LIVE guards unchanged",async()=>{
    const old=process.env.WARBOOST_APP_URL;process.env.WARBOOST_APP_URL="https://warboost.fr";
    try{
      const cfg=commercialConfig();assert.equal(cfg.mode,"off");assert.equal(cfg.public_host_test_blocked,true);
      assert.equal(cfg.test_checkout_enabled,false);assert.equal(cfg.live_payments_enabled,false);
      const r=await call("preview.example",userFree,{method:"POST",body:{action:"checkout",billing_country:"FR"}});
      assert.equal(r.code,403);
    }finally{process.env.WARBOOST_APP_URL=old}
    assert.equal(commercialConfig().mode,"test");
    assert.equal(commercialConfig({requestHost:"warboost.fr"}).mode,"off");
  });
  await test("beta grants are preserved; a TEST subscription never unlocks PRO when TEST is off",async()=>{
    const beta=await call("warboost.fr",userBeta);
    assert.equal(beta.code,200);assert.equal(beta.data.pro_included,true);assert.equal(beta.data.active,true);
    // Give userA an active TEST subscription on the isolated test host.
    const customer=(await fixture.pg.query("select stripe_customer_id from warboost_billing_accounts where user_id=$1",[userA])).rows[0].stripe_customer_id;
    const subscription=fixture.sub(customer,"sub_public_offer");subscription.metadata={user_id:userA,warboost_checkout_model:"managed_payments"};
    fixture.subscriptions.set(subscription.id,subscription);
    const {processWebhook}=await import("../lib/commercial-pro.js");
    const event=fixture.event("checkout.session.completed",{object:"checkout.session",customer,subscription:subscription.id,
      client_reference_id:userA,mode:"subscription",payment_status:"paid",metadata:{warboost_checkout_model:"managed_payments"}});
    assert.equal((await processWebhook(...fixture.sign(event))).processed,true);
    const testEnt=await entitlementForUser({id:userA});
    const old=process.env.WARBOOST_COMMERCIAL_MODE;process.env.WARBOOST_COMMERCIAL_MODE="off";
    try{
      const offEnt=await entitlementForUser({id:userA});
      assert.notEqual(offEnt.source,"stripe","TEST subscriptions are worthless outside TEST mode");
      assert.equal(testEnt.source,"stripe","fixture TEST subscription active in TEST mode");assert.equal(testEnt.billing_test,true);
      const betaEnt=await entitlementForUser({id:userBeta});assert.equal(betaEnt.source,"beta");
      const free=await entitlementForUser({id:userFree});assert.equal(free.tier,"FREE");assert.equal(free.active,false);
    }finally{process.env.WARBOOST_COMMERCIAL_MODE=old}
  });
}finally{await fixture.restore?.()}
console.log(`PASS public free offer: ${passed} checks`);

// Execute the actual management handlers without a Stripe account or navigation.
const appSource=read('app.js');
const residenceSource=appSource.slice(appSource.indexOf('function renderResidenceControls()'),appSource.indexOf('function renderPro(){'));
const elements=[],requests=[];
const ctx={cloudSession:{user:{id:'owner'}},isNativeWarBoost:false,lang:'fr',proCommercialSurface:()=> 'free',
  proState:{can_manage_live:true,subscription:{status:'active'}},t:x=>x,authHeaders:x=>x,confirm:()=>false,
  $:id=>id==='#proSection'?{append:node=>elements.push(node)}:null,
  document:{createElement:()=>({children:[],append(n){this.children.push(n)},setAttribute(){},addEventListener(k,f){this[k]=f}})},
  fetchJsonBounded:async(path,options)=>{requests.push(JSON.parse(options.body));return {response:{ok:true},json:{cancel_at_period_end:true}}}};
vm.runInNewContext(residenceSource,ctx);ctx.renderResidenceControls();
const [notice,portal,move]=elements[0].children;
assert.match(notice.textContent,/déclarer tout changement/);assert.equal(portal.textContent,'pro_live_cancel');
await move.click({currentTarget:move});assert.equal(requests.length,0);
ctx.confirm=()=>true;await move.click({currentTarget:move});
assert.deepEqual(requests,[{action:'report_move',confirmed:true}]);assert.match(notice.textContent,/Renouvellement arrêté/);
assert.equal(move.disabled,true);console.log('PASS residence declaration UI, explicit confirmation and acknowledgement');
