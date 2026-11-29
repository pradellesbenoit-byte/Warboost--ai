import {canonicalLanguage,translationEntry,translationCatalogue,localeFor} from "../i18n.js";
import {HERO_CATALOG} from "./heroes.js";

export class TranslationUnavailableError extends Error{
  constructor(locale,key){
    super("translation_unavailable");
    this.code="translation_unavailable";this.locale=locale;this.key=key;
  }
}
const slotNames=template=>[...new Set([...template.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g)].map(row=>row[1]))];
const quantity=/^(?:[\p{N}\p{Zs}.,٫٬%+\-–—★→/\u061c\u200e\u200f]|[MBKT]|EX|HQ|QG|Lv\.?|R[1-5])+$/u;

// A per-analysis context: no module-global locale, request state, user data,
// translated-string cache, external translation request, or game-data mutation.
export function createLocalizedMessages(requestedLocale,{allowedNames=[]}={}){
  const locale=canonicalLanguage(requestedLocale);
  if(!locale)throw new TranslationUnavailableError(null,"locale");
  // A public hero name is permitted as a quoted name, never as identity proof.
  const entries=[],knownTexts=new Set(),names=new Set([...HERO_CATALOG,...allowedNames]
    .filter(name=>typeof name==="string"));
  const recorded=new Set(),staticTexts=new Map(Object.entries(translationCatalogue(locale))
    .filter(([key,value])=>typeof value==="string"&&!slotNames(value).length&&
      translationEntry(locale,key).status==="localized").map(([key,value])=>[value,key]));
  const remember=entry=>{
    const fingerprint=JSON.stringify(entry);
    if(!recorded.has(fingerprint)){entries.push(entry);recorded.add(fingerprint);}
    knownTexts.add(entry.text);return entry.text;
  };
  const formatParam=value=>{
    if(typeof value==="number"){
      if(!Number.isFinite(value))throw new TypeError("invalid_message_number");
      return new Intl.NumberFormat(localeFor(locale),{maximumFractionDigits:20}).format(value);
    }
    if(typeof value==="string"){
      if(names.has(value)||knownTexts.has(value)||!/\p{L}/u.test(value)||quantity.test(value))return value;
      if(staticTexts.has(value))return text(staticTexts.get(value));
      throw new TypeError("untyped_message_text");
    }
    if(!value||typeof value!=="object")throw new TypeError("invalid_message_param");
    if(value.type==="name"&&names.has(value.value))return value.value;
    if(value.type==="message"&&knownTexts.has(value.value))return value.value;
    if(value.type==="number"&&typeof value.value==="number"&&Number.isFinite(value.value))
      return new Intl.NumberFormat(localeFor(locale),value.options||{}).format(value.value);
    if(value.type==="quantity"&&typeof value.value==="string"&&quantity.test(value.value))return value.value;
    // Explicitly quoted resource field identifiers, not arbitrary human text
    // and never internal account IDs or authorization evidence.
    if(value.type==="identifier"&&value.namespace==="resource"&&typeof value.value==="string"&&
      /^[a-z][a-z0-9_]{0,39}$/.test(value.value))return `⟦${value.value}⟧`;
    if(value.type==="message_list"&&Array.isArray(value.value)&&value.value.length&&
      value.value.every(item=>typeof item==="string"&&knownTexts.has(item)))
      return new Intl.ListFormat(localeFor(locale),{style:"long",type:"conjunction"}).format(value.value);
    if(value.type==="date"&&typeof value.value==="string"&&Number.isFinite(Date.parse(value.value)))
      return new Intl.DateTimeFormat(localeFor(locale),value.options||{}).format(new Date(value.value));
    throw new TypeError("unverified_message_param");
  };
  const text=(key,params={})=>{
    const entry=translationEntry(locale,key);
    if(entry.status!=="localized")throw new TranslationUnavailableError(locale,key);
    const keys=slotNames(entry.text);
    if(keys.some(key=>!Object.hasOwn(params,key)))throw new TypeError("missing_message_param");
    const sourceParams=Object.fromEntries(keys.map(key=>{
      const value=params[key];
      if(value?.type==="date"){
        const formatter=new Intl.DateTimeFormat(localeFor(locale),value.options||{});
        return [key,{...value,options:{...value.options,timeZone:formatter.resolvedOptions().timeZone}}];
      }
      return [key,value];
    }));
    const renderedParams=Object.fromEntries(keys.map(key=>[key,formatParam(sourceParams[key])]));
    const rendered=entry.text.replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g,(_match,key)=>renderedParams[key]);
    return remember({key,locale,text:rendered,params:renderedParams,arguments:structuredClone(sourceParams)});
  };
  const join=(parts,separator=" ")=>{
    if(!Array.isArray(parts)||typeof separator!=="string"||
      !/^[\s·•,.;:!?()[\]{}/\\|+\-–—→⇒×=]*$/u.test(separator))
      throw new TypeError("invalid_message_composition");
    const rendered=parts.map(formatParam).join(separator);
    return remember({kind:"join",locale,text:rendered,parts:structuredClone(parts),separator});
  };
  const manifestFor=value=>{
    if(value===undefined)return {version:1,locale,entries:structuredClone(entries)};
    const needed=new Set();
    function collect(row){
      if(typeof row==="string"){needed.add(row);return;}
      if(!row||typeof row!=="object")return;
      for(const [key,item]of Object.entries(row))if(key!=="text_manifest")collect(item);
    }
    collect(value);
    const retained=new Set();
    for(let index=entries.length-1;index>=0;index--){
      const entry=entries[index];
      if(!needed.has(entry.text))continue;
      retained.add(index);collect(entry.arguments||entry.parts);
    }
    return {version:1,locale,entries:structuredClone(entries.filter((_row,index)=>retained.has(index)))};
  };
  return Object.freeze({locale,text,join,
    // Display names are data, never hero/scan/role attestations.
    allowDataNames:values=>{
      for(const value of values||[])if(typeof value==="string"&&value.length<=200)names.add(value);
    },
    manifest:()=>manifestFor(),
    includeProof:value=>{
      if(!verifyLocalizedManifest(value,locale,{allowedNames:[...names]}))
        throw new TranslationUnavailableError(locale,"text_provenance");
      for(const entry of value.text_manifest.entries){
        if(entry.kind==="join")join(entry.parts,entry.separator);
        else text(entry.key,entry.arguments||entry.params);
      }
    },
    annotate:value=>({...value,text_locale:locale,text_schema:1,
      text_manifest:manifestFor(value)}),
    annotateCollection:value=>Object.assign([...value],{text_locale:locale,text_schema:1,
      text_manifest:manifestFor(value)})
  });
}
export function verifyLocalizedManifest(value,requestedLocale,{allowedNames=[]}={}){
  const locale=canonicalLanguage(requestedLocale),manifest=value?.text_manifest;
  if(!locale||value?.text_locale!==locale||value?.text_schema!==1||
    manifest?.locale!==locale||manifest?.version!==1||!Array.isArray(manifest.entries))return false;
  const replay=createLocalizedMessages(locale,{allowedNames});
  const valid=manifest.entries.every(row=>{
    if(row?.locale!==locale||typeof row.text!=="string")return false;
    try{
      if(row.kind==="join")return replay.join(row.parts,row.separator)===row.text;
      if(typeof row.key!=="string"||!row.params||typeof row.params!=="object")return false;
      return replay.text(row.key,row.arguments||row.params)===row.text;
    }catch{return false;}
  });
  if(!valid)return false;
  const rendered=new Set(manifest.entries.map(row=>row.text)),names=new Set([...HERO_CATALOG,...allowedNames]);
  const visibleFields=new Set(["title","action","why","reason","impact","summary","note","message","label",
    "description","advice","current_label","next_target","prerequisite"]);
  const textArrays=new Set(["today","seven_days","purchases","missing","notices","keep","spend","steps"]);
  const checked=value=>!value.trim()||rendered.has(value)||names.has(value)||
    /^(?:EX|HQ|QG|Lv\.?|[\p{N}.,٫٬%★→/+\-\s\u061c\u200e\u200f]|[MBKT]|—)+$/u.test(value);
  const walk=(row,field=null)=>{
    if(Array.isArray(row))return row.every(item=>typeof item==="string"?
      (!textArrays.has(field)||checked(item)):walk(item,field));
    if(!row||typeof row!=="object")return true;
    return Object.entries(row).every(([key,item])=>{
      if(key==="text_manifest"||key==="inputs")return true;
      if(typeof item==="string")return !visibleFields.has(key)||checked(item);
      return walk(item,key);
    });
  };
  return walk(value);
}
