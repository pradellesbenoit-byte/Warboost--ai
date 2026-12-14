import {readFile,writeFile} from "node:fs/promises";
import {TRUST_PAGE_COPY,TRUST_PAGE_UI} from "../lib/trust-page-copy-data.js";
import SUPPORT_COPY from "../lib/support-review-copy-data.js";
import {trustPageSources} from "./trust-page-sources.mjs";

const {pages,messages}=await trustPageSources();
const frenchOnly=new Set(["legal","privacy"]);
const copies=Object.fromEntries(Object.entries(TRUST_PAGE_COPY).map(([locale,copy])=>[
  locale,
  locale==="fr"?messages:Object.fromEntries(Object.entries(copy).filter(([key])=>
    ![...frenchOnly].some(page=>key.startsWith(`${page}_`))))
]));
const locales=Object.keys(copies);
if(!copies.fr||Object.keys(copies.fr).length!==Object.keys(messages).length)
  throw new Error("French official source was not fully materialized");
for(const locale of locales.filter(code=>code!=="fr")){
  for(const page of frenchOnly){
    if(Object.keys(copies[locale]).some(key=>key.startsWith(`${page}_`)))
      throw new Error(`French-only page leaked into ${locale}`);
  }
}
const source=`// Informative machine-assisted translations, not certified legal advice.\n`+
`// Legal and privacy pages remain French-only until complete reviewed translations exist.\n`+
`export const TRUST_PAGE_KEYS=${JSON.stringify(pages,null,2)};\n`+
`export const TRUST_PAGE_SOURCE=${JSON.stringify(messages,null,2)};\n`+
`export const TRUST_PAGE_COPY=${JSON.stringify(copies,null,2)};\n`+
`export const TRUST_PAGE_UI=${JSON.stringify(TRUST_PAGE_UI,null,2)};\n`;
await writeFile("lib/trust-page-copy-data.js",source);
console.log(`PASS synchronized ${Object.keys(messages).length} source blocks; ${locales.length-1} non-French locales keep legal/privacy pages on the complete French fallback.`);
