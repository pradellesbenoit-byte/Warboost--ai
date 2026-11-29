import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {LANGUAGES,translationCatalogue} from "../i18n.js";
import {API_COPY_SOURCE} from "../lib/api-copy-source.js";
import {unexpectedLatinSegments,sharedEnglishPhrases} from "./lib/translation-quality.mjs";

// Comprehensive candidates, not automatic evidence of a mistranslation.
// Literal source quotes, data examples and native cognates need review too.
const base=translationCatalogue("en-GB"),findings=[];
for(const [locale]of LANGUAGES){
  if(locale==="auto"||locale.startsWith("en"))continue;
  const apiFile=`lib/locales/api-copy-${locale}.js`;
  const dictionaries=[{scope:"catalogue",messages:translationCatalogue(locale),source:base}];
  if(fs.existsSync(apiFile))dictionaries.push({scope:"api",
    messages:(await import(pathToFileURL(path.resolve(apiFile)).href)).default,
    source:Object.fromEntries(Object.entries(API_COPY_SOURCE).map(([key,row])=>[key,row.english]))});
  for(const {scope,messages,source}of dictionaries){
    for(const [key,text]of Object.entries(messages)){
      const latin=unexpectedLatinSegments(locale,text,{key,source:source[key]}),
        phrases=sharedEnglishPhrases(locale,source[key]||"",text,key);
      if(latin.length||phrases.length)findings.push({locale,scope,key,source:source[key],text,latin,phrases});
    }
  }
}
const target=process.argv.indexOf("--output"),file=target>=0?process.argv[target+1]:null;
if(file){
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(findings,null,2)+"\n");
}
console.log(JSON.stringify({review_candidates:findings.length,
  by_locale:Object.fromEntries([...new Set(findings.map(row=>row.locale))].map(locale=>[
    locale,findings.filter(row=>row.locale===locale).length])),
  note:"Candidates are not confirmed defects or a commercial-readiness certificate."},null,2));
