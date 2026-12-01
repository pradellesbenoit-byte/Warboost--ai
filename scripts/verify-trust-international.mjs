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
import {BETA_FISCAL_COPY} from "../lib/beta-fiscal-copy.js";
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
for(const locale of locales){
  test(`${locale}: all four real policy documents, notices, links, numbers and RTL`,()=>{
    assert.deepEqual(Object.keys(TRUST_PAGE_COPY[locale]).sort(),Object.keys(sources.messages).sort());
    assert.deepEqual(Object.keys(TRUST_PAGE_UI[locale]).sort(),Object.keys(TRUST_UI).sort());
    assert.deepEqual(Object.keys(SUPPORT_COPY[locale]).sort(),Object.keys(SUPPORT_REVIEW_UI).sort());
    for(const page of Object.keys(TRUST_PAGE_KEYS)){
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
test("French official text and links stay intact except the approved fiscal notice, operator address and CM2C clause",async()=>{
  assert.deepEqual(TRUST_PAGE_SOURCE,sources.messages);
  const strip=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,"");
  for(const page of Object.keys(TRUST_PAGE_KEYS)){
    const original=execFileSync("git",["--no-optional-locks","show",`678a33d:${page}.html`],{encoding:"utf8"});
    const previousFiscal="<strong>TVA, montant TTC final et factures : non finalisés pour une vente réelle.</strong> Les factures test ne sont pas présentées comme des factures commerciales définitives.";
    if(page==="legal")assert.equal(original.split(previousFiscal).length,2,"only the known fiscal paragraph is allowed to change");
    const previousIdentity="Identité légale du vendeur, forme juridique, adresse, immatriculation/SIREN/SIRET et responsable de publication.";
    if(page==="legal")assert.equal(original.split(previousIdentity).length,2,"only the known legal identity entry may receive the authorized address");
    const previousMediation="Médiation, droit applicable et règlement des différends à valider.";
    if(page==="legal")assert.equal(original.split(previousMediation).length,2);
    const expected=page==="legal"?original.replace(previousFiscal,BETA_FISCAL_COPY.fr).replace(previousIdentity,previousIdentity+" "+legalOperatorAddressCopy("fr")).replace(previousMediation,mediationCopy("fr")):original;
    assert.equal(strip(await readFile(page+".html","utf8")),strip(expected));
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
