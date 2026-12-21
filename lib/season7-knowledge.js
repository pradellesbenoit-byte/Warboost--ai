import {canonicalLanguage} from "../i18n.js";
import {mainSquadType} from "./season6-awakening.js";
import {confirmedCompositionForSquad} from "./squad-identity.js";
import {getSeasonAdviceLocaleCopy,SEASON7_ADVANCED_COPY} from "./season-advice-copy.js";

const hasRecordedValue=value=>{
  if(value===null||value===undefined)return false;
  if(typeof value==="string")return value.trim()!=="";
  if(typeof value==="number")return Number.isFinite(value);
  if(typeof value==="boolean")return true;
  if(Array.isArray(value))return value.some(hasRecordedValue);
  if(typeof value==="object")return Object.values(value).some(hasRecordedValue);
  return false;
};

export const S7_KNOWLEDGE_REVIEWED_ON = "2026-12-21";

export const S7_CROSS_CHECKED_SOURCES = Object.freeze([
  {id:"official-wiki-home",kind:"official",reviewed_on:"2026-12-20",title:"Official Last War Wiki",url:"https://wiki.lastwar.com"},
  {id:"official-alliance-skills",kind:"official",reviewed_on:"2026-12-20",title:"Season 7 Alliance Skills and War Declarations",url:"https://wiki.lastwar.com/en/show/635"},
  {id:"official-combat-plans",kind:"official",reviewed_on:"2026-12-20",title:"Season VII: Combat plans",url:"https://wiki.lastwar.com/en/show/640"},
  {id:"official-season-map",kind:"official",reviewed_on:"2026-12-20",title:"Season 7 Interactive Map",url:"https://wiki.lastwar.com/en/show/637"},
  {id:"lastwarcodex-s7",kind:"community_updated",reviewed_on:"2026-12-20",title:"Season 7 Overview: Return to the Golden Realm (Last War Codex)",url:"https://lastwarcodex.com/a/season-7-return-to-the-golden-realm"},
  {id:"wardawgg-s7",kind:"community_updated",reviewed_on:"2026-12-20",title:"Last War Season 7 Golden Realm Guide (WarDawgg)",url:"https://www.wardawgg.com/guides/last-war-season-7-golden-realm-guide/"},
  {id:"cpt-hedge-ultimate",kind:"community_updated",reviewed_on:"2026-12-20",title:"Season 7 Ultimate Guide (CPT Hedge)",url:"https://cpt-hedge.com/guides/season-7-ultimate-guide"},
  {id:"cpt-hedge-resources",kind:"community_updated",reviewed_on:"2026-12-20",title:"Season 7 Seasonal Resources Guide (CPT Hedge)",url:"https://cpt-hedge.com/guides/season-7-seasonal-resources"},
  {id:"lastwarrank-s7",kind:"community_updated",reviewed_on:"2026-12-20",title:"Season 7 Return to the Golden Realm Overview (LastWarRank)",url:"https://lastwarrank.com/guides/season-7-overview"},
  {id:"lastwartutorial-w1",kind:"community_updated",reviewed_on:"2026-12-21",title:"Season 7 Week 1 Guide (LastWarTutorial)",url:"https://www.lastwartutorial.com/season-7-week-1/"},
  {id:"cpt-season-update",kind:"community_updated",reviewed_on:"2026-11-26",title:"CPT Hedge update log",url:"https://cpt-hedge.com/fr/updates"},
  {id:"cpt-season-map",kind:"community_updated",reviewed_on:"2026-11-26",title:"Season 7 map guide",url:"https://cpt-hedge.com/guides/season-7-map-guide"},
  {id:"cpt-s7-awakenings",kind:"community_updated",reviewed_on:"2026-12-21",title:"Season 7 Hero Awakening Guide",url:"https://cpt-hedge.com/guides/season-7-hero-awakening"},
  {id:"cpt-s7-tactics-cards",kind:"community_updated",reviewed_on:"2026-12-21",title:"Season 7 Tactics Cards Guide",url:"https://cpt-hedge.com/guides/season-7-tactics-cards"},
  {id:"lastwarrank-s7-tactics-cards",kind:"community_updated",reviewed_on:"2026-12-21",title:"Season 7 Tactics Cards (last reviewed 2026-12-16)",url:"https://lastwarrank.com/guides/season-7-tactics-cards"},
  {id:"lastwarhub-squads",kind:"community_updated",reviewed_on:"2026-12-21",title:"Last War Best Squads — Tank, Aircraft & Missile",url:"https://lastwarhub.com/en/heroes/squads/"},
  {id:"cpt-curse-lab",kind:"community_reference",reviewed_on:"2026-11-26",title:"Curse Research Lab S7 reference",url:"https://cpt-hedge.com/buildings/curse-research-lab-s7"},
  {id:"cpt-blessing-fountain",kind:"community_reference",reviewed_on:"2026-11-26",title:"Blessing Fountain S7 reference",url:"https://cpt-hedge.com/buildings/blessing-fountain-s7"},
  {id:"cpt-combat-lab",kind:"community_reference",reviewed_on:"2026-11-26",title:"Combat Lab reference",url:"https://cpt-hedge.com/buildings/combat-lab"},
  {id:"whiskey-s7-data",kind:"community_updated",reviewed_on:"2026-11-21",title:"Season 7 game-data update",url:"https://www.lastwarwhiskeykiss.com/post/season-7-game-data-update-temple-rules-combat-plan-unlocks-and-profession-skills"},
  {id:"whiskey-s7-live",kind:"community_live_details",reviewed_on:"2026-11-25",title:"Season 7 combat plans and live details",url:"https://www.lastwarwhiskeykiss.com/post/season-7-update-combat-plans-and-new-live-details"}
]);

