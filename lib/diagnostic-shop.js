import {resourceAcquisitionForPriority,formatAcquisitionCost} from "./resource-acquisition.js";
import {canonicalShopStore} from "./shop-catalog.js";
import {resolveDiagnosticState} from "./player-global-diagnostic.js";
import {canonicalHeroName} from "./heroes.js";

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

export function buildDiagnosticShop(analysis={},input={},locale="fr",now=Date.now()){
  const state=resolveDiagnosticState(input),fr=String(locale).startsWith("fr"),text=(a,b)=>fr?a:b;
  const verify=text("à vérifier dans la boutique Last War","check in the Last War store");
  const translate=(key,args={})=>{
    const currencies={
      acq_currency_campaign:text("médailles de campagne","campaign medals"),
      acq_currency_honor:text("médailles d’honneur","honor medals"),
      acq_currency_alliance:text("points d’alliance","alliance points"),
      acq_currency_diamonds:text("diamants","diamonds"),
      acq_currency_gold_bricks:text("briques d’or","gold bricks"),
      acq_currency_season:text("jetons de saison","season tokens"),
    };
    if(key==="acq_cost_format")return `${args.amount} ${args.currency}${args.suffix||""}`;
    if(key==="acq_cost_per_fragment")return text(" / fragment"," / shard");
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
    const hero=clean(priority.hero||priority.target);
    const title=clean(priority.title)||view.focus||text("Priorité joueur","Player priority");
    const dated=freshnessBlocked(priority);
    let note,why;
    if(priority.kind==="exclusive")note=view.known?
      text("Fragments universels : amélioration d’une arme déjà débloquée, pas son déverrouillage initial.",
        "Universal shards upgrade an already unlocked weapon; they do not initially unlock it."):
      text("Déverrouillage : vérifier les fragments propres au héros et les conditions dans Last War. Les fragments universels ne déverrouillent pas initialement l’arme.",
        "Unlock: check hero-specific shards and conditions in Last War. Universal shards do not initially unlock the weapon.");
    if(priority.kind==="exclusive"){
      why=dated
        ?text(`EX de ${hero||"ce héros"} ancien ou sans date fiable : ne choisis pas d’achat avant confirmation de cette arme.`,
          `${hero||"This hero"}'s EX is stale or undated; do not choose a purchase before confirming that weapon.`)
        :view.known
          ?text(`Cible : ${hero||"héros de la priorité"} (${priority.current_label||`EX${priority.current}`}${priority.next_target?` → ${priority.next_target}`:""}). Les fragments universels servent à améliorer cette EX déjà débloquée.`,
            `Target: ${hero||"priority hero"} (${priority.current_label||`EX${priority.current}`}${priority.next_target?` → ${priority.next_target}`:""}). Universal shards upgrade this already-unlocked EX.`)
          :text(`Cible : déverrouillage EX de ${hero||"ce héros"}. Vérifie d’abord les fragments nominatifs et les conditions affichés en jeu.`,
            `Target: unlock ${hero||"this hero"}'s EX. First verify the named fragments and unlock requirements shown in game.`);
      if(fr&&view.known)note+=" Les recommandations communautaires sur la Boutique Honneur divergent : compare les plans d’équipement rares et garde les fragments pour une arme réellement prioritaire.";
      else if(!fr&&view.known)note+=" Community advice on the Honor Shop differs; compare rare gear blueprints and keep shards for a genuinely higher priority.";
    }else if(priority.kind==="technology"){
      why=text("Aucun nœud de recherche ni coût exact n’est identifié ici. N’achète pas de badges ou matériaux tant que l’étape et l’offre correspondante ne sont pas visibles.",
        "No exact research node or cost is identified here. Do not buy badges or materials until the target step and matching offer are visible.");
    }else if(priority.kind==="gear"){
      why=text(`Cible : équipement de ${hero||"l’escouade principale"}. Vérifie le palier de l’objet avant de choisir pierre, céramique ou plan rare.`,
        `Target: ${hero||"main-squad"} gear. Verify the item tier before choosing enhancement stones, ceramic or a rare blueprint.`);
    }else if(priority.kind==="stars"){
      why=text(`Cible : étoiles de ${hero||"ce héros"}. Les fragments UR ne sont proposés que si la rareté UR est confirmée.`,
        `Target: ${hero||"this hero"} stars. UR shards are shown only when UR rarity is confirmed.`);
    }else if(priority.kind==="level"){
      why=text(`Cible : EXP pour ${hero||"ce héros"} jusqu’au palier indiqué par la priorité; vérifie le niveau actuel avant d’utiliser les coffres.`,
        `Target: Hero EXP for ${hero||"this hero"} toward the priority's level breakpoint; verify the current level before using chests.`);
    }else if(priority.kind==="drone"){
      why=text("L’article suit la famille Drone détectée; pièces, composants et puces sont séparés et ne sont pas interchangeables.",
        "The item follows the detected Drone resource family; parts, components and chips are separate and not interchangeable.");
    }else{
      why=text("L’achat dépend de cette priorité et de l’offre réellement affichée; si la ressource exacte manque, vérifie avant de dépenser.",
        "This purchase depends on the current priority and the offer actually shown; verify before spending if the exact resource is unknown.");
    }
    const timingHold=["hold_for_vs","refresh_before_spend"].includes(priority?.timing_window?.status);
    const referenceOptions=view.options.filter(o=>o.referenceSource&&o.type!=="paid").map(o=>({
      item:o.item,store:o.store,
      type:o.type,priceObserved:validPrice(o.priceEur)||validPrice(o.amount),
      cost:formatAcquisitionCost(o,translate,locale),
      observedAt:o.referenceDate,source:o.referenceSource,fresh:false,reference:true,
      verdict:"hold",
      why:text("Référence datée, pas une disponibilité en direct. Vérifie le stock, le coût et la priorité en jeu avant d’utiliser cette monnaie.",
        "Dated reference, not live availability. Check in-game stock, cost and priority before spending this currency."),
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
        if(free)cost=text("Gratuit / récompense","Free / reward");
        else if(reliable&&currency){
          const currencyLabel=currencyLabels[key]?translate(currencyLabels[key]):currency;
          cost=money.has(key)?new Intl.NumberFormat(locale,{style:"currency",currency:key.toUpperCase()}).format(Number(offer.price)):
            `${new Intl.NumberFormat(locale).format(Number(offer.price))} ${currencyLabel}`;
        }
        const date=offer.updated_at||snapshot.field_updated_at?.offers||null;
        const timestamp=Date.parse(date)||0;
        const fresh=Boolean(date&&timestamp<=now&&now-timestamp<=12*3600000);
        if(!fresh)continue;
        const store=canonicalShopStore(snapshot.store_type)||verify;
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
          ?text(`Offre payante facultative pour ${hero||title}; prix et contenu observés seulement. Compare le coût au bénéfice confirmé et à ton budget avant toute décision.`,
            `Optional paid offer for ${hero||title}; price and contents are observations only. Compare cost with confirmed benefit and your budget before deciding.`)
          :free
            ?text(`Récompense gratuite observée pour ${hero||title}; réclame-la uniquement si elle est encore affichée.`,
              `Free reward observed for ${hero||title}; claim it only if it is still shown.`)
            :text(`Offre observée pour ${hero||title}; vérifie qu’elle correspond toujours à la priorité et au stock du jeu.`,
              `Offer observed for ${hero||title}; verify it still matches the priority and in-game stock.`);
        options.push({item:offer.item_name,store,type,cost,observedAt:date,
          source:offer.source||snapshot.source||text("Capture boutique du compte","Account shop capture"),
          fresh:true,timestamp,priceObserved:reliable&&Boolean(currency),verdict,
          why:offerWhy,reference:false});
      }
    }
    const unique=new Map();
    for(const option of options){
      const key=`${norm(option.item)}:${norm(option.store)}:${option.type}`;
      if(!unique.has(key)||option.timestamp>=unique.get(key).timestamp)unique.set(key,option);
    }
    const ordered=[...unique.values()].sort((a,b)=>({free:0,internal:1,unknown:2,paid:3}[a.type]-{free:0,internal:1,unknown:2,paid:3}[b.type])||b.timestamp-a.timestamp);
    const nonPaid=ordered.filter(o=>o.type!=="paid"),paid=ordered.find(o=>o.type==="paid");
    const selected=[...nonPaid.slice(0,paid?2:3),...(paid?[paid]:[])];
    if(dated){
      selected.length=0;
      selected.push({item:priority.resource_name||priority.title||hero||text("Priorité à vérifier","Priority to verify"),
        store:verify,type:"unknown",cost:verify,observedAt:null,source:null,fresh:false,verdict:"hold",why});
    }
    if(!selected.length)selected.push({item:priority.resource_name||priority.title||priority.hero||text("Ressource prioritaire","Priority resource"),
      store:verify,type:"unknown",cost:verify,observedAt:null,source:null,fresh:false,verdict:"verify",why});
    const namedTitle=hero&&!norm(title).includes(heroKey(hero))?`${title} · ${hero}`:title;
    cards.push({title:namedTitle,note,why,options:selected});
  }
  return cards.slice(0,3);
}