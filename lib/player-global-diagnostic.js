import {mergeFreshRecord} from "./field-freshness.js";
import {canonicalHeroName} from "./heroes.js";
import {adviceLanguage} from "./advice-language.js";
import {freshnessInfo} from "./data-freshness.js";
import {parseHeroPower} from "./hero-power.js";
import {mergeKnownResources} from "./player-known-facts.js";
import {technologyBranchDisplayName} from "./technology-display.js";
import {createLocalizedMessages} from "./localized-message.js";
import {API_COPY_FACTORIES} from "./api-copy-factories.js";

const positive=value=>Number.isFinite(Number(value))&&Number(value)>0;
const heroKey=value=>String(canonicalHeroName(value)||value||"").trim().toLowerCase();
const fields=["level","stars","power","power_m","exclusive","awakening","gear"];
const clone=value=>JSON.parse(JSON.stringify(value||{}));
const rows=value=>Array.isArray(value)?value:[];
// A branch percentage is an observation, not a costed next research step.
export function actionableTechnologyPriority(priority={}){
  return priority.kind==="technology"&&priority.technology_evidence==="confirmed_node_cost"&&
    priority.cost_confirmed===true&&Boolean(priority.next_target)&&Boolean(priority.source_updated_at);
}
export function resolveDiagnosticState(input={}){
  const state=clone(input&&typeof input==="object"&&!Array.isArray(input)?input:{}),heroes=new Map();
  const records=[...rows(state.squads).flatMap(s=>rows(s?.heroes)),...rows(state.hero_profiles),...rows(state.hero_progression)];
  for(const row of records){
    const name=row?.name||row?.hero_name,key=heroKey(name);if(!key)continue;
    const values=Object.fromEntries(fields.filter(k=>row[k]!==null&&row[k]!==undefined&&row[k]!==""&&
      (!["power","power_m"].includes(k)||positive(k==="power"?parseHeroPower(row[k]):row[k]))).map(k=>[k,row[k]]));
    const metadata=Object.fromEntries(["source","updated_at","field_source","field_updated_at"].filter(k=>row[k]!==undefined).map(k=>[k,row[k]]));
    const merged=mergeFreshRecord(heroes.get(key)||{}, {...metadata,...values},fields.filter(k=>k in values),{
      baseSource:"hero_profile",incomingSource:"hero_profile"
    });
    heroes.set(key,{...merged,name});
  }
  state.squads=rows(state.squads).map(s=>s?{...s,heroes:rows(s.heroes).map(row=>row?.name?{...row,...heroes.get(heroKey(row.name)),name:row.name}:row)}:s);
  const weapons=new Map();
  for(const row of rows(state.exclusive_weapons)){
    const key=heroKey(row.hero_name);if(!key)continue;
    weapons.set(key,{...mergeFreshRecord(weapons.get(key)||{},row,Object.keys(row).filter(k=>!["updated_at","source","field_source","field_updated_at"].includes(k)),{baseSource:"exclusive_weapon",incomingSource:"exclusive_weapon"}),hero_name:row.hero_name});
  }
  state.exclusive_weapons=[...weapons.values()];
  state.resources=state.resources||{};
  for(const shop of [...rows(state.shop?.snapshots),state.shop||{}]){
    if(typeof shop.currency_balance!=="number"||shop.currency_balance<0||!/^[a-z][a-z0-9_]{0,39}$/i.test(shop.currency||""))continue;
    state.resources=mergeKnownResources(state.resources,{[shop.currency]:shop.currency_balance,
      source:shop.source||"shop",updated_at:shop.updated_at,field_updated_at:{[shop.currency]:shop.field_updated_at?.currency_balance||shop.updated_at},
      field_source:{[shop.currency]:shop.field_source?.currency_balance||shop.source||"shop"}});
  }
  return state;
}

