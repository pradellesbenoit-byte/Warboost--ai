import {createLocalizedMessages} from "./localized-message.js";
import {API_COPY_FACTORIES} from "./api-copy-factories.js";
import {seasonIsActive} from './season-lifecycle.js';
import {canonicalHeroKey,canonicalHeroName,heroType} from './heroes.js';
import {selectPrimarySquad} from './squad-identity.js';
// WarBoost V2.5.19 — auditable, topic-scoped multi-source meta intelligence.
// This module NEVER claims to browse Last War live at request time. Community signals are
// explanatory context only; saved/scanned account data and verified game state drive numeric scores.
export const META_EVIDENCE = [
  {id:'official-drone-chests',kind:'official',date:'2025-03-24',observed_at:'2026-08-30',topic:'drone',weight:1.00,publisher:'Last War Support',verified:true,title:"I’ve never seen Level 6 or Level 7 Drone Chests. How can I earn points?",url:'https://firstfungroup.zendesk.com/hc/en-us/articles/39667733120915-I-ve-never-seen-Level-6-or-Level-7-Drone-Chests-How-can-I-earn-points',claims:['Level 6 and Level 7 Drone Component Chests are only available during special events.']},
  {id:'reddit-ew-s6-a',kind:'community',date:'2026-08-29',observed_at:'2026-08-30',topic:'exclusive',weight:.82,publisher:'Reddit · r/LastWarMobileGame',verified:true,title:'Exclusive weapon priority',url:'https://www.reddit.com/r/LastWarMobileGame/comments/1vkrf7t/exclusive_weapon_priority/',claims:['A recent S6 reply recommends bringing multiple main heroes to EW20 before pushing one hero to EW30 because of Awakening-related squad value.']},
  {id:'reddit-air-post-s6',kind:'community',date:'2026-08-30',observed_at:'2026-08-30',topic:'exclusive',weight:.76,publisher:'Reddit · r/LastWarMobileGame',verified:true,title:'Post S6 - Air Main Advice',url:'https://www.reddit.com/r/LastWarMobileGame/comments/1vtyfkf/post_s6_air_main_advice/',claims:['In one post-S6 Air-main account, a reply recommends Schuyler as the next EW30 after DVA and Lucius are already EW30 and the remaining Air heroes are EW20. This is account-specific evidence, not a universal ranking.']},
  {id:'reddit-ew-air-advice',kind:'community',date:'~2026-05',observed_at:'2026-08-30',topic:'exclusive',weight:.70,publisher:'Reddit · r/LastWarMobileGame',verified:true,title:'Exclusive Weapon Advice',url:'https://www.reddit.com/r/LastWarMobileGame/comments/1twakhl/exclusive_weapon_advice/',claims:['Several replies favor bringing a main Air squad to EW20 before pushing another hero to EW30; other replies emphasize Lucius EW30. The discussion shows context-dependent tradeoffs rather than a single universal hero order.']},
  {id:'reddit-air-gear',kind:'community',date:'2026-08-30',observed_at:'2026-08-30',topic:'gear',weight:.80,publisher:'Reddit · r/LastWarMobileGame',verified:true,title:'Air Squad gear priority',url:'https://www.reddit.com/r/LastWarMobileGame/comments/1vkqile/air_squad_gear_priority/',claims:['Replies commonly prioritize Radar and Armor for survivability, with DVA/Morrison weapon investment and account-specific ordering.']},
  {id:'reddit-gear-general',kind:'community',date:'2026-08-25',observed_at:'2026-08-30',topic:'gear',weight:.78,publisher:'Reddit · r/LastWarMobileGame',verified:true,title:'Gear priority',url:'https://www.reddit.com/r/LastWarMobileGame/comments/1vinpa5/gear_priority/',claims:['Multiple replies favor Radar and Armor before broader offensive upgrades and advise against scattering scarce prints.']},
  {id:'reddit-gear-advice',kind:'community',date:'~2026-04',observed_at:'2026-08-30',topic:'gear',weight:.68,publisher:'Reddit · r/LastWarMobileGame',verified:true,title:'Gear advice',url:'https://www.reddit.com/r/LastWarMobileGame/comments/1swsp7o/gear_advice/',claims:['Multiple replies prioritize Radar, then Armor, and emphasize lineup-specific blueprint allocation.']}
];

