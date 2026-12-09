import {resourceAcquisitionForPriority,formatAcquisitionCost} from "./resource-acquisition.js";
import {canonicalShopStore} from "./shop-catalog.js";
import {resolveDiagnosticState} from "./player-global-diagnostic.js";
import {canonicalHeroName} from "./heroes.js";
import {createLocalizedMessages} from "./localized-message.js";
import {API_COPY_FACTORIES} from "./api-copy-factories.js";

const rows=x=>Array.isArray(x)?x:[];
const norm=x=>String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'").toLowerCase().trim().replace(/\s+/g," ");
const money=new Set(["eur","usd","gbp","cad","aud","chf","jpy","cny","krw","brl","inr","try","pln"]);
const clean=x=>String(x??"").trim();
const heroKey=x=>norm(canonicalHeroName(x)||x).trim();
const validPrice=x=>x!==null&&x!==undefined&&x!==""&&Number.isFinite(Number(x))&&Number(x)>=0;
const freshnessBlocked=p=>p?.data_freshness?.blocks_paid===true||
  ["stale","unknown"].includes(p?.data_freshness?.status);
const currencyLabels={
  campaign_points:"acq_currency_campaign",honor_medals:"acq_currency_honor",alliance_coins:"acq_currency_alliance",
  diamonds:"acq_currency_diamonds",gold_brick:"acq_currency_gold_bricks",season_tokens:"acq_currency_season",
};
const resourceLabels={
  acq_resource_exclusive:"upgrade_plan_resource_exclusive_weapon_shards",
  acq_resource_gear:"upgrade_plan_resource_gear_materials",
  acq_resource_drone_components:"upgrade_plan_resource_drone_components",
  acq_resource_drone_parts:"upgrade_plan_resource_drone_parts",
  acq_resource_drone_chips:"upgrade_plan_resource_drone_chips",
  acq_resource_ur_fragments:"upgrade_plan_resource_hero_shards",
  acq_resource_hero_xp:"upgrade_plan_resource_hero_xp",
  acq_resource_armament_core:"upgrade_plan_resource_armament_core",
  acq_resource_armament_research:"upgrade_plan_resource_armament_research",
  acq_resource_armament:"upgrade_plan_resource_armament"
};

// The approved diagnostic selects the scope; this module never reorders priorities.
function scopedPriorities(analysis){
  const originals=rows(analysis?.priorities);
  if(!analysis?.global_diagnostic)return originals.slice(0,3).map(p=>({...p}));
  return rows(analysis.global_diagnostic.priorities).slice(0,3).map(p=>{
    const matched=originals.find(o=>{
      const domain=["drone","technology"].includes(o.kind)?o.kind:
        `hero:${heroKey(o.hero||o.target||o.title)}:${o.kind}`;
      return domain===p.domain;
    });
    if(matched)return {...matched};
    if(p.domain==="drone"||p.domain==="drone_parts")return {...p,kind:"drone"};
    const hero=String(p.domain||"").match(/^hero:(.+):(exclusive|gear|stars|level)$/);
    if(hero)return {...p,hero:hero[1],kind:hero[2]};
    return null;
  }).filter(Boolean);
}

function belongs(offer,view,priority){
  const name=norm(offer.item_name||offer.item),contents=offer.content_verified?norm(offer.contents):"";
  if(priority.kind!=="exclusive"&&priority.resource_name&&
    (name===norm(priority.resource_name)||contents.includes(norm(priority.resource_name))))return true;
  const text=`${name} ${contents}`,family=view.resourceFamily||view.id;
  if(priority.kind==="exclusive"){
    const hero=priority.hero||priority.target;
    const named=Boolean(hero)&&name.replace(/[.\s]/g,"").includes(heroKey(hero).replace(/[.\s]/g,""));
    if(!/exclusive|exclusif/.test(text))return false;
    // Unknown/locked weapons require hero-specific unlock evidence, never universals.
    if(!view.known)return !/univers/.test(text)&&named;
    return /fragment|shard/.test(text)&&(/univers/.test(text)||named);
  }
  const patterns={
    drone_parts:/pi[eè]ce.*drone|drone.*parts?/,
    drone_components:/composant.*drone|drone.*component/,
    drone_chips:/puce|skill.*chip|chip.*material/,
    gear_materials:/ceramique|ceramic|pierre.*amelioration|enhancement.*stone/,
    hero_shards:/fragment.*heros.*ur|ur.*hero.*shard/,
    hero_xp:/exp.*heros|hero.*exp/,
    armament_core:/noyau.*armement|armament.*core/,
    armament_research:/materiau.*armement|armament.*material/,
  };
  return patterns[family]?.test(text)||false;
}