export function buildGlobalDiagnostic(input,analysis={},locale="fr",{messages}={}){
  if(!adviceLanguage(locale))return {language_unavailable:true,locale:String(locale),priorities:[],today:[],seven_days:[],purchases:[],missing:[]};
  /* localized-inline-advice */
  const __wbMessages=messages||createLocalizedMessages(locale);
  if(!messages&&analysis?.text_schema===1)__wbMessages.includeProof(analysis);
  const __wbCopy=API_COPY_FACTORIES.GLOBAL_DIAGNOSTIC_INLINE(__wbMessages);
  const state=resolveDiagnosticState(input),fr=String(locale).startsWith("fr"),text=(a,b)=>fr?a:b;
  const candidates=[],missing=[],notices=[],seen=new Set();let reviewPriority=null;
  function add(domain,title,why,action,score,impact=__wbCopy.site_0()){
    if(seen.has(domain)||!title||!action)return;seen.add(domain);candidates.push({domain,title,why,action,impact,score});
  }
  for(const [i,p] of (analysis.priorities||[]).entries()){
    if(p?.kind==="technology"&&!actionableTechnologyPriority(p))continue;
    if(p?.kind==="scan"){
      reviewPriority={domain:"squad_review",title:p.title||p.target||"",
        why:p.reason||p.why||"",
        action:p.action||p.next_action||p.title||"",
        impact:__wbCopy.site_1()};
      continue;
    }
    const row=(state.squads||[]).flatMap(s=>s?.heroes||[]).find(h=>heroKey(h?.name)===heroKey(p.hero||p.target));
    const field={stars:"stars",level:"level",exclusive:"exclusive",gear:"gear"}[p.kind],
      at=row?.field_updated_at?.[field]||p.source_updated_at,
      stale=freshnessInfo(at,p.kind==="drone"?"drone":"hero",locale).blocks_paid;
    let impact=__wbCopy.site_2();
    if(p.next_target)impact=__wbCopy.site_3(p);
    const current=parseHeroPower(row?.power),history=rows(state.progression_snapshots).filter(s=>Date.parse(s?.at)<Date.parse(row?.field_updated_at?.power||row?.updated_at||"")).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
    const previous=history.flatMap(s=>s.hero_powers||[]).find(h=>heroKey(h.hero_name)===heroKey(p.hero||p.target)),old=parseHeroPower(previous?.power);
    if(current!==null&&old!==null&&current>old)impact+=__wbCopy.site_4(current,old);
    const target=p.kind==="drone"&&p.target==="Drone"?null:p.target;
    add(["drone","technology"].includes(p.kind)?p.kind:`hero:${heroKey(p.hero||p.target||p.title)}:${p.kind}`,
      __wbMessages.join([p.title||"",...(target?[target]:[])]," · "),
      p.reason||p.why||analysis.summary||"",
      stale?__wbCopy.site_5(p):p.action||p.next_action||p.title,100-i,impact);
  }
  const hq=state.player?.hq_level;
  if(positive(hq))add("hq",__wbCopy.site_6(hq),
    __wbCopy.site_7(),
    __wbCopy.site_8(),35);
  else missing.push(__wbCopy.site_9());
  const drone=state.drone||{},boost=drone.boostCombat?.level;
  if(positive(drone.level)||positive(boost))add("drone",__wbCopy.site_10(),
    __wbCopy.site_11(boost,drone),
    __wbCopy.site_12(),55);
  else missing.push(__wbCopy.site_13());
  // Named branch observations remain in technology_advice, outside the ranked
  // upgrade pool. In particular, a confirmed 0% is not a measured bottleneck.
  if(!Object.keys(state.technology?.branches||{}).length)missing.push(__wbCopy.site_14());
  if(!state.exclusive_weapons?.length)missing.push(__wbCopy.site_15());
  const parts=[...rows(drone.components),...rows(drone.skill_chips)];
  if(!parts.length)missing.push(__wbCopy.site_16());
  else add("drone_parts",__wbCopy.site_17(),
    // OCR names belong to the input evidence, not to translated advice. Show
    // the observed numeric levels without claiming an unverified item identity.
    __wbMessages.join(parts.map(x=>x.level!=null&&Number.isFinite(Number(x.level))
      ?__wbMessages.text("scan_review_gear_level_summary",{level:Number(x.level)})
      :__wbMessages.text("scan_review_label_unknown")),", "),
    __wbCopy.site_18(),45);
  const balances=Object.entries(state.resources||{}).filter(([key,v])=>!["source","updated_at","field_source","field_updated_at"].includes(key)&&typeof v==="number"&&v>=0);
  if(!balances.length)missing.push(__wbCopy.site_19());
  const offers=rows(state.shop?.offers),recommendations=rows(analysis.shop?.recommendations||analysis.shop?.offers||analysis.shop?.ranked_offers);
  const reviewBlocksPurchases=analysis?.squad_review?.blocks_purchases===true;
  const purchases=reviewBlocksPurchases?[]:offers.filter(o=>o.item_name&&typeof o.price==="number"&&o.price>=0&&o.currency&&o.sold!==true&&
      !["usd","eur","gbp","real_money","cash"].includes(String(o.currency).toLowerCase())&&
      !freshnessInfo(o.updated_at||state.shop?.updated_at,"shop",locale).blocks_paid)
    .filter(o=>recommendations.some(r=>(r.item_name||r.item||r.name)===o.item_name&&
      (r.verdict_key==="buy_now"||r.recommended===true||r.should_buy===true||r.decision==="buy")))
    .filter(o=>typeof state.resources?.[o.currency]==="number"&&state.resources[o.currency]>=Number(o.price)&&
      !freshnessInfo(state.resources.field_updated_at?.[o.currency]||state.resources.updated_at,"shop",locale).blocks_paid)
    .slice(0,2).map(o=>({name:o.item_name,reason:__wbCopy.site_20()}));
  if(!offers.length)missing.push(__wbCopy.site_21());
  const priorities=candidates.sort((a,b)=>b.score-a.score).slice(0,3);
  if(!priorities.length&&reviewPriority)priorities.push(reviewPriority);
  if(!priorities.length)priorities.push({domain:"confirm",title:__wbCopy.site_22(),why:__wbCopy.site_23(),action:__wbCopy.site_24(),impact:__wbCopy.site_25()});
  if(typeof analysis.squad_data_notice==="string"&&analysis.squad_data_notice.trim())notices.push(analysis.squad_data_notice.trim());
  if(reviewPriority&&priorities.length>1)notices.push(__wbCopy.site_26(reviewPriority));
  const visibleNotices=notices.slice(0,2);
  const today=priorities.map(x=>x.action);
  const seven_days=Array.from({length:7},(_,i)=>({day:i+1,action:i<3?today[i%today.length]:
    __wbCopy.site_27(i)}));
  return __wbMessages.annotate({locale:adviceLanguage(locale),priorities,today,seven_days,purchases,missing,notices:visibleNotices,resources:{
    keep:[__wbCopy.site_28(),
      ...balances.map(([k,v])=>__wbCopy.site_29({type:"identifier",namespace:"resource",value:k},v))],
    spend:[__wbCopy.site_30()]
  },inputs:{player_id:state.player_id,hq,drone,technology:state.technology,heroes:[...new Map((state.squads||[]).flatMap(s=>s?.heroes||[]).filter(h=>h?.name).map(h=>[heroKey(h.name),h])).values()],
    exclusive_weapons:state.exclusive_weapons,resources:state.resources,shop:state.shop,history:state.progression_snapshots||[]}});
}