function seasonNumber(state){
  const n=Number(state?.season?.number); if(Number.isFinite(n)) return n;
  const m=String(state?.season?.name||'').match(/\d+/); return m?Number(m[0]):null;
}
function mainHeroes(state){
  const selected=selectPrimarySquad(state);
  return (selected?.s?.heroes||[]).filter(Boolean);
}
function exLevel(h,state){
  const name=canonicalHeroKey(h?.name);
  const ext=(state?.exclusive_weapons||[]).find(w=>canonicalHeroKey(w?.hero_name)===name);
  const raw=ext?.level ?? String(h?.exclusive||'').match(/\d+(?:\.\d+)?/)?.[0];
  const n=Number(raw); return Number.isFinite(n)?n:null;
}
function airMain(state){
  const heroes=mainHeroes(state);
  return heroes.filter(h=>heroType(h?.name)==='aircraft').length>=4;
}
const AIR_EX_META_SIGNAL=Object.freeze({DVA:'strong',Lucius:'strong',Skyler:'supportive',Morrison:'supportive',Carlie:'mixed'});
const AIR_EX_META_EVIDENCE=Object.freeze({DVA:['reddit-ew-air-advice'],Lucius:['reddit-ew-air-advice'],Skyler:['reddit-air-post-s6','reddit-ew-air-advice'],Morrison:['reddit-ew-air-advice'],Carlie:['reddit-ew-air-advice']});
function L(lang,key,args={},messages){return API_COPY_FACTORIES.API_SUPPLEMENT(messages||createLocalizedMessages(lang||"en-GB")).site_10(args)[key];}
export function metaAdjustment(candidate,state,lang,{messages}={}){
  const copyMessages=messages||createLocalizedMessages(lang||"en-GB");
  // V2.5.19 source-integrity rule: community/guide evidence may explain context,
  // but it must not directly add opaque score points. Saved/scanned account data,
  // known breakpoints, measured role fit and timing decide the numeric rank.
  let bonus=0; const reasons=[]; const evidence=[];
  const s6=seasonNumber(state)===6&&seasonIsActive(state?.season||{});
  const heroes=mainHeroes(state);
  const below20=heroes.filter(h=>{const n=exLevel(h,state); return n!==null&&n<20}).length;
  if(candidate?.kind==='exclusive'&&s6){
    const target=Number(candidate?.breakpoint);
    if(target===20 && below20>=2){reasons.push(L(lang,'ex20',{},copyMessages));evidence.push('reddit-ew-s6-a','reddit-ew-air-advice');}
    if(target===30 && below20>=2){reasons.push(L(lang,'ex30',{},copyMessages));evidence.push('reddit-ew-s6-a','reddit-ew-air-advice');}
  }
  if(candidate?.kind==='exclusive'&&airMain(state)){
    const hero=canonicalHeroName(candidate?.hero||candidate?.target);
    const signal=AIR_EX_META_SIGNAL[hero];
    if(signal){
      const key=signal==='mixed'?'airNeg':'airPos';
      reasons.push(L(lang,key,{hero,bonus:0},copyMessages));
      evidence.push(...(AIR_EX_META_EVIDENCE[hero]||[]));
    }
  }
  if(candidate?.kind==='gear'){
    reasons.push(L(lang,'gear',{},copyMessages));
    evidence.push('reddit-air-gear','reddit-gear-general','reddit-gear-advice');
  }
  if(candidate?.kind==='drone'){
    reasons.push(L(lang,'drone',{},copyMessages)); evidence.push('official-drone-chests');
  }
  return copyMessages.annotate({bonus,reasons,evidence:[...new Set(evidence)]});
}
export function metaContext(state,options={}){
  const s6=seasonNumber(state)===6&&seasonIsActive(state?.season||{});
  const heroes=mainHeroes(state); const below20=heroes.filter(h=>{const n=exLevel(h,state);return n!==null&&n<20}).length;
  const allowedTopics=['exclusive','gear','drone'];
  const topicFilterProvided=Array.isArray(options?.topics);
  const requestedTopics=[...new Set((options?.topics||[]).map(x=>String(x||'').trim().toLowerCase()).filter(x=>allowedTopics.includes(x)))];
  const allVerified=META_EVIDENCE.filter(e=>e.verified===true&&e.url&&allowedTopics.includes(e.topic));
  // V2.5.19: when a diagnostic supplies a topic scope, only evidence relevant to that
  // current decision is returned. This prevents Drone/Gear sources from inflating an EX panel.
  const selected=topicFilterProvided?allVerified.filter(e=>requestedTopics.includes(e.topic)):allVerified;
  const officialCount=selected.filter(e=>e.kind==='official').length;
  const communityCount=selected.filter(e=>e.kind==='community').length;
  // Confidence describes traceability within the filtered evidence set, not universal truth.
  const confidence=selected.length?Math.min(82,Math.round(48+officialCount*8+Math.min(communityCount,6)*4)):0;
  return {knowledge_date:'2026-08-30',season6:s6,air_main:airMain(state),main_heroes_below_ex20:below20,confidence,source_count:selected.length,all_source_count:allVerified.length,topics:requestedTopics,evidence:selected,policy:'verified-links-visible; topic-filtered-to-current-diagnostic; community-evidence-explanatory-only; account-data-drives-score'};
}
export function metaShopAdjustment(category,needs,state){
  const evidence=[];
  // Community evidence is visible context only in V2.5.19; it cannot manufacture a shop score bonus.
  if(category==='exclusive')evidence.push('reddit-ew-s6-a','reddit-ew-air-advice');
  if(category==='blueprint'&&Number(needs?.gearUrgency||0)>=.6)evidence.push('reddit-air-gear','reddit-gear-general','reddit-gear-advice');
  if(category==='drone')evidence.push('official-drone-chests');
  return {bonus:0,evidence:[...new Set(evidence)]};
}