export function buildDiagnosticShop(analysis={},input={},locale="fr",now=Date.now(),{messages}={}){
  /* localized-inline-advice */
  const __wbMessages=messages||createLocalizedMessages(locale);
  if(!messages&&analysis?.text_schema===1)__wbMessages.includeProof(analysis);
  const __wbCopy=API_COPY_FACTORIES.DIAGNOSTIC_SHOP_INLINE(__wbMessages);
  const extra=API_COPY_FACTORIES.ADVICE_UI_EXTRA(__wbMessages);
  const storeLabel=value=>{
    const canonical=canonicalShopStore(value),key={
      "Boutique · Campagne":"upgrade_plan_store_campaign",
      "Boutique · Honneur":"upgrade_plan_store_honor",
      "Boutique · Alliance":"upgrade_plan_store_alliance",
      "Boutique · VIP":"upgrade_plan_store_vip"
    }[canonical];
    if(key)return __wbMessages.text(key);
    if(canonical==="Boutique · Diamants")return extra.diamondStore;
    if(canonical==="Boutique · Saison")return extra.seasonStore;
    if(/^(?:events?|rewards?|evenements?|recompenses?)(?:\s*\/\s*(?:events?|rewards?|evenements?|recompenses?))?$/.test(norm(value)))
      return extra.eventRewards;
    return extra.unknownStore;
  };
  const state=resolveDiagnosticState(input),fr=String(locale).startsWith("fr"),text=(a,b)=>fr?a:b;
  const verify=__wbCopy.site_0();
  const translate=(key,args={})=>{
    const currencies={
      acq_currency_campaign:__wbCopy.site_1(),
      acq_currency_honor:__wbCopy.site_2(),
      acq_currency_alliance:__wbCopy.site_3(),
      acq_currency_diamonds:__wbCopy.site_4(),
      acq_currency_gold_bricks:__wbCopy.site_5(),
      acq_currency_season:__wbCopy.site_6(),
    };
    if(key==="acq_cost_format")return __wbMessages.join([
      __wbMessages.join([args.amount,args.currency]," "),args.suffix||""
    ],"");
    if(key==="acq_cost_per_fragment")return __wbCopy.site_7();
    return currencies[key]||verify;
  };
  const snapshots=[...rows(state.shop?.snapshots),state.shop||{}];
  const priorities=scopedPriorities(analysis).map((priority,index)=>({...priority,rank:index+1}));
  const acquisitionAnalysis={priorities,bottleneck:priorities[0]||null};
  const cards=[],seen=new Set();
  for(const priority of priorities){
    if(priority.kind==="exclusive"&&priority.current==null){
      const weapon=rows(state.exclusive_weapons).find(w=>heroKey(w.hero_name)===heroKey(priority.hero)&&w.review_state!=="pending"&&!w.needs_confirmation);
      if(weapon?.level!=null)priority.current=weapon.level;
    }
    const view=resourceAcquisitionForPriority(priority,acquisitionAnalysis,state);
    const explicitResource=priority.resource_name||priority.resource_id||priority.resource_type||
      priority.resource_family&&!["data","none"].includes(priority.resource_family);
    if(!view||(!view.known&&!["exclusive","technology"].includes(priority.kind)&&!explicitResource))continue;
    const identity=`${view.id}:${heroKey(priority.hero||priority.target)}`;
    if(seen.has(identity))continue;seen.add(identity);
    const hero=["exclusive","stars","level","gear","awakening"].includes(priority.kind)
      ?canonicalHeroName(priority.hero||priority.target):null;
    const title=__wbMessages.nativeText(clean(priority.title))||
      __wbMessages.nativeText(view.focus)||__wbCopy.site_8();
    const dated=freshnessBlocked(priority);
    let note,why;
    if(priority.kind==="exclusive")note=view.known?
      __wbCopy.site_9():
      __wbCopy.site_10();
    if(priority.kind==="exclusive"){
      why=dated
        ?__wbCopy.site_11(hero)
        :view.known
          ?__wbCopy.site_12(hero,priority)
          :__wbCopy.site_13(hero);
      if(view.known)note=__wbMessages.join([note,extra.honorCaution]);
    }else if(priority.kind==="technology"){
      why=__wbCopy.site_14();
    }else if(priority.kind==="gear"){
      why=__wbCopy.site_15(hero);
    }else if(priority.kind==="stars"){
      why=__wbCopy.site_16(hero);
    }else if(priority.kind==="level"){
      why=__wbCopy.site_17(hero);
    }else if(priority.kind==="drone"){
      why=__wbCopy.site_18();
    }else{
      why=__wbCopy.site_19();
    }
    const timingHold=["hold_for_vs","refresh_before_spend"].includes(priority?.timing_window?.status);
    const referenceOptions=view.options.filter(o=>o.referenceSource&&o.type!=="paid").map(o=>({
      item:resourceLabels[view.resourceKey]?__wbMessages.text(resourceLabels[view.resourceKey]):__wbCopy.site_8(),
      store:storeLabel(o.store),
      sourceItem:o.item,sourceStore:o.store,
      type:o.type,priceObserved:validPrice(o.priceEur)||validPrice(o.amount),
      cost:formatAcquisitionCost(o,translate,locale),
      observedAt:o.referenceDate,source:/^user-provided (?:in-game|Last War) screenshots$/.test(o.referenceSource)?
        extra.referenceScreenshots:o.referenceSource,
      sourceReference:o.referenceSource,fresh:false,reference:true,
      verdict:"hold",
      why:__wbCopy.site_20(),
      timestamp:Date.parse(o.referenceDate)||0,
    }));
    const options=[...referenceOptions];
    // Confirmed player state only; pending review data is never a shop source.
    for(const snapshot of snapshots){
      if(snapshot.review_state==="pending"||snapshot.needs_confirmation)continue;
      for(const offer of rows(snapshot.offers)){
        if(offer.sold||offer.review_state==="pending"||offer.needs_confirmation||!belongs(offer,view,priority))continue;
        const currency=clean(offer.currency||snapshot.currency),key=currency.toLowerCase();
        const real=money.has(key)||key==="real_money"||key==="cash"||/[€$£]/.test(currency);
        const currencyReliable=offer.currency_confidence==null||Number(offer.currency_confidence)>=0.9;
        const priceReliable=validPrice(offer.price)&&(offer.price_confidence==null||Number(offer.price_confidence)>=0.9);
        const free=offer.offer_kind==="reward"||offer.offer_kind==="free"||priceReliable&&Number(offer.price)===0;
        const type=free?"free":!currencyReliable?"unknown":real?"paid":currency?"internal":"unknown";
        if(type==="paid"&&(!view.bottleneck||offer.content_verified!==true||!currencyReliable||!priceReliable))continue;
        let cost=verify;
        const reliable=priceReliable&&currencyReliable;
        if(free)cost=__wbCopy.site_21();
        else if(reliable&&currency){
          const currencyLabel=currencyLabels[key]?translate(currencyLabels[key]):currency;
          cost=money.has(key)?new Intl.NumberFormat(locale,{style:"currency",currency:key.toUpperCase()}).format(Number(offer.price)):
            `${new Intl.NumberFormat(locale).format(Number(offer.price))} ${currencyLabel}`;
        }
        const date=offer.updated_at||snapshot.field_updated_at?.offers||null;
        const timestamp=Date.parse(date)||0;
        const fresh=Boolean(date&&timestamp<=now&&now-timestamp<=12*3600000);
        if(!fresh)continue;
        const store=storeLabel(snapshot.store_type);
        const walletAt=Date.parse(
          snapshot.field_updated_at?.currency_balance||
          snapshot.field_updated_at?.balance||
          state.shop?.field_updated_at?.currency_balance||
          state.shop?.field_updated_at?.balance||
          ""
        );
        const walletCurrency=clean(snapshot.currency||state.shop?.currency).toLowerCase();
        const balanceRaw=snapshot.currency_balance??snapshot.balance??state.shop?.currency_balance??state.shop?.balance;
        const balance=Number(balanceRaw);
        const walletFresh=Number.isFinite(walletAt)&&walletAt<=now&&now-walletAt<=24*3600000&&
          walletCurrency===key&&Number.isFinite(balance)&&balance>=0;
        let verdict="verify";
        if(dated||timingHold)verdict="hold";
        else if(free)verdict="claim_now";
        else if(type==="internal"&&reliable&&walletFresh)verdict=Number(offer.price)<=balance?"buy_now":"hold";
        const offerWhy=type==="paid"
          ?__wbCopy.site_22(hero,title)
          :free
            ?__wbCopy.site_23(hero,title)
            :__wbCopy.site_24(hero,title);
        options.push({item:offer.item_name,store,type,cost,observedAt:date,
          resourceLabel:resourceLabels[view.resourceKey]?__wbMessages.text(resourceLabels[view.resourceKey]):__wbCopy.site_8(),
          sourceItem:offer.item_name,sourceStore:canonicalShopStore(snapshot.store_type)||verify,
          source:offer.source||snapshot.source||__wbCopy.site_25(),
          fresh:true,timestamp,priceObserved:reliable&&Boolean(currency),verdict,
          why:offerWhy,reference:false});
      }
    }
    const unique=new Map();
    for(const option of options){
      const key=`${norm(option.sourceItem||option.item)}:${norm(option.sourceStore||option.store)}:${option.type}`;
      if(!unique.has(key)||option.timestamp>=unique.get(key).timestamp)unique.set(key,option);
    }
    const ordered=[...unique.values()].sort((a,b)=>({free:0,internal:1,unknown:2,paid:3}[a.type]-{free:0,internal:1,unknown:2,paid:3}[b.type])||b.timestamp-a.timestamp);
    const nonPaid=ordered.filter(o=>o.type!=="paid"),paid=ordered.find(o=>o.type==="paid");
    const selected=[...nonPaid.slice(0,paid?2:3),...(paid?[paid]:[])];
    if(dated){
      selected.length=0;
      selected.push({item:priority.resource_name||priority.title||hero||__wbCopy.site_26(),
        store:verify,type:"unknown",cost:verify,observedAt:null,source:null,fresh:false,verdict:"hold",why});
    }
    if(!selected.length)selected.push({item:priority.resource_name||priority.title||priority.hero||__wbCopy.site_27(),
      store:verify,type:"unknown",cost:verify,observedAt:null,source:null,fresh:false,verdict:"verify",why});
    const namedTitle=hero&&!norm(title).includes(heroKey(hero))?__wbMessages.join([title,hero]," · "):title;
    cards.push({title:namedTitle,note,why,options:selected});
  }
  return __wbMessages.annotateCollection(cards.slice(0,3));
}