export const S7_SOURCE_DIVERGENCES = Object.freeze([
  {
    id:"combat_plan_count",
    status:"source_divergence",
    sources:["official-combat-plans","wardawgg-s7","lastwartutorial-w1"],
    summary_fr:"Le wiki officiel (show/640) et WarDawgg listent 29 plans de combat (6 Attaque, 9 Soutien, 14 Développement), tandis que LastWarTutorial mentionne 30 plans. Les valeurs chiffrées et niveaux requis doivent être vérifiés dans le Combat Lab en jeu.",
    summary_en:"Official wiki (show/640) and WarDawgg list 29 Combat Plans (6 Attack, 9 Support, 14 Development), whereas LastWarTutorial mentions 30. Exact numbers and Combat Lab requirements must be verified in game."
  },
  {
    id:"awakening_swap_day",
    status:"source_divergence",
    sources:["lastwarrank-s7","lastwarcodex-s7"],
    summary_fr:"La fenêtre d’échange d’éveil (Awakening Swap) est rapportée à J29 par une source communautaire et à J18 par une autre : vérifier la date sur le calendrier local du serveur.",
    summary_en:"Awakening Swap timing is reported as Day 29 by one community source and Day 18 by another; verify the exact date on your server calendar."
  },
  {
    id:"profession_skill_replacement",
    status:"source_divergence",
    sources:["lastwarcodex-s7","wardawgg-s7"],
    summary_fr:"Divergence communautaire entre « Double Conversion » et « Field Combat Guard », ainsi que sur le coût de changement de profession en cours de saison : vérifier l’arbre actif en jeu.",
    summary_en:"Community sources diverge on whether 'Double Conversion' was replaced by 'Field Combat Guard' and on mid-season profession switch cost; verify the live skill tree in game."
  },
  {
    id:"faction_distribution_and_consoles",
    status:"unknown_unconfirmed",
    sources:["lastwarcodex-s7","wardawgg-s7","cpt-hedge-ultimate"],
    summary_fr:"Les règles exactes de répartition des factions (Scarlet Legion / Golden Tribe) et le rôle des 4 Consoles aux coins de la carte restent non confirmés : ne pas planifier sur des hypothèses.",
    summary_en:"Exact faction assignment rules (Scarlet Legion / Golden Tribe) and the role of the 4 corner Consoles remain unconfirmed across guides; verify in game before committing."
  },
  {
    id:"power_cells_secondary_sources",
    status:"unknown_unconfirmed",
    sources:["lastwarcodex-s7","lastwarrank-s7"],
    summary_fr:"Les Cellules d’énergie (Power Cells) proviennent du visiteur quotidien selon les guides ; d’autres sources éventuelles restent non documentées.",
    summary_en:"Power/Energy Cells are reported from the daily visitor; any secondary sources remain undocumented."
  }
]);

