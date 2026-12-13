export const GEAR_PROMOTION_REFERENCE=Object.freeze({
  reviewed_at:"2026-12-13",
  status:"dated_community_reference",
  unit:"one Legendary gear piece",
  star_costs:Object.freeze([
    Object.freeze({step:"40 → 1★",gold_m:93.6,ore_k:62.5,ceramic:750,blueprints:5,blueprint_kind:"Legendary"}),
    Object.freeze({step:"1★ → 2★",gold_m:121.6,ore_k:81,ceramic:975,blueprints:10,blueprint_kind:"Legendary"}),
    Object.freeze({step:"2★ → 3★",gold_m:150,ore_k:100,ceramic:1200,blueprints:15,blueprint_kind:"Legendary"}),
    Object.freeze({step:"3★ → 4★",gold_m:178,ore_k:118.5,ceramic:1425,blueprints:20,blueprint_kind:"Legendary"}),
    Object.freeze({step:"4★ → 5★",gold_m:206,ore_k:138,ceramic:1650,blueprints:10,blueprint_kind:"Mythic"})
  ]),
  sources:Object.freeze([
    Object.freeze({title:"Packsify gear guide",updated_at:"2026-10-31",url:"https://www.packsify.com/blogs/last-war-survival-gear-guide"}),
    Object.freeze({title:"Last War Survival gear upgrade guide",updated_at:"2026-11",url:"https://lastwarsurvival.com/guides/gear-upgrade"})
  ])
});

const clean=value=>String(value||"").trim().toLowerCase();

export function gearRoleForHero(heroName,confirmedRole=""){
  const hero=clean(heroName),role=clean(confirmedRole);
  if(/support|soutien/.test(role)||hero==="marshall")return "support";
  if(/front|tank|defen[cs]/.test(role)||["williams","murphy"].includes(hero))return "frontline";
  if(/dps|damage|degat|dégât|attaque/.test(role)||["kimberly","stetmann"].includes(hero))return "damage";
  return "unknown";
}

export function gearRoleReference(role){
  if(role==="damage")return "damage";
  if(role==="frontline")return "frontline";
  if(role==="support")return "support";
  return "unknown";
}
