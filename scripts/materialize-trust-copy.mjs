import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {LANGUAGES} from "../i18n.js";
import {trustPageSources,TRUST_UI,SUPPORT_REVIEW_UI} from "./trust-page-sources.mjs";
const {pages,messages}=await trustPageSources();
const draft=JSON.parse(await readFile(process.argv[2],"utf8"));
const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
const input={...messages,...Object.fromEntries(Object.entries(TRUST_UI).map(([k,v])=>[`ui.${k}`,v])),
  ...Object.fromEntries(Object.entries(SUPPORT_REVIEW_UI).map(([k,v])=>[`support.${k}`,v]))};
const tags=s=>[...s.matchAll(/<[^>]+>/g)].map(m=>m[0]).sort();
const slots=s=>[...s.matchAll(/\{[a-zA-Z_]\w*\}/g)].map(m=>m[0]).sort();
// A month written as a word in French can legitimately be numeric in JA/ZH/KO.
const facts=(s,locale,datedBlock)=>{
  let text=s.replace(/<[^>]+>/g,"").normalize("NFKC");
  for(let month=1;datedBlock&&month<=12;month++){
    const date=new Date(Date.UTC(2026,month-1,15));
    const word=new Intl.DateTimeFormat(locale,{month:"long",day:"numeric",timeZone:"UTC"})
      .formatToParts(date).find(part=>part.type==="month")?.value;
    if(word&&!/\d/u.test(word)){
      const escaped=word.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
      text=text.replace(new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`,"gu"),String(month));
    }
  }
  return (text.match(/\d+(?:[.,]\d+)?/g)||[]).sort();
};
for(const locale of locales){
  assert.deepEqual(Object.keys(draft[locale]||{}).sort(),Object.keys(input).sort(),`${locale}: keys`);
  for(const [key,value]of Object.entries(input)){
    const translated=draft[locale][key];
    assert.equal(typeof translated,"string",`${locale}/${key}: string`);
    assert.ok(!value.trim()||translated.trim(),`${locale}/${key}: nonempty`);
    assert.deepEqual(tags(translated),tags(value),`${locale}/${key}: original tags, links and attributes`);
    assert.deepEqual(slots(translated),slots(value),`${locale}/${key}: placeholders`);
    const datedBlock=/\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4}/.test(value);
    assert.deepEqual(facts(translated,locale,datedBlock),facts(value,"fr",datedBlock),`${locale}/${key}: numeric facts`);
    if(value.includes("SUPPRIMER"))assert.equal((translated.match(/SUPPRIMER/g)||[]).length,(value.match(/SUPPRIMER/g)||[]).length,`${locale}/${key}: protocol token`);
    assert.ok(!/\[L\d+\]|<script|\bon\w+\s*=|javascript:/i.test(translated),`${locale}/${key}: unsafe output`);
  }
}
const body={},ui={},support={};
for(const locale of locales){
  body[locale]=Object.fromEntries(Object.keys(messages).map(key=>[key,draft[locale][key]]));
  ui[locale]=Object.fromEntries(Object.keys(TRUST_UI).map(key=>[key,draft[locale][`ui.${key}`]]));
  support[locale]=Object.fromEntries(Object.keys(SUPPORT_REVIEW_UI).map(key=>[key,draft[locale][`support.${key}`]]));
}
await writeFile("lib/trust-page-copy-data.js",`// Informative machine-assisted translations, not certified legal advice.\nexport const TRUST_PAGE_KEYS=${JSON.stringify(pages,null,2)};\nexport const TRUST_PAGE_SOURCE=${JSON.stringify(messages,null,2)};\nexport const TRUST_PAGE_COPY=${JSON.stringify(body,null,2)};\nexport const TRUST_PAGE_UI=${JSON.stringify(ui,null,2)};\n`);
await writeFile("lib/support-review-copy-data.js",`// Presentation only; no permissions or review evidence.\nexport default ${JSON.stringify(support,null,2)};\n`);
console.log(`PASS ${locales.length} variants, ${Object.keys(messages).length} document blocks, ${Object.keys(TRUST_UI).length} notices, ${Object.keys(SUPPORT_REVIEW_UI).length} support labels; original French source retained.`);