// Exact 29 official Combat Plans from wiki.lastwar.com/en/show/640 (6 Attack, 9 Support, 14 Development).
// Levels, star scaling, and Computing Power costs are marked verify_in_game so no unverified constant is treated as truth.
export const S7_COMBAT_PLANS = Object.freeze({
  total:29,
  counts:{attack:6,support:9,development:14},
  evidence_status:"confirmed_official_reference",
  rules_note:"Daily selection at server reset; Computing Power cost and Combat Lab requirements must be verified on the current in-game Combat Lab screen.",
  attack:Object.freeze([
    {id:"precision_strike",name:"Precision Strike",category:"attack",evidence_status:"confirmed_official_reference",focus:["pvp","alliance_war"],prerequisites:"verify_in_game"},
    {id:"preemptive_strike",name:"Preemptive Strike",category:"attack",evidence_status:"confirmed_official_reference",focus:["pvp","alliance_war"],prerequisites:"verify_in_game"},
    {id:"siege_specialist",name:"Siege Specialist",category:"attack",evidence_status:"confirmed_official_reference",focus:["pvp","city_siege"],prerequisites:"verify_in_game"},
    {id:"bugle_call",name:"Bugle Call",category:"attack",evidence_status:"confirmed_official_reference",focus:["pvp","rally"],prerequisites:"verify_in_game"},
    {id:"targeted_blast",name:"Targeted Blast",category:"attack",evidence_status:"confirmed_official_reference",focus:["pvp","city_siege"],prerequisites:"verify_in_game"},
    {id:"guardian_army",name:"Guardian Army",category:"attack",evidence_status:"confirmed_official_reference",focus:["pvp","pve"],prerequisites:"verify_in_game"}
  ]),
  support:Object.freeze([
    {id:"sandworm_bomb",name:"Sandworm Bomb",category:"support",evidence_status:"confirmed_official_reference",focus:["pvp","alliance_war"],prerequisites:"verify_in_game"},
    {id:"combat_first_aid",name:"Combat First Aid",category:"support",evidence_status:"confirmed_official_reference",focus:["pvp","defense"],prerequisites:"verify_in_game"},
    {id:"united_bastion",name:"United Bastion",category:"support",evidence_status:"confirmed_official_reference",focus:["defense","alliance_war"],prerequisites:"verify_in_game"},
    {id:"transposition",name:"Transposition",category:"support",evidence_status:"confirmed_official_reference",focus:["pvp","mobility"],prerequisites:"verify_in_game"},
    {id:"emergency_recovery",name:"Emergency Recovery",category:"support",evidence_status:"confirmed_official_reference",focus:["defense","recovery"],prerequisites:"verify_in_game"},
    {id:"prisoner_camp",name:"Prisoner Camp",category:"support",evidence_status:"confirmed_official_reference",focus:["pvp","alliance_war"],prerequisites:"verify_in_game"},
    {id:"demolition_expert",name:"Demolition Expert",category:"support",evidence_status:"confirmed_official_reference",focus:["city_siege"],prerequisites:"community_reported_engineer_verify_in_game"},
    {id:"defense_counterstrike",name:"Defense Counterstrike",category:"support",evidence_status:"confirmed_official_reference",focus:["defense"],prerequisites:"verify_in_game"},
    {id:"trench_warfare",name:"Trench Warfare",category:"support",evidence_status:"confirmed_official_reference",focus:["defense","alliance_war"],prerequisites:"verify_in_game"}
  ]),
  development:Object.freeze([
    {id:"bounty_squad",name:"Bounty Squad",category:"development",evidence_status:"confirmed_official_reference",focus:["pve","growth"],prerequisites:"verify_in_game"},
    {id:"temporary_resistance_boost",name:"Temporary Resistance Boost",category:"development",evidence_status:"confirmed_official_reference",focus:["curse_resistance","pve"],prerequisites:"verify_in_game"},
    {id:"temporary_protector_boost",name:"Temporary Protector Boost",category:"development",evidence_status:"confirmed_official_reference",focus:["pve","protectors"],prerequisites:"verify_in_game"},
    {id:"season_resource_supply",name:"Season Resource Supply",category:"development",evidence_status:"confirmed_official_reference",focus:["resources","growth"],prerequisites:"verify_in_game"},
    {id:"sacred_water_supply",name:"Sacred Water Supply",category:"development",evidence_status:"confirmed_official_reference",focus:["resources","curse_resistance"],prerequisites:"verify_in_game"},
    {id:"training_speedup_supplies",name:"Training Speed-up Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"building_speedup_supplies",name:"Building Speed-up Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"research_speedup_supplies",name:"Research Speed-up Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"protector_supplies",name:"Protector Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["pve","protectors"],prerequisites:"verify_in_game"},
    {id:"intercity_trade_supplies",name:"Intercity Trade Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"radar_supplies",name:"Radar Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"secret_task_supplies",name:"Secret Task Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"arms_race_point_supplies",name:"Arms Race Point Supplies",category:"development",evidence_status:"confirmed_official_reference",focus:["vs","growth"],prerequisites:"verify_in_game"},
    {id:"golden_sandworms_bounty",name:"Golden Sandworm's Bounty",category:"development",evidence_status:"confirmed_official_reference",focus:["resources","pve"],prerequisites:"verify_in_game"}
  ])
});

export const S7_RESOURCES = Object.freeze([
  {id:"energy_cells",names:{fr:"Cellules d’énergie",en:"Energy / Power Cells"},role:"combat_lab_upgrades",evidence_status:"community_estimate",free_sources:["daily_visitor"],end_of_season:"community_reported_profession_exp_conversion"},
  {id:"computing_power",names:{fr:"Puissance de calcul",en:"Computing Power"},role:"activate_combat_plans",evidence_status:"community_estimate",free_sources:["passive_refill"],end_of_season:"verify_in_game"},
  {id:"war_merit",names:{fr:"Mérite de guerre",en:"War Merit"},role:"war_merit_shop_and_faction_rank",evidence_status:"community_estimate",free_sources:["combat_plans","sandworms","captures","gold_dust_conquest","alliance_center"],end_of_season:"spend_before_week8_close"},
  {id:"mithril",names:{fr:"Mithril",en:"Mithril"},role:"season_buildings_and_fountains",evidence_status:"community_estimate",free_sources:["digging_strongholds","daily_first_doom_walker","alliance_center_mithril_plant","war_merit_shop"],end_of_season:"verify_in_game"},
  {id:"sacred_water",names:{fr:"Eau sacrée",en:"Sacred Water"},role:"curse_research_lab",evidence_status:"community_estimate",free_sources:["blessing_fountains","mummies","alliance_center_sacred_water_hut","war_merit_shop"],end_of_season:"community_reported_profession_exp_conversion"},
  {id:"gold_dust",names:{fr:"Poussière d’or",en:"Gold Dust"},role:"alliance_and_faction_ranking",evidence_status:"community_estimate",free_sources:["cities","alliance_center","gold_dust_conquest"],end_of_season:"determines_season_ranking"},
  {id:"curse_resistance",names:{fr:"Résistance à la malédiction",en:"Curse Resistance"},role:"mummies_bosses_and_sieges",evidence_status:"community_estimate",free_sources:["curse_research_lab","temporary_resistance_boost"],end_of_season:"verify_in_game"}
]);

export const S7_MAP_AND_BUILDINGS = Object.freeze({
  buildings:Object.freeze([
    {id:"curse_research_lab",name:"Curse Research Lab",evidence_status:"community_estimate",purpose:"Curse Resistance (upgraded with Sacred Water)"},
    {id:"blessing_fountains",name:"Blessing Fountains",evidence_status:"community_estimate",purpose:"Sacred Water generation (upgraded with Mithril)"},
    {id:"protectors_field",name:"Protector's Field",evidence_status:"community_estimate",purpose:"Desert Protector capacity"},
    {id:"combat_lab",name:"Combat Lab",evidence_status:"confirmed_official_reference",purpose:"Unlocks and upgrades the 29 Combat Plans using Energy/Power Cells"},
    {id:"alliance_center",name:"Alliance Center",evidence_status:"confirmed_official_reference",purpose:"Alliance Gold Dust & annex structures (Mithril Plant, War Merit Warehouse, Sacred Water Hut, Obelisk — verify exact unlock thresholds in game)"}
  ]),
  map_structures:Object.freeze([
    {id:"cities",name:"Cities",reported_count:100,reported_alliance_cap:8,evidence_status:"community_estimate",yields:"Gold Dust"},
    {id:"digging_strongholds",name:"Digging Strongholds / Excavation Sites",reported_count:168,reported_alliance_cap:8,evidence_status:"community_estimate",yields:"Mithril"},
    {id:"temples",name:"Temples",reported_count:30,reported_alliance_cap:3,evidence_status:"community_estimate",yields:"7 Alliance Skills"},
    {id:"great_pyramid",name:"Great Pyramid (Capitol)",reported_count:1,reported_alliance_cap:1,evidence_status:"community_estimate",yields:"Capitol Conquest objective"},
    {id:"oasis",name:"Oasis",reported_count:null,reported_alliance_cap:null,evidence_status:"community_estimate",yields:"Build an Oasis seasonal progression"},
    {id:"trade_posts",name:"Trade Posts",reported_count:10,reported_alliance_cap:null,evidence_status:"community_estimate",yields:"Timed player-held objectives"},
    {id:"consoles",name:"Corner Consoles",reported_count:4,reported_alliance_cap:null,evidence_status:"unknown_unconfirmed",yields:"Unconfirmed in public guides"}
  ]),
  temple_skills:Object.freeze([
    {id:"wormhole",name:"Wormhole",evidence_status:"community_estimate"},
    {id:"sandworm_nest",name:"Sandworm Nest",evidence_status:"community_estimate"},
    {id:"building_maintenance",name:"Building Maintenance",evidence_status:"community_estimate"},
    {id:"targeted_breakthrough",name:"Targeted Breakthrough",evidence_status:"community_estimate"},
    {id:"flame_storm",name:"Flame Storm",evidence_status:"community_estimate"},
    {id:"thunder_pulse",name:"Thunder Pulse",evidence_status:"community_estimate"},
    {id:"lunar_phase_reversal",name:"Lunar Phase Reversal",evidence_status:"community_estimate"}
  ]),
  factions:Object.freeze(["Scarlet Legion","Golden Tribe"]),
  conquests_and_duel:Object.freeze(["City Clash","Digging Stronghold Clash","Temple Conquest","Gold Dust Conquest","Capitol Conquest","Faction Duel"])
});

export const S7_AWAKENINGS = Object.freeze({
  heroes:Object.freeze([
    {id:"carlie",name:"Carlie",troop_type:"aircraft",reported_effect:"Support Pebble reduces physical damage taken by allies",source_ids:["cpt-s7-awakenings","lastwartutorial-w1"],evidence_status:"community_reference_verify_in_game",reported_window:"week_1_to_5_verify_in_game",reported_prerequisites:"5-star hero, Exclusive Weapon Lv 20, Awakening Shards (verify exact requirements in game)"},
    {id:"murphy",name:"Murphy",troop_type:"tank",reported_effect:"Awakened skill grants allies Tactics Damage Reduction",source_ids:["cpt-s7-awakenings","lastwartutorial-w1"],evidence_status:"community_reference_verify_in_game",reported_window:"week_1_to_5_verify_in_game",reported_prerequisites:"5-star hero, Exclusive Weapon Lv 20, Awakening Shards (verify exact requirements in game)"},
    {id:"mcgregor",name:"McGregor",troop_type:"missile",reported_effect:"Taunts the strongest enemy hero's Tactics skill and reduces the damage McGregor takes from it",source_ids:["cpt-s7-awakenings","lastwartutorial-w1"],evidence_status:"community_reference_verify_in_game",reported_window:"week_1_to_5_verify_in_game",reported_prerequisites:"5-star hero, Exclusive Weapon Lv 20, Awakening Shards (verify exact requirements in game)"}
  ]),
  awakening_swap_note:"Community sources diverge between Day 18 and Day 29; verify the in-game event calendar before swapping."
});

export const S7_HERO_AND_TACTICS_REFERENCE = Object.freeze({
  evidence_status:"cross_checked_community_reference_verify_in_game",
  sources:Object.freeze(["cpt-s7-awakenings","lastwartutorial-w1","cpt-s7-tactics-cards","lastwarrank-s7-tactics-cards","lastwarhub-squads"]),
  aircraft_squad:Object.freeze({
    front:Object.freeze(["Carlie","Lucius"]),
    rear:Object.freeze(["Morrison","DVA","Schuyler"]),
    roles:Object.freeze({Carlie:"team support",Lucius:"protection",Morrison:"physical damage",DVA:"primary damage",Schuyler:"control"}),
    caveat:"Starting reference, not a universal best formation."
  }),
  tactics_cards:Object.freeze([
    {id:"physical_defense",troop_type:"aircraft",target:"two front-row Aircraft heroes",reported_effect:"reduces Physical Damage taken"},
    {id:"counter_boost",troop_type:"missile",target:"two front-row Missile heroes",reported_effect:"increases counterattack damage"},
    {id:"tactics_defense",troop_type:"tank",target:"all Tank heroes",reported_effect:"reduces Tactics Damage taken"}
  ]),
  hybrid_card:{id:"4+1",status:"community_guides_report_removed",verify_owned_cards_in_game:true},
  counter_reversal:{status:"reported_available",verify_owned_card_in_game:true},
  counter_cycle:Object.freeze(["tank","missile","aircraft","tank"]),
  counter_cycle_guarantees_win:false,
  pvp_requires_opponent_and_battle_report_review:true,
  pve_requires_target_damage_and_survival_review:true,
  hybrid_murphy_may_remain_useful_when_invested_and_supported_by_battle_reports:true,
  diplomacy_requires_confirmed_alliance_identity_and_activity:true,
  never_infer_an_existing_diplomatic_agreement:true,
  faction_grouping_requires_confirmed_season_rules_and_factions:true
});

export function confirmedS7MainSquadType(state={}){
  const squad=Array.isArray(state?.squads)?state.squads[0]:null;
  if(!squad||squad.needs_rescan===true||squad.composition_conflict)return null;
  const names=confirmedCompositionForSquad(squad,1);
  if(!names)return null;
  return mainSquadType(names.map(name=>({name})));
}

export const S7_PROFESSIONS_AND_SHOPS = Object.freeze({
  professions:Object.freeze(["Engineer","War Leader"]),
  diplomat_available:false,
  evidence_status:"community_estimate",
  free_alternatives:Object.freeze([
    "Daily visitor (Energy/Power Cells and Archaeologist Hammers reported)",
    "First daily Doom Walker kill (Mithril)",
    "Alliance Center annexes & shared city/stronghold captures",
    "Daily Combat Plans for War Merit without spending real money",
    "War Merit Shop (open Weeks 1–8; verify actual in-game stock, currency and unlock rank)"
  ]),
  reward_conditions_note:"Community guides report Curse Research Lab Lv 5 for mid-season settlement and Lv 20 for final faction ranking rewards; always verify exact server conditions in game.",
  prices_invented:false
});

// Relative Day 1–56 milestones: ALWAYS anchored to the player/alliance confirmed server_start_date, never a global calendar.
export const S7_RELATIVE_MILESTONES = Object.freeze([
  {week:1,day_start:1,day_end:7,phase:"launch_foundation",evidence_status:"community_relative_reference",
    fr:"J1–J7 : Curse Research Lab & Blessing Fountains (J1), Centre d’alliance (J2), premiers affrontements de villes & Oasis (J3), Combat Lab et première fenêtre d’éveil (vérifier les compteurs locaux en jeu).",
    en:"Days 1–7: Curse Research Lab & Blessing Fountains (D1), Alliance Center (D2), first City Clash & Oasis (D3), Combat Lab and first Awakening window (verify local server timers in game)."},
  {week:2,day_start:8,day_end:14,phase:"expansion_trade",evidence_status:"community_relative_reference",
    fr:"J8–J14 : Momies / Return of the Dead, montée des villes intermédiaires, ouverture des postes commerciaux (J14) et marteaux d’archéologue en boutique Mérite de guerre (à vérifier en jeu).",
    en:"Days 8–14: Mummies / Return of the Dead, mid-tier cities, Trade Posts opening (D14), and Archaeologist Hammers in War Merit Shop (verify in game)."},
  {week:3,day_start:15,day_end:21,phase:"factions_temples",evidence_status:"community_relative_reference",
    fr:"J15–J21 : Factions (Scarlet Legion / Golden Tribe), début de conquête des Temples (J15), villes haut niveau, promotion UR héritée et 2e fenêtre d’éveil (règles exactes à confirmer en jeu).",
    en:"Days 15–21: Factions (Scarlet Legion / Golden Tribe), Temple Conquest opening (D15), higher-level cities, legacy UR promotion and 2nd Awakening window (confirm live rules in game)."},
  {week:4,day_start:22,day_end:28,phase:"midseason_capitol",evidence_status:"community_relative_reference",
    fr:"J22–J28 : Nouveaux Temples, début des conquêtes Poussière d’or (J24/J27), Conquête du Capitole / Grande Pyramide et règlement de mi-saison (J28 ; vérifier le prérequis du Curse Lab en jeu).",
    en:"Days 22–28: Additional Temples, Gold Dust Conquest starts (D24/D27), Great Pyramid Capitol Conquest and mid-season settlement (D28; verify Curse Lab prerequisite in game)."},
  {week:5,day_start:29,day_end:35,phase:"late_temples_awakening",evidence_status:"community_relative_reference",
    fr:"J29–J35 : Temples supérieurs, poursuite des conquêtes Poussière d’or, 3e fenêtre d’éveil et éventuel échange d’éveil (divergence J18/J29 à vérifier sur le calendrier serveur).",
    en:"Days 29–35: Higher-tier Temples, ongoing Gold Dust Conquests, 3rd Awakening window and Awakening Swap (D18/D29 divergence — verify on server calendar)."},
  {week:6,day_start:36,day_end:42,phase:"all_temples_conquest",evidence_status:"community_relative_reference",
    fr:"J36–J42 : Tous les Temples ouverts (J36), conquêtes Poussière d’or clés et consolidation de la résistance et des plans de combat.",
    en:"Days 36–42: All Temples open (D36), key Gold Dust Conquests, and consolidating Curse Resistance and Combat Plans."},
  {week:7,day_start:43,day_end:49,phase:"faction_duel",evidence_status:"community_relative_reference",
    fr:"J43–J49 : Dernières conquêtes Poussière d’or (J45/J48) et Duel de factions (J49) ; préparer les plans Attaque/Soutien et la coordination R4/R5.",
    en:"Days 43–49: Final Gold Dust Conquests (D45/D48) and Faction Duel (D49); align Attack/Support Combat Plans and R4/R5 coordination."},
  {week:8,day_start:50,day_end:56,phase:"summary_rewards",evidence_status:"community_relative_reference",
    fr:"J50–J56 : Bilan de saison, récompenses finales et clôture de la boutique Mérite de guerre (vérifier la date de fermeture et les conversions de ressources en jeu).",
    en:"Days 50–56: Season Summary, final rewards and War Merit Shop closing (verify closing timer and leftover resource conversions in game)."}
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseLocalServerStartDate(value) {
  const clean = String(value ?? "").trim();
  if (!ISO_DATE_RE.test(clean)) return null;
  const parsed = Date.parse(`${clean}T00:00:00.000Z`);
  return Number.isFinite(parsed) ? clean : null;
}

export function computeRelativeSeasonDay({server_start_date = null, day = null} = {}, now = Date.now()) {
  const startIso = parseLocalServerStartDate(server_start_date);
  if (startIso) {
    const startMs = Date.parse(`${startIso}T00:00:00.000Z`);
    const nowDate = new Date(now);
    const todayUtcMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
    const diffDays = Math.floor((todayUtcMs - startMs) / 86400000) + 1;
    if (diffDays < 1) {
      return {relative_day:null,days_until_start:1 - diffDays,source:"server_start_date",server_start_date:startIso,phase:"preseason_countdown",milestone:null};
    }
    if (diffDays > 56) {
      return {relative_day:56,overflow_days:diffDays - 56,source:"server_start_date",server_start_date:startIso,phase:"post_day_56_verify_in_game",milestone:S7_RELATIVE_MILESTONES[7]};
    }
    const milestone = S7_RELATIVE_MILESTONES.find(m => diffDays >= m.day_start && diffDays <= m.day_end) || null;
    return {relative_day:diffDays,source:"server_start_date",server_start_date:startIso,phase:milestone?.phase || "active",milestone};
  }
  const explicitDay = day !== null && day !== undefined && String(day).trim() !== "" ? Number(day) : null;
  if (Number.isInteger(explicitDay) && explicitDay >= 1 && explicitDay <= 56) {
    const milestone = S7_RELATIVE_MILESTONES.find(m => explicitDay >= m.day_start && explicitDay <= m.day_end) || null;
    return {relative_day:explicitDay,source:"confirmed_manual_day",server_start_date:null,phase:milestone?.phase || "active",milestone};
  }
  return {relative_day:null,source:"none",server_start_date:null,phase:"unknown",milestone:null};
}

export function s7AwakeningForSquadType(mainType, locale = "fr", localizedAdvice = {}) {
  const localeCode=canonicalLanguage(locale)||"en-GB";
  const copy=SEASON7_ADVANCED_COPY[localeCode]||SEASON7_ADVANCED_COPY["en-GB"];
  const isFr = localeCode === "fr";
  const resolvedAdvice={
    awakeningMatched:localizedAdvice.awakeningMatched||copy.awakening_matched,
    awakeningUnknown:localizedAdvice.awakeningUnknown||copy.awakening_unknown,
    troops:localizedAdvice.troops||getSeasonAdviceLocaleCopy(localeCode).troops
  };
  const typeAliases={aircraft:"aircraft",air:"aircraft",avion:"aircraft",tank:"tank",char:"tank",missile:"missile",missiles:"missile"};
  const normalized = typeAliases[String(mainType || "").trim().toLowerCase()]||"";
  const match = S7_AWAKENINGS.heroes.find(h => h.troop_type === normalized) || null;
  if (!match) {
    return {
      status:"squad_type_unknown",
      recommended_hero:null,
      eligible_heroes:S7_AWAKENINGS.heroes.map(h => h.name),
      evidence_status:"community_estimate",
      guidance_text:resolvedAdvice.awakeningUnknown|| (isFr
        ? "Confirme d’abord le type de ton escouade principale (Avion → Carlie, Tank → Murphy, Missile → McGregor) avant d’engager des fragments d’éveil S7 ; vérifie les prérequis exacts en jeu."
        : "Confirm your main squad troop type first (Aircraft → Carlie, Tank → Murphy, Missile → McGregor) before committing S7 Awakening shards; verify exact prerequisites in game.")
    };
  }
  const typeLabel=resolvedAdvice.troops?.[normalized]||({aircraft:isFr?"Avion":"Aircraft",tank:"Tank",missile:"Missile"})[normalized];
  return {
    status:"matched_main_squad",
    recommended_hero:match.name,
    troop_type:match.troop_type,
    eligible_heroes:S7_AWAKENINGS.heroes.map(h => h.name),
    evidence_status:match.evidence_status,
    guidance_text:(resolvedAdvice.awakeningMatched|| (isFr
      ? "Escouade principale {type} confirmée : {hero} est l’éveil S7 correspondant à examiner en premier."
      : "Confirmed {type} main squad: {hero} is the matching S7 Awakening to review first."))
      .replaceAll("{type}",typeLabel)
      .replaceAll("{hero}",match.name)
  };
}

function powerTier(powerM) {
  const p = Number(powerM);
  if (!Number.isFinite(p) || p <= 0) return "unknown";
  if (p >= 35) return "high";
  if (p >= 20) return "mid";
  return "developing";
}

export function buildPersonalizedS7Plan({
  state = {},
  mainType = null,
  mainPowerM = null,
  locale = "fr",
  now = Date.now(),
  canonicalRoleVerified = false,
  adviceCopy = {}
} = {}) {
  const isFr = canonicalLanguage(locale) === "fr";
  const season = state?.season || {};
  const relative = computeRelativeSeasonDay({server_start_date:season.server_start_date, day:season.day}, now);
  const role = canonicalRoleVerified ? String(state?.player?.role || "").toUpperCase() : "PLAYER";
  const isLeader = role === "R4" || role === "R5";
  const availability = String(state?.player_context?.availability || state?.player?.availability || "unknown").trim().toLowerCase();
  const tier = powerTier(mainPowerM ?? state?.squads?.[0]?.power);
  const confirmedMainType=confirmedS7MainSquadType(state);
  const awakening = s7AwakeningForSquadType(confirmedMainType, locale, adviceCopy);
  const mainSquadHeroes=Array.isArray(state?.squads?.[0]?.heroes)?state.squads[0].heroes:[];
  const hasResources = Boolean(state?.resources && typeof state.resources === "object" && Object.keys(state.resources).some(k => /mithril|sacred.?water|gold.?dust|war.?merit|energy.?cells/i.test(k)));

  const dayLabel = relative.relative_day ? `J${relative.relative_day}` : (isFr ? "jour serveur non confirmé" : "server day unconfirmed");
  const milestoneNote = relative.milestone
    ? (isFr ? relative.milestone.fr : relative.milestone.en)
    : (isFr ? "Renseigne la date locale de début S7 de ton serveur pour activer les repères relatifs J1–J56." : "Set your server's local S7 start date to enable relative Day 1–56 milestones.");

  const priorities = [
    {
      rank:1,
      id:"curse_and_buildings",
      evidence_status:"community_estimate",
      verify_in_game:true,
      heading:isFr ? "Résistance à la malédiction & bâtiments de saison" : "Curse Resistance & season buildings",
      guidance_text:isFr
        ? `Priorité #1 (${dayLabel}) : maintiens le Curse Research Lab et les Blessing Fountains en priorité avec le Mithril et l’Eau sacrée gratuits (sites de fouilles, premier Doom Walker quotidien, annexes du Centre d’alliance). Vérifie le prochain seuil en jeu.`
        : `Priority #1 (${dayLabel}): keep Curse Research Lab and Blessing Fountains moving using free Mithril and Sacred Water sources (Digging Strongholds, daily first Doom Walker, Alliance Center annexes). Verify next threshold in game.`
    },
    {
      rank:2,
      id:isLeader ? "alliance_map_and_plans" : "combat_plans_and_merit",
      evidence_status:"confirmed_official_reference",
      verify_in_game:true,
      heading:isLeader
        ? (isFr ? "Coordination R4/R5 : villes, temples et plans de combat" : "R4/R5 coordination: cities, temples and Combat Plans")
        : (isFr ? "Plans de combat quotidiens & Mérite de guerre" : "Daily Combat Plans & War Merit"),
      guidance_text:isLeader
        ? (isFr
            ? `Rôle ${role} : vérifie les plafonds d’alliance en jeu (villes, sites de fouilles, temples), coordonne les compétences de temple selon les disponibilités réelles et synchronise les plans Attaque/Soutien avant les conquêtes.`
            : `${role} role: verify alliance caps in game (cities, digging strongholds, temples), coordinate temple skills with confirmed availability, and align Attack/Support Combat Plans before conquests.`)
        : (isFr
            ? `Active tes plans Développement ou Soutien/Attaque visibles dans le Combat Lab selon ta disponibilité (${availability === "low" ? "session courte : privilégie les plans Développement rapides" : "selon ton objectif VS/PvE/PvP"}) pour cumuler du Mérite de guerre sans dépense réelle.`
            : `Activate visible Development or Support/Attack Combat Plans in your Combat Lab matching your availability (${availability === "low" ? "short session: favor quick Development plans" : "aligned with your VS/PvE/PvP goal"}) to earn free War Merit.`)
    },
    {
      rank:3,
      id:"awakening_and_shop",
      evidence_status:"community_estimate",
      verify_in_game:true,
      heading:isFr ? "Éveil S7 aligné sur l’escouade & alternatives gratuites" : "Squad-aligned S7 Awakening & free shop alternatives",
       guidance_text:`${awakening.guidance_text} ${isFr
        ? (hasResources ? "Compare tes stocks enregistrés avant toute dépense en boutique Mérite de guerre ; aucun achat payant n’est suggéré." : "Enregistre ou vérifie tes stocks en jeu avant de dépenser en boutique Mérite de guerre ; privilégie les sources gratuites (visiteur quotidien, captures, Doom Walker).")
        : (hasResources ? "Check your recorded stocks before spending in the War Merit Shop; no paid purchase is recommended." : "Verify your in-game stocks before spending War Merit; prioritize free sources (daily visitor, captures, Doom Walker).")}`
    }
  ];

  const baseDay = relative.relative_day || 1;
  const sevenDayPlan = Array.from({length:7}, (_, idx) => {
    const relDay = relative.relative_day ? Math.min(56, baseDay + idx) : null;
    const stepLabelsFr = [
      "Relever la date serveur, la résistance actuelle et les stocks (Mithril, Eau sacrée, Mérite de guerre) ; récupérer le visiteur quotidien.",
      "Prioriser les améliorations Curse Research Lab / Blessing Fountains selon les coûts visibles en jeu.",
      "Activer les plans de combat Développement/Soutien adaptés au jour VS et à ta disponibilité.",
      isLeader ? "Réviser la carte d’alliance (villes, sites de fouilles, annexes du Centre d’alliance) et la disponibilité des membres." : "Vérifier l’alignement d’éveil S7 (Carlie/Murphy/McGregor) avec l’escouade principale sans dépenser à l’aveugle.",
      "Consolider les sources gratuites (premier Doom Walker, captures, quêtes de saison) avant tout passage en boutique Mérite de guerre.",
      isLeader ? "Préparer les plans Attaque/Soutien et les compétences de temple pour les créneaux de conquête ou duel confirmés." : "Conserver la Puissance de calcul et les plans adaptés aux créneaux d’événement confirmés de l’alliance.",
      "Bilan de la semaine : actualiser l’état S7 dans WarBoost et vérifier les seuils de récompenses affichés en jeu."
    ];
    const stepLabelsEn = [
      "Confirm local server day, current Curse Resistance and stocks (Mithril, Sacred Water, War Merit); collect daily visitor.",
      "Prioritize Curse Research Lab / Blessing Fountains upgrades using verified in-game costs.",
      "Activate Development/Support Combat Plans matching the real VS day and your session availability.",
      isLeader ? "Review alliance map caps (cities, digging strongholds, Alliance Center annexes) and confirmed member availability." : "Check S7 Awakening alignment (Carlie/Murphy/McGregor) with your main squad before spending shards.",
      "Collect free sources first (daily Doom Walker, captures, season tasks) before spending in the War Merit Shop.",
      isLeader ? "Coordinate Attack/Support Combat Plans and temple skills for confirmed conquest or duel windows." : "Reserve Computing Power and combat plans for your alliance's confirmed event windows.",
      "Weekly check-in: refresh your S7 state in WarBoost and verify reward thresholds shown in game."
    ];
    return {
      offset_day:idx + 1,
      relative_season_day:relDay,
      guidance_text:isFr ? stepLabelsFr[idx] : stepLabelsEn[idx],
      verify_in_game:true
    };
  });

  return {
    season_number:7,
    relative_schedule:relative,
    milestone_note:milestoneNote,
    profile_factors:{
      power_tier:tier,availability,role,has_recorded_resources:hasResources,
      confirmed_main_squad_type:confirmedMainType,
      main_squad_investment_recorded:mainSquadHeroes.some(hero=>
        ["stars","level","power","exclusive_weapon","exclusive_weapon_level","weapon_level","awakening","awakening_level","skills"]
          .some(key=>hasRecordedValue(hero?.[key]))
      ),
      drone_recorded:Boolean(state?.drone&&typeof state.drone==="object"&&Object.entries(state.drone)
        .some(([key,value])=>/level|power|boost/i.test(key)&&hasRecordedValue(value))),
      technology_recorded:hasRecordedValue(state?.technology),
      objective_focus:adviceCopy.objectiveFocus||null,
      opponent_and_battle_reports_available:false,
      verified_diplomatic_partner_data_available:false,
      confirmed_faction_grouping_data_available:false
    },
    hero_tactics_guidance:adviceCopy.heroTactics||"",
    objective_guidance:adviceCopy.objectiveGuidance||null,
    top_three_priorities:priorities,
    seven_day_plan:sevenDayPlan,
    awakening_guidance:awakening,
    exact_prices_invented:false,
    exact_quantities:false,
    in_game_rules_priority:true,
    reviewed_on:S7_KNOWLEDGE_REVIEWED_ON
  };
}
