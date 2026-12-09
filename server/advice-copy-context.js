import {AsyncLocalStorage} from "node:async_hooks";
import {canonicalLanguage} from "../i18n.js";
import {HERO_CATALOG} from "../lib/heroes.js";
import {createLocalizedMessages} from "../lib/localized-message.js";
import {createPlayerAdviceCopy} from "../lib/player-advice-copy.js";
import {API_COPY_FACTORIES} from "../lib/api-copy-factories.js";
import {freshnessInfo as baseFreshnessInfo} from "../lib/data-freshness.js";

// Server-only. AsyncLocalStorage never enters a browser-shared module.
// Each request owns its locale, message provenance and memoized presentation.
const scopes=new AsyncLocalStorage();
function createScope(requestedLocale,additionalNames=[]){
  const locale=canonicalLanguage(requestedLocale);
  if(!locale)throw new TypeError("unsupported_advice_locale");
  const messages=createLocalizedMessages(locale,{allowedNames:[...HERO_CATALOG,...additionalNames]});
  return Object.freeze({locale,messages,player:createPlayerAdviceCopy(locale,{messages}),tables:new Map()});
}
export function hasAdviceCopyScope(){return Boolean(scopes.getStore());}
export function withAdviceCopyScope(locale="en-GB",callback,{names=[]}={}){
  const current=scopes.getStore();
  if(current){
    if(canonicalLanguage(locale)!==current.locale)throw new TypeError("inconsistent_advice_locale");
    current.messages.allowDataNames(names);
    return callback(current);
  }
  const scope=createScope(locale,names);
  return scopes.run(scope,()=>callback(scope));
}
export function adviceCopyScope(locale="en-GB"){
  return scopes.getStore()||createScope(locale);
}
function tableFor(scope,name,helpers={}){
  const factory=API_COPY_FACTORIES[name];
  if(!factory)throw new TypeError("unknown_advice_copy_table");
  const key=JSON.stringify([name,helpers.mainName||null]);
  if(!scope.tables.has(key)){
    const bound={...helpers,shopEvidenceText:()=>tableFor(scope,"SHOP_EVIDENCE_TEXT")};
    scope.tables.set(key,factory(scope.messages,bound));
  }
  return scope.tables.get(key);
}
export function apiCopy(name,locale="en-GB",helpers={}){
  return tableFor(adviceCopyScope(locale),name,helpers);
}
export function apiInline(site,...params){
  const scope=scopes.getStore();
  if(!scope)throw new TypeError("missing_advice_locale_scope");
  const message=tableFor(scope,"API_INLINE")[site];
  if(typeof message!=="function")throw new TypeError("unknown_advice_message");
  return message(...params);
}
export function apiSupplement(site,...params){
  const scope=scopes.getStore();
  if(!scope)throw new TypeError("missing_advice_locale_scope");
  const message=tableFor(scope,"API_SUPPLEMENT")[site];
  if(typeof message!=="function")throw new TypeError("unknown_advice_message");
  return message(...params);
}
export function apiPublicCopy(key,params={}){
  const scope=scopes.getStore();
  if(!scope)throw new TypeError("missing_advice_locale_scope");
  return scope.messages.text("public_ui_"+key.replaceAll(".","_"),params);
}
export function apiJoin(parts,separator=" "){
  const scope=scopes.getStore();
  if(!scope)throw new TypeError("missing_advice_locale_scope");
  return scope.messages.join(parts,separator);
}
export function localizedFreshnessInfo(timestamp,domain="player",locale="en"){
  const scope=scopes.getStore(),result=baseFreshnessInfo(timestamp,domain,scope?.locale||locale);
  if(!scope)return result;
  const kind=result.status==="unknown"?"unknown":result.status==="stale"?"stale":
    result.status==="aging"?"aging":
    result.label===scope.messages.text("freshness_copy_now")?"now":"fresh";
  return {...result,label:scope.messages.text("freshness_copy_"+kind,
    {count:kind==="stale"?result.age_days:result.age_hours})};
}
