import {HERO_CATALOG} from "../../lib/heroes.js";
import {createHash} from "node:crypto";
import {TRANSLATION_DATA_QUOTES} from "../fixtures/translation-data-quotes.mjs";

// A review aid over every string, not a claim that script detection can
// establish idiomatic language. Latin-script languages also require review.
const NON_LATIN=new Set(["ja","zh","ko","ru","uk","ar","th","el"]);
const BRANDS=["Last War Survival","LastWar: Survival","Last War: Survival","Last War Vault","Last War","LastWar","WarBoost",
  "WarBoost Scan","WarBoost Vision","WarBoost Cloud",
  "FUNFLY PTE. LTD.","FUNFLY PTE LTD","Microsoft Excel","Excel","Supabase Auth","Replit Auth",
  "Google Play","App Store","Google","Apple","Samsung","Android","iOS","Capacitor",
  "Stripe","Supabase","Vercel","GitHub","Replit","OpenAI","Discord","YouTube","Reddit"];
const TECHNICAL=new Set(["PRO","FREE","VIP","UR","SSR","SR","VS","PVP","PVE","DPS",
  "HP","ATK","DEF","AOE","DMG","EXP","XP","AP","OCR","API","UI","ID","IDS",
  "JSON","CSV","PDF","HTML","JPEG","JPG","PNG","WEBP","HEIC","HTTPS","HTTP",
  "UTC","GMT","AM","PM","UUID","SHA","EUR","USD","GBP","JPY","KRW","PLN",
  "EX","HQ","QG","TAC","ROI","PWA","RLS","AI","LV","SQL","LIVE","TEST","OFF","ON"]);
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
export const translationProperNames=Object.freeze([...BRANDS,...HERO_CATALOG]);
const proper=new RegExp(`(?<![A-Za-z0-9])(?:${[...translationProperNames]
  .sort((a,b)=>b.length-a.length).map(escape).join("|")})(?![A-Za-z0-9])`,"gi");
function visibleTemplate(value,{key,source}={}){
  let text=String(value);
  const quote=TRANSLATION_DATA_QUOTES[key];
  if(quote&&typeof source==="string"&&
      createHash("sha256").update(source).digest("hex")===quote.sourceHash){
    for(const literal of quote.literals)text=text.replaceAll(literal," ");
  }
  return text
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi," ")
    .replace(/<[^>]*>/g," ")
    .replace(/https?:\/\/[^\s<>"']+/g," ")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi," ")
    .replace(/\{[A-Za-z_][A-Za-z0-9_]*\}/g," ")
    .replace(/\b(?:V\d+(?:\.\d+)*|HF\d+(?:\.\d+)*)\b/gi," ")
    .replace(/\bWB-(?:BETA-)?(?:X{4}-?)+\b/g," ")
    .replace(/\bPlayer\d+\b/g," ")
    .replace(/\b(?:R[1-5]|(?:EX|HQ|QG|T|S|D)\d+)\b/gi," ")
    .replace(proper," ");
}
export function unexpectedLatinSegments(locale,text,sourceContext={}){
  if(!NON_LATIN.has(locale))return [];
  return [...new Set((visibleTemplate(text,sourceContext).match(/[A-Za-z][A-Za-z0-9]*(?:[-’'][A-Za-z0-9]+)*/g)||[])
    .filter(word=>!TECHNICAL.has(word.toUpperCase())&&!/^[A-Z]$/.test(word)&&
      !/^(?:R[1-5]|(?:EX|HQ|QG|T|S|D)\d+|[KMGT]B?|MB|GB|[IVX]+)$/i.test(word)))];
}
export function sharedEnglishPhrases(locale,source,text,key){
  if(locale.startsWith("en")||NON_LATIN.has(locale))return [];
  const words=value=>(visibleTemplate(value,{key,source}).toLowerCase().match(/\p{L}+/gu)||[])
    .filter(word=>!TECHNICAL.has(word.toUpperCase()));
  const original=words(source),translated=words(text),sourcePhrases=new Set();
  for(let i=0;i<original.length-2;i++)sourcePhrases.add(original.slice(i,i+3).join(" "));
  const found=[];
  for(let i=0;i<translated.length-2;i++){
    const phrase=translated.slice(i,i+3).join(" ");
    if(sourcePhrases.has(phrase))found.push(phrase);
  }
  return [...new Set(found)];
}
