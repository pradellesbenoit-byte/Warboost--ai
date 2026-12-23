import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import {LANGUAGES,dirFor} from "../i18n.js";
import {trustPageSources,TRUST_UI,SUPPORT_REVIEW_UI} from "./trust-page-sources.mjs";
import {TRUST_PAGE_KEYS,TRUST_PAGE_COPY,TRUST_PAGE_SOURCE,TRUST_PAGE_UI} from "../lib/trust-page-copy-data.js";
import SUPPORT_COPY from "../lib/support-review-copy-data.js";
import {supportReviewCopy} from "../lib/support-review-copy.js";
import {renderTrustPage} from "../trust-pages.js";
import {legalOperatorAddressCopy} from "../lib/legal-operator-address.js";
import {mediationCopy} from "../lib/consumer-mediation.js";
import {mountAccountDeletion,renderAccountDeletionCopy} from "../lib/account-deletion-ui.js";
import {createPublicStaticFiles} from "../lib/public-static-files.mjs";
const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
const sources=await trustPageSources();
class Element{
  constructor(html=""){this.innerHTML=html;this.textContent="";this.dataset={};this.listeners={};this.children=[];this.parentElement=null;}
  setAttribute(key,value){this[key]=value;}
  append(...children){this.children.push(...children);}
  prepend(...children){this.children.unshift(...children);}
  before(node){this.previous=node;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  showModal(){this.open=true;} close(){this.open=false;} focus(){}
  async fire(type="click"){return this.listeners[type]?.({currentTarget:this,preventDefault(){}});}
  querySelector(){return null;}
}
function pageDom(page){
  const nodes=TRUST_PAGE_KEYS[page].map(key=>new Element(TRUST_PAGE_SOURCE[key]));
  const main=new Element(),result=new Element();
  return {nodes,main,result,documentElement:{},querySelectorAll:selector=>nodes.filter((_,index)=>
    TRUST_PAGE_KEYS[page][index].includes("_extra_")===selector.startsWith("strong,th,")),
    querySelector:selector=>selector==="main"?main:selector==="nav"?nodes[1]:null,
    createElement:()=>new Element(),getElementById:()=>result};
}
function deletionDom(){
  const ids=["accountDeletionDialog","accountDeletionStatus","accountDeletionFirst","accountDeletionSecond","accountDeletionConfirm",
    "deleteAccountBtn","accountDeletionCancel","accountDeletionPrepare","accountDeletionUnderstood","accountDeletionWord"];
  const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
  const texts=Object.keys(SUPPORT_REVIEW_UI).filter(key=>key.startsWith("delete.")).map(key=>{
    const node=new Element();node.dataset.deleteCopy=key.slice(7);return node;
  });
  return {elements,texts,getElementById:id=>elements[id],querySelectorAll:()=>texts};
}
// legal.html and privacy.html were rewritten in French for the free public
// launch (5 December 2026); no reviewed translation exists yet. Every other
// locale must refuse them as a whole and point to the official French text.
const FRENCH_ONLY_PAGES=["legal","privacy"];
const TRANSLATED_PAGES=Object.keys(TRUST_PAGE_KEYS).filter(page=>!FRENCH_ONLY_PAGES.includes(page));
for(const locale of locales){
  test(`${locale}: translated policy documents, notices, links, numbers and RTL; French-only launch pages refused as a whole`,()=>{
    const expectedPages=locale==="fr"?Object.keys(TRUST_PAGE_KEYS):TRANSLATED_PAGES;
    assert.deepEqual(Object.keys(TRUST_PAGE_COPY[locale]).sort(),expectedPages.flatMap(page=>TRUST_PAGE_KEYS[page]).sort());
    assert.deepEqual(Object.keys(TRUST_PAGE_UI[locale]).sort(),Object.keys(TRUST_UI).sort());
    assert.deepEqual(Object.keys(SUPPORT_COPY[locale]).sort(),Object.keys(SUPPORT_REVIEW_UI).sort());
    for(const page of FRENCH_ONLY_PAGES.filter(()=>locale!=="fr")){
      const dom=pageDom(page);
      assert.equal(renderTrustPage({doc:dom,locale,page}),false);
      assert.equal(dom.main.hidden,true);
      assert.equal(dom.main.previous.children[0].textContent,TRUST_PAGE_UI[locale].unavailable);
      assert.equal(dom.main.previous.children[1].href,`/${page}.html?lang=fr&official=1`);
      TRUST_PAGE_KEYS[page].forEach((key,index)=>assert.equal(dom.nodes[index].innerHTML,TRUST_PAGE_SOURCE[key]));
    }
    for(const page of expectedPages){
      const dom=pageDom(page);
      assert.equal(renderTrustPage({doc:dom,locale,page}),true);
      assert.equal(dom.documentElement.lang,locale);assert.equal(dom.documentElement.dir,dirFor(locale));
      TRUST_PAGE_KEYS[page].forEach((key,index)=>{
        assert.equal(dom.nodes[index].innerHTML,TRUST_PAGE_COPY[locale][key]);
        assert.doesNotMatch(dom.nodes[index].innerHTML,/\[L\d+\]|<script|\bon\w+=/);
        const nativeEnglishSource=locale.startsWith("en")&&TRUST_PAGE_SOURCE[key].startsWith("WarBoost is independent from Last War/FUNFLY.");
        if(locale!=="fr"&&!nativeEnglishSource&&(TRUST_PAGE_SOURCE[key].length>45||key.includes("_extra_")))assert.notEqual(dom.nodes[index].innerHTML,TRUST_PAGE_SOURCE[key],`untranslated ${locale}/${key}`);
      });
      assert.equal(dom.main.children[0].children[0].textContent,TRUST_PAGE_UI[locale].notice);
    }
    assert.match(TRUST_PAGE_COPY[locale]["delete-account_8"],/<strong>SUPPRIMER<\/strong>/);
    assert.ok(supportReviewCopy(locale,"heroField",{field:"EX",slot:3}).includes("EX"));
  });
  test(`${locale}: actual deletion DOM clicks, localized errors, no successful deletion or account write`,async()=>{
    const root=deletionDom(),e=root.elements;let requests=[],failures=0,deleted=0,reply="prepare";
    const originalFetch=globalThis.fetch;
    globalThis.fetch=async(url,options)=>{
      requests.push(JSON.parse(options.body));assert.equal(url,"/api/support");
      if(reply==="expired")return {ok:false,status:400,json:async()=>({error:"CONFIRMATION_EXPIRED",message:"UNTRUSTED FOREIGN TEXT"})};
      return {ok:true,json:async()=>reply==="prepare"?{challenge:"synthetic-challenge"}:{}};
    };
    try{
      mountAccountDeletion({root,getLocale:()=>locale,getSession:()=>({user:{id:"synthetic-owner"},access_token:"synthetic-token"}),
        onFailure:()=>failures++,onDeleted:()=>deleted++});
      await e.deleteAccountBtn.fire();renderAccountDeletionCopy(root,locale);
      for(const node of root.texts)assert.equal(node.textContent,supportReviewCopy(locale,"delete."+node.dataset.deleteCopy));
      await e.accountDeletionPrepare.fire();
      assert.equal(e.accountDeletionStatus.textContent,supportReviewCopy(locale,"delete.check"));assert.equal(requests.length,0);
      e.accountDeletionUnderstood.checked=true;await e.accountDeletionPrepare.fire();
      assert.equal(e.accountDeletionStatus.textContent,supportReviewCopy(locale,"delete.second"));
      e.accountDeletionWord.value="DELETE";await e.accountDeletionConfirm.fire();assert.equal(requests.length,1);
      assert.equal(e.accountDeletionStatus.textContent,supportReviewCopy(locale,"delete.exact"));
      e.accountDeletionWord.value="SUPPRIMER";reply="unconfirmed";await e.accountDeletionConfirm.fire();
      assert.equal(requests[1].confirmation,"SUPPRIMER");assert.equal(requests[1].challenge,"synthetic-challenge");
      assert.equal(deleted,0);assert.equal(failures,1);
      assert.equal(e.accountDeletionStatus.textContent,supportReviewCopy(locale,"delete.unconfirmed")+" "+supportReviewCopy(locale,"delete.interrupted"));
      await e.deleteAccountBtn.fire();e.accountDeletionUnderstood.checked=true;reply="expired";await e.accountDeletionPrepare.fire();
      assert.equal(e.accountDeletionStatus.textContent,supportReviewCopy(locale,"delete.expired"));
      assert.ok(!e.accountDeletionStatus.textContent.includes("UNTRUSTED"));
    }finally{globalThis.fetch=originalFetch;}
  });
}
test("French official text: source translation stays synchronized and launch pages carry the required facts",async()=>{
  assert.deepEqual(TRUST_PAGE_SOURCE,sources.messages);
  const strip=html=>(html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/)?.[1]||html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,"");
  for(const page of TRANSLATED_PAGES){
    const original=execFileSync("git",["--no-optional-locks","show",`678a33d:${page}.html`],{encoding:"utf8"});
    const previousStripe="<strong>Stripe</strong> : préparation TEST seulement, si activée. Cette passe ne change aucun paiement ; pas d’accès au compte Last War.";
    const launchStripe="<strong>Stripe</strong> : les paiements de l’abonnement WarBoost PRO sont traités par Stripe lorsque l’abonnement est disponible. Scans gratuits et illimités. PRO optionnel : 4,99 € TTC/mois, renouvellement automatique, résiliable à tout moment. La disponibilité du paiement est indiquée dans l’application.";
    if(page==="security")assert.equal(original.split(previousStripe).length,2,"only the known Stripe TEST entry may change");
    const expected=page==="security"?original.replace(previousStripe,launchStripe):original;
    assert.equal(strip(await readFile(page+".html","utf8")),strip(expected));
  }
  const legal=await readFile("legal.html","utf8"),privacy=await readFile("privacy.html","utf8"),cgv=await readFile("cgv.html","utf8");
  const security=await readFile("security.html","utf8");
  assert.match(legal,/mise à jour du 19 décembre 2026/);
  assert.match(privacy,/mise à jour du 14 décembre 2026/);
  assert.match(legal,/<a href="\/cgv\.html">conditions générales de vente en vigueur<\/a>/);
  assert.ok(Object.values(TRUST_PAGE_SOURCE).some(value=>value.includes('href="/cgv.html"')),
    "the existing CGV link must be included in the synchronized translation source");
  assert.ok(TRUST_PAGE_COPY.fr.legal_18.includes('href="/cgv.html"'),
    "the French official page must use the synchronized CGV link");
  assert.ok(FRENCH_ONLY_PAGES.every(page=>page==="legal"||page==="privacy"));
  assert.ok(locales.filter(locale=>locale!=="fr").every(locale=>
    !Object.keys(TRUST_PAGE_COPY[locale]).some(key=>key.startsWith("legal_")||key.startsWith("privacy_"))),
  "unavailable legal translations must continue to use the complete French fallback");
  assert.doesNotMatch(cgv,/<meta name="robots" content="noindex"/);
  const cgvText=cgv.replace(/&#x27;/g,"'");
  assert.match(cgvText,/en vigueur à compter du 19 décembre 2026/);
  assert.doesNotMatch(cgvText,/il n’est pas en vigueur|relecture juridique restant à effectuer/);
  assert.match(cgvText,/déclarer tout changement de pays de résidence avant la prochaine échéance/);
  for(const fact of ["uniquement cette compatibilité","ni licencié","aucun achat dans le jeu","ni un outil de triche",
    "fichiers qu'il est autorisé","données concernant des tiers sont limitées au strict nécessaire","support@warboost.fr",
    "mesures appropriées","sans limiter les droits et recours"])
    assert.ok(cgvText.includes(fact),`CGV fact missing: ${fact}`);
  for(const fact of ["Benoit Pradelles, entrepreneur individuel (EI), nom commercial WarBoost","SIREN 108855875","SIRET 10885587500010",
    legalOperatorAddressCopy("fr").match(/<bdi dir="ltr">[^<]+<\/bdi>/)[0],"support@warboost.fr","06 08 22 45 27","+33 6 08 22 45 27",
    "Directeur de la publication : Benoit Pradelles","Vercel Inc.","440 N Barranca Ave #4133, Covina, CA 91723","4,99 € TTC par mois",
    "renouvellement automatique",mediationCopy("fr").replace(/https:\/\/www\.cm2c\.net\/declarer-un-litige\.php$/,""),"ni affilié, ni sponsorisé, ni approuvé par FUNFLY",
    "mise à jour du 19 décembre 2026","uniquement cette compatibilité","aucune licence ou approbation n’est revendiquée",
    "aucune triche","aucun achat dans le jeu","fichiers que l’utilisateur est autorisé à transmettre",
    "données concernant des tiers doivent être limitées au strict nécessaire","signalement","sans limiter les droits et recours légaux"])
    assert.ok(legal.includes(fact),`legal notice fact missing: ${fact}`);
  for(const fact of ["Responsable du traitement","support@warboost.fr","Bases légales","exécution du contrat","intérêt légitime",
    "Données saisies par les R4/R5 sur les membres","Supabase","Vercel","OpenAI","Durées de conservation","https://www.cnil.fr/fr/plaintes",
    "portabilité","n’a pas encore vérifié la région effective","indépendant de Last War/FUNFLY",
    "mise à jour du 14 décembre 2026","recadre ou masque les données privées non nécessaires",
    "fichiers que tu es autorisé à transmettre","limiter les données de tiers au strict nécessaire",
    "limiter leur partage au strict nécessaire","Stripe","4,99 € TTC/mois","renouvellement automatique",
    "La disponibilité du paiement est indiquée dans l’application"])
    assert.ok(privacy.toLowerCase().includes(fact.toLowerCase()),`privacy fact missing: ${fact}`);
  assert.match(security,/les paiements de l’abonnement WarBoost PRO sont traités par Stripe lorsque l’abonnement est disponible/);
  assert.match(security,/La disponibilité du paiement est indiquée dans l’application/);
  assert.doesNotMatch(`${security}\n${privacy}`,/aucun paiement n’est traité aujourd’hui|offre PRO payante ouvre|futur PRO/i);
  for(const html of [legal,privacy,await readFile("security.html","utf8")])
    assert.doesNotMatch(html,/Stripe TEST|préparation TEST|Checkout · TEST|À COMPLÉTER AVANT LIVE/);
  for(const page of Object.keys(TRUST_PAGE_KEYS)){
    const dom=pageDom(page);
    assert.equal(renderTrustPage({doc:dom,locale:"fr",page,official:true}),true);
    TRUST_PAGE_KEYS[page].forEach((key,index)=>assert.equal(dom.nodes[index].innerHTML,TRUST_PAGE_SOURCE[key]));
  }
});
test("changed source refuses partial translation and points to explicit French reference",()=>{
  const dom=pageDom("privacy");dom.nodes[2].innerHTML="A changed policy needs a fresh translation";
  assert.equal(renderTrustPage({doc:dom,locale:"ja",page:"privacy"}),false);
  assert.equal(dom.main.hidden,true);assert.equal(dom.main.previous.children[0].textContent,TRUST_PAGE_UI.ja.unavailable);
});
test("real preview allowlist serves trust-page modules and dashboard, never private server code",async()=>{
  const files=await createPublicStaticFiles(process.cwd());
  for(const name of ["/trust-pages.js","/lib/trust-page-copy-data.js","/lib/support-review-copy.js","/admin-analytics.html","/admin-analytics.js"])
    assert.ok(files.has(name),`public module absent: ${name}`);
  for(const name of ["/server/admin-analytics.js","/api/support.js","/generated-artifacts/trust-translations.json"])
    assert.equal(files.has(name),false);
});
test("every visible source text is covered, including standalone warnings and table cells",async()=>{
  for(const page of Object.keys(TRUST_PAGE_KEYS)){
    const remainder=(await readFile(page+".html","utf8"))
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g,"")
      .replace(/<(title|nav|h[1-6]|p|li|button|label|pre|footer)(\s[^>]*)?>([\s\S]*?)<\/\1>/g,"")
      .replace(/<(strong|th|td|dt|dd|caption|summary)(\s[^>]*)?>([\s\S]*?)<\/\1>/g,"")
      .replace(/<[^>]*>/g,"").trim();
    assert.equal(remainder,"",`uncovered text in ${page}: ${remainder}`);
  }
});
test("sign-up form shows controller information with accessible privacy and legal links in every language",async()=>{
  const {SIGNUP_PRIVACY_NOTICE,mountSignupPrivacyNotice}=await import("../lib/signup-privacy-notice.js");
  assert.deepEqual(Object.keys(SIGNUP_PRIVACY_NOTICE).sort(),[...locales].sort());
  const index=await readFile("index.html","utf8");
  const template=index.match(/<template id="authLoggedOutTemplate">([\s\S]*?)<\/template>/)[1];
  assert.match(template,/<p class="privacyText signupPrivacyNotice" data-signup-privacy><span>[^<]+<\/span> <a href="\/privacy.html">[^<]+<\/a> · <a href="\/legal.html">[^<]+<\/a><\/p>/);
  assert.match(index,/mountSignupPrivacyNotice\(\{doc:document,getLocale:/);
  for(const locale of locales){
    const [text,privacy,legal]=SIGNUP_PRIVACY_NOTICE[locale];
    assert.match(text,/Benoit Pradelles EI\s?[(（]WarBoost[)）]/,locale);assert.ok(privacy&&legal&&privacy!==legal,locale);
    const made=[];const box={dataset:{},replaceChildren(...nodes){this.children=nodes;}};
    let lang=locale,callback;
    const doc={documentElement:{},querySelectorAll:()=>[box],createTextNode:text=>({text}),createElement:tag=>{const node={tag};made.push(node);return node;}};
    class Observer{constructor(fn){callback=fn;}observe(){}disconnect(){}}
    mountSignupPrivacyNotice({doc,getLocale:()=>lang,Observer});
    assert.equal(box.children[0].textContent,text+" ");
    assert.deepEqual([box.children[1].href,box.children[1].textContent],["/privacy.html",privacy]);
    assert.deepEqual([box.children[3].href,box.children[3].textContent],["/legal.html",legal]);
    assert.equal(box.dir,locale==="ar"?"rtl":"ltr");
    lang="unknown";callback();assert.equal(box.lang,"fr");
  }
});
