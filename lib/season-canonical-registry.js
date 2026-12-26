import {canonicalLanguage} from "../i18n.js";
import {seasonPlanCopy, seasonUiCopy, seasonMobileBriefCopy, fillTemplate} from "./season-canonical-i18n.js";
import {seasonCoachQualityCopy} from "./season-coach-quality-copy.js";
import {legacySeasonReference} from "./season-legacy-reference.js";
import {seasonAdviceLocale,getSeasonAdviceLocaleCopy, SEASON7_ADVANCED_COPY} from "./season-advice-copy.js";
import {seasonManualCopy} from "./season-manual-copy.js";
import {S6_AWAKENING_HEROES, S6_AWAKENING_MIN_STARS, S6_AWAKENING_MIN_EX, S6_AWAKENING_UNLOCK_SHARDS} from "./season6-awakening.js";
import {
  S7_KNOWLEDGE_REVIEWED_ON,
  S7_CROSS_CHECKED_SOURCES,
  S7_SOURCE_DIVERGENCES,
  S7_COMBAT_PLANS,
  S7_RESOURCES,
  S7_MAP_AND_BUILDINGS,
  S7_AWAKENINGS,
  confirmedS7MainSquadType,
  S7_PROFESSIONS_AND_SHOPS,
  S7_RELATIVE_MILESTONES,
  parseLocalServerStartDate,
  s7AwakeningForSquadType
} from "./season7-knowledge.js";

export const CANONICAL_REGISTRY_REVIEWED_ON = "2026-12-20";

const src = (id, kind, source_name, url, reviewed_on = CANONICAL_REGISTRY_REVIEWED_ON) =>
  Object.freeze({id, kind, reviewed_on, source_name, url});

export const SEASON_CANONICAL_REGISTRY = Object.freeze({
  0: Object.freeze({
    number: 0,
    code: "S0",
    name: "Pre-Season (Server Foundation)",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 120,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s0-cpt-timeline", "community_updated", "Complete Last War: Survival Timeline & Unlock Schedule (CPT Hedge)", "https://cpt-hedge.com/guides/timeline"),
      src("s0-codex-seasons", "community_updated", "How Seasons Work (Last War Codex)", "https://lastwarcodex.com/a/how-seasons-work"),
      src("s0-tut-heroes", "community_updated", "Heroes Guide (Last War Tutorial)", "https://lastwartutorial.com/heroes"),
      src("s0-tut-capitol", "community_updated", "The Capitol Guide (Last War Tutorial)", "https://www.lastwartutorial.com/the-capitol"),
      src("s0-tut-pre-s1", "community_updated", "Season 1 Pre-Season Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-1-pre-season"),
      src("s0-official-wiki", "official", "Official Last War Wiki — Best Squad", "https://wiki.lastwar.com/en/show/18")
    ]),
    divergences: Object.freeze([
      {
        id: "s0_duration_varies_by_server",
        status: "server_dependent",
        detail: "Community timelines report ~120 days before Season 1, but exact S1 opening and S1 Pre-Season (2 weeks) depend on server cluster age; always check your server countdown in game."
      }
    ]),
    limits: Object.freeze([
      "Exact bundle prices and server-specific event dates vary by server age and are never invented.",
      "Age of Oil / HQ31+ unlocks occur later in server progression; verify live tech prerequisites in game."
    ]),
    server_progression: "HQ foundation toward HQ30, Tech (VS / Special Forces), first 5-hero mono-type squad, Capitol Conquest (~D25), Desert Storm (~D12), and 2-week Season 1 Pre-Season.",
    resources: Object.freeze(["Gold", "Iron", "Food", "Valor Badges", "Hero EXP", "Upgrade Ore", "Diamonds"]),
    buildings: Object.freeze(["Headquarters", "Tech Center", "Tank/Air/Missile Centers", "Barracks", "Training Grounds", "Alliance Center"]),
    resistance_mechanic: "No seasonal virus/curse resistance in S0; focus on HQ, Tech, Drone and main squad formation bonus.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze([]),
      awakenings: Object.freeze([]),
      exclusive_weapons: Object.freeze([]),
      key_releases: Object.freeze(["Murphy (Tavern D1)", "Kimberly (D1; Tavern D61)", "Carlie & DVA (D8; Tavern D61)", "Tesla & Swift (D15; Tavern D61)", "Marshall (Tavern D28)", "Williams (D29)", "Schuyler (D36)", "McGregor (D43)", "Stetmann (D57)", "Lucius (D64)", "Morrison (D71)", "Adam (D85)", "Fiona (D99)"])
    }),
    professions: Object.freeze(["Unlocks in Season 1 (not yet active in S0)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["Tavern recruitment (free UR unlocks D1/D28/D61)", "Alliance Store", "Honor Store", "Campaign Store", "Hidden Treasure chests (D29/D60)"]),
      paid_caution: "Never assume Battle Pass or pack prices; verify live offers in game and favor free Tavern/Store progression first."
    }),
    events: Object.freeze(["Alliance Duel (VS)", "Arms Race", "Exercise Escalation (Marshall)", "Desert Storm (~D12)", "City Clash I–VI (~D5–D21)", "Capitol Conquest (~D25)", "S1 Pre-Season (2 weeks before S1)"]),
    map_and_conquests: "Single-server map: Cities I–VI leading to Capitol Conquest and Ministry/Title rotation.",
    alliance_strategy: "Build an active roster, align VS days, coordinate Capitol titles/buffs, and prepare main squads before S1 Pre-Season.",
    relative_milestones: Object.freeze([
      {window: "D1–D28", focus: "HQ & Tech ramp, City Clash I–VI, Desert Storm (~D12), Capitol Conquest (~D25), Marshall Tavern (~D28)."},
      {window: "D29–D61", focus: "Hidden Treasure shards, mono-type squad consolidation, Tavern UR expansion (~D61: Kimberly/DVA/Carlie/Tesla/Swift)."},
      {window: "D62–D105", focus: "Special Forces / T10 groundwork, Drone & Gear leveling, late UR wave (Lucius/Morrison/Adam/Fiona)."},
      {window: "D106–D120+", focus: "S1 Pre-Season (2 weeks): save speedups/stamina and align alliance for Crimson Plague."}
    ])
  }),

  1: Object.freeze({
    number: 1,
    code: "S1",
    name: "The Crimson Plague",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s1-codex-overview", "community_updated", "Season 1 Overview: The Crimson Plague (Last War Codex)", "https://lastwarcodex.com/a/season-1-overview-crimson-plague"),
      src("s1-codex-cities", "community_updated", "Season 1: Virus, Strongholds & Cities (Last War Codex)", "https://lastwarcodex.com/a/season-1-virus-strongholds-cities"),
      src("s1-tut-main", "community_updated", "Season 1 – The Crimson Plague (Last War Tutorial)", "https://www.lastwartutorial.com/season-1-the-crimson-plague/"),
      src("s1-tut-professions", "community_updated", "Professions – Engineer and War Leader (Last War Tutorial)", "https://www.lastwartutorial.com/professions-engineer-and-war-leader"),
      src("s1-cpt-buildings", "community_reference", "Buildings Guide (CPT Hedge)", "https://cpt-hedge.com/buildings")
    ]),
    divergences: Object.freeze([
      {
        id: "s1_ew_exact_unlock_day",
        status: "community_estimate",
        detail: "Community guides report Exclusive Weapons in Weeks 1, 3 and 6 (Kimberly D4, DVA W3 D4, Tesla W6); verify exact Battle Pass / recruitment dates on your server."
      }
    ]),
    limits: Object.freeze([
      "Exact upgrade costs for Protein Farms and Virus Research Institute vary by level and must be verified in game.",
      "Cross-server war declaration days depend on the live server schedule."
    ]),
    server_progression: "2-week Pre-Season + 8 active weeks + Celebration/Settlement; first seasonal expansion introducing Virus Resistance, Professions, UR promotion and Exclusive Weapons.",
    resources: Object.freeze(["Immune Protein", "Mutant Crystals", "Genetic Fragments", "Alliance Influence"]),
    buildings: Object.freeze(["Virus Research Institute", "Protein Farms", "Tank/Aircraft/Missile Season Bases"]),
    resistance_mechanic: "Virus Infection & Virus Resistance raised via the Virus Research Institute; compare resistance against zombie/stronghold requirement before attacking.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Mason (SSR → UR, Week 2)"]),
      awakenings: Object.freeze([]),
      exclusive_weapons: Object.freeze(["Kimberly (Week 1)", "DVA (Week 3)", "Tesla (Week 6)"]),
      key_releases: Object.freeze([])
    }),
    professions: Object.freeze(["Engineer (recommended early for building/research speed & resource efficiency)", "War Leader (PvP/war weeks; switch via Profession Change Certificate)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["Genetic Fragment combination for Mutant Crystals", "First-kill & seasonal milestone rewards", "Season Store medals carried forward"]),
      paid_caution: "Exclusive Weapon Battle Passes and weekly passes are optional; verify live prices and prioritize free progression first."
    }),
    events: Object.freeze(["Stronghold & City Unlocks (D4–D21)", "City of Apocalypse (~D28)", "Cross-server City Wars (Week 4+)", "Season Celebration / Settlement"]),
    map_and_conquests: "Alliances push from edges toward Strongholds, Cities (Lv 1–6 yielding Influence), and the City of Apocalypse.",
    alliance_strategy: "Prioritize Virus Research Institute on every member, chain Strongholds toward high-Influence Cities, and coordinate Week 4+ war days.",
    relative_milestones: Object.freeze([
      {window: "W1–W2 (D1–D14)", focus: "Protein Farms + Virus Research Institute, Kimberly EW (W1), Mason SSR→UR (W2), early Strongholds & Cities."},
      {window: "W3–W4 (D15–D28)", focus: "DVA EW (W3), higher Cities, City of Apocalypse (~D28), cross-server war days begin."},
      {window: "W5–W6 (D29–D42)", focus: "Tesla EW (W6), defending/contesting high-Influence Cities."},
      {window: "W7–W8 (D43–D56)", focus: "Final Influence push, settlement rewards and leftover Profession EXP conversion."}
    ])
  }),

  2: Object.freeze({
    number: 2,
    code: "S2",
    name: "Polar Storm",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s2-tut-main", "community_updated", "Season 2 – Polar Storm Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-2-polar-storm/"),
      src("s2-codex-temp", "community_updated", "Season 2: Temperature, Furnaces & Rare Soil War (Last War Codex)", "https://lastwarcodex.com/a/season-2-temperature-furnaces-rare-soil-war"),
      src("s2-tut-w1", "community_updated", "Season 2 Week 1 Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-2-week-1"),
      src("s2-tut-w6", "community_updated", "Season 2 Week 6 Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-2-week-6"),
      src("s2-cpt-supply", "community_updated", "Season 2 Supply Collection Event Guide (CPT Hedge)", "https://cpt-hedge.com/guides/supply-collection")
    ]),
    divergences: Object.freeze([
      {
        id: "s2_coal_priority_style",
        status: "community_estimate",
        detail: "Community guides balance Coal differently between emergency heat, Factories, Alliance Furnace donations and Overdrive; adapt to active blizzard temperatures in game."
      }
    ]),
    limits: Object.freeze([
      "Exact Cold Wave schedules and blizzard temperatures must be verified on your server's live timer.",
      "Shop stock and exact costs are verified in game, never invented."
    ]),
    server_progression: "8-week frozen map campaign centered on temperature survival (-15°C edge to -80°C Capitol), Coal/Furnace economy, and Rare Soil War.",
    resources: Object.freeze(["Coal", "Titanium Alloy", "Rare Soil"]),
    buildings: Object.freeze(["High-Heat Furnace", "Alliance Furnace", "Titanium Alloy Factory"]),
    resistance_mechanic: "Virus Resistance via High-Heat Furnace + Temperature survival: bases below -20°C freeze after 5 minutes (no relocate/rally); +4°C or warmer grants output bonus.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Violet (SSR → UR, Week 3)"]),
      awakenings: Object.freeze([]),
      exclusive_weapons: Object.freeze(["Murphy", "Carlie", "Swift"]),
      key_releases: Object.freeze([])
    }),
    professions: Object.freeze(["Engineer / War Leader (level cap extended to Lv 70)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["Supply Collections (Scattered Supplies)", "Season 2 persistent store (medals carry over from S1)", "Alliance Furnace warming / milestone chests"]),
      paid_caution: "Verify live shop offers and prioritize Coal/Titanium efficiency before any paid option."
    }),
    events: Object.freeze(["Cold Wave Alerts", "Supply Collections", "Dig Sites & Cities", "Rare Soil War & Showdown (Week 6)", "Faction settlement (Rebels vs Gendarmerie)"]),
    map_and_conquests: "Dig Sites produce Coal and Rare Soil; Cities yield Rare Soil; Alliance Furnace coverage protects territory during Cold Waves.",
    alliance_strategy: "Keep Alliance Furnace funded before Cold Waves, coordinate warming allies, secure Dig Sites early, and plan Rare Soil War raids/defenses.",
    relative_milestones: Object.freeze([
      {window: "W1–W2 (D1–D14)", focus: "High-Heat Furnace & Titanium Alloy Factories, Murphy EW, initial Dig Sites and Cold Wave prep."},
      {window: "W3–W4 (D15–D28)", focus: "Violet SSR→UR (W3), faction alignment (Rebels / Gendarmerie), deeper cold zones."},
      {window: "W5–W6 (D29–D42)", focus: "Severe Cold Wave alerts (-110°C reported), Rare Soil Showdown, Carlie/Swift EW windows."},
      {window: "W7–W8 (D43–D56)", focus: "Final Rare Soil rankings, settlement rewards and persistent season store spending."}
    ])
  }),

  3: Object.freeze({
    number: 3,
    code: "S3",
    name: "Golden Kingdom",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s3-wiki-oasis", "official", "S3 Guide: Build an Oasis (Official Last War Wiki)", "https://wiki.lastwar.com/en/show/91"),
      src("s3-wiki-resistance", "official", "S3 Resistance (Official Last War Wiki)", "https://wiki.lastwar.com/en/show/111"),
      src("s3-wiki-schedule", "official", "Season 3 Event Schedule (Official Last War Wiki)", "https://wiki.lastwar.com/en/show/67"),
      src("s3-tut-main", "community_updated", "Season 3 – Golden Kingdom Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-3-golden-kingdom/"),
      src("s3-tut-w3", "community_updated", "Season 3 Week 3 Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-3-week-3"),
      src("s3-tut-w4", "community_updated", "Season 3 Week 4 Guide (Last War Tutorial)", "https://www.lastwartutorial.com/season-3-week-4"),
      src("s3-cpt-artifacts", "community_updated", "Season 3 Desert Artifacts Event Guide (CPT Hedge)", "https://cpt-hedge.com/guides/desert-artifacts")
    ]),
    divergences: Object.freeze([
      {
        id: "s3_oasis_greenification_pace",
        status: "community_estimate",
        detail: "Official Wiki (show/91) notes Quarry/Trade Post greenification from Week 5; exact server progression depends on Warzone collective greenification."
      }
    ]),
    limits: Object.freeze([
      "Official Wiki show/67 schedule is image-based; verify exact daily timers directly in game.",
      "Desert Bazaar weekly stock resets and exact costs must be checked in game."
    ]),
    server_progression: "7-day Pre-Season + 8 active weeks in desert Golden Kingdom featuring Curse Resistance, Desert Protectors, Oasis greenification, Sandworms and Spice Wars.",
    resources: Object.freeze(["Mithril", "Sacred Water", "Spice", "Sandworm Scales"]),
    buildings: Object.freeze(["Blessing Fountain", "Curse Research Lab", "Protector's Field", "Altar", "Alliance Center"]),
    resistance_mechanic: "Curse Resistance upgraded via Curse Research Lab using Sacred Water; balance Curse Resistance with Desert Protectors without needlessly sacrificing troops.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Scarlett (SSR → UR, Week 3; legacy Mason/Violet also eligible)"]),
      awakenings: Object.freeze([]),
      exclusive_weapons: Object.freeze(["Marshall", "Schuyler (Week 3)", "McGregor"]),
      key_releases: Object.freeze([])
    }),
    professions: Object.freeze(["Engineer / War Leader (level cap extended to Lv 100; Double Greenification & Sandworm Claw skills)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["Desert Bazaar (weekly reset via Sandworm Scales)", "Season 3 Store", "Desert Artifacts & 10 Sphinx locations"]),
      paid_caution: "Weekly Resistance Pass is optional; verify live value and exhaust free Doom Elite rallies, Sandworms and Oasis rewards first."
    }),
    events: Object.freeze(["Build an Oasis (greenification)", "Desert Artifacts", "Sandworms (Small/Large/Giant)", "Spice Wars (Week 4+)", "Pyramid War"]),
    map_and_conquests: "Cities & Ancient Tombs / Square of Judgment (City 5/6 in W3), Oasis tiles, Spice plundering (W4+), and faction Pyramid War.",
    alliance_strategy: "Prioritize Curse Research Lab and Blessing Fountains early, coordinate Recon Plane greenification for Warzone rewards, and plan Spice Wars defense/offense.",
    relative_milestones: Object.freeze([
      {window: "W1–W2 (D1–D14)", focus: "Blessing Fountains, Curse Research Lab, Protector's Field, early Sandworms & Oasis start."},
      {window: "W3 (D15–D21)", focus: "Scarlett SSR→UR, Schuyler EW, faction assignment, City 5/6 unlocks."},
      {window: "W4–W5 (D22–D35)", focus: "Spice Wars start, Pyramid War, Quarry/Trade Post greenification (W5)."},
      {window: "W6–W8 (D36–D56)", focus: "Final Spice rankings, Desert Bazaar weekly clears and Season 3 Store settlement."}
    ])
  }),

  4: Object.freeze({
    number: 4,
    code: "S4",
    name: "Evernight Isle",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s4-cpt-ultimate", "community_updated", "Season 4 - Evernight Isle Ultimate Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-4-ultimate-guide"),
      src("s4-cpt-resources", "community_updated", "Season 4 Seasonal Resources Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-4-seasonal-resources"),
      src("s4-cpt-lighthouse", "community_updated", "Season 4 Lighthouse & Generators Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-4-lighthouse"),
      src("s4-cpt-sarah", "community_updated", "Sarah SSR to UR Hero Promotion Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-4-sarah-ur-promotion"),
      src("s4-tut-main", "community_updated", "Season 4 Evernight Isle Strategy Guide (Last War Tutorial)", "https://lastwartutorial.com/season-4-the-ultimate-strategy-guide-for-season-4-evernight-isle-growth-captures-and-war/")
    ]),
    divergences: Object.freeze([
      {
        id: "s4_copper_war_rounds",
        status: "community_estimate",
        detail: "Community guides report Copper Wars on Wednesdays and Saturdays across Weeks 4–7 (8 rounds); verify exact alliance war windows on your server."
      }
    ]),
    limits: Object.freeze([
      "Exact Magatama Shop weekly prices and Tactics Card drop rates must be checked in game.",
      "Core Tactics Cards retained vs converted to Profession EXP at season end should be verified on the live season summary screen."
    ]),
    server_progression: "2-week Pre-Season + 8 active weeks on Evernight Isle featuring Lighthouse illumination, Tactics Cards (D2), Copper Wars and Holy Mountain charging.",
    resources: Object.freeze(["Stone", "Quartz", "Magatama", "Copper"]),
    buildings: Object.freeze(["Quartz Workshop", "Optoelectronic Lab", "Lighthouse", "Zombie-powered Generators", "Protector's Field", "Alliance Center (Magatama Warehouse)"]),
    resistance_mechanic: "Virus Resistance via Optoelectronic Lab + Lighthouse illumination & Generators to push back darkness and remove night combat debuffs.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Sarah (SSR → UR, Week 3, Aircraft)"]),
      awakenings: Object.freeze([]),
      exclusive_weapons: Object.freeze(["Lucius (Week 1)", "Adam (Week 3)", "Williams (Week 6)"]),
      key_releases: Object.freeze([])
    }),
    professions: Object.freeze(["Engineer / War Leader (seasonal tree including Top Up EXP, Oni Summon, Blood Night Hunter)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["Magatama Shop (weekly fixed-stock shop)", "Blood Night / Tactics Card rewards", "Copper ranking rewards"]),
      paid_caution: "Verify Magatama Shop stock weekly and never assume real-money pack values."
    }),
    events: Object.freeze(["Tactics Cards (D2)", "Blood Night Descends", "Faction Selection (W3: Kage no Sato vs Koubutai)", "Copper Wars (W4–W7, Wed/Sat)", "Faction Duel (W7)", "Holy Mountain charging (W8)"]),
    map_and_conquests: "Cities produce Copper; Copper Wars target opposing Alliance Centers and Magatama Warehouses across 2 factions.",
    alliance_strategy: "Keep Lighthouse powered before fighting, coordinate Blood Night defense, protect Alliance Center buildings during Wed/Sat Copper Wars, and prepare W8 Holy Mountain.",
    relative_milestones: Object.freeze([
      {window: "W1–W2 (D1–D14)", focus: "Quartz Workshops, Optoelectronic Lab, Lighthouse/Generators, Tactics Cards (D2), Lucius EW (W1)."},
      {window: "W3 (D15–D21)", focus: "Sarah SSR→UR, Adam EW, Faction Selection (Kage no Sato / Koubutai)."},
      {window: "W4–W6 (D22–D42)", focus: "Copper Wars (Wed/Sat), Williams EW (W6), Magatama Shop weekly optimization."},
      {window: "W7–W8 (D43–D56)", focus: "Faction Duel (W7), Holy Mountain charging (W8), Tactics Card conversion & rewards."}
    ])
  }),

  5: Object.freeze({
    number: 5,
    code: "S5",
    name: "Wild West",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s5-cpt-ultimate", "community_updated", "Season 5 - Wild West Ultimate Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-5-ultimate-guide"),
      src("s5-cpt-jumpstart", "community_updated", "Season 5 Quickstart Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-5-jumpstart"),
      src("s5-cpt-shop", "community_updated", "Season 5 CrystalGold Shop Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-5-crystalgold-shop"),
      src("s5-codex-overview", "community_updated", "Season 5 Overview: Wild West (Last War Codex)", "https://lastwarcodex.com/a/season-5-overview-wild-west"),
      src("s5-codex-banks", "community_updated", "Season 5: Banks, Coffee & War Rules (Last War Codex)", "https://lastwarcodex.com/a/season-5-banks-coffee-war-rules"),
      src("s5-tut-main", "community_updated", "Season 5 – Wild West Guide (Last War Tutorial)", "https://lastwartutorial.com/season-5-wild-west-the-golden-wasteland-of-the-land-of-liberty/")
    ]),
    divergences: Object.freeze([
      {
        id: "s5_bank_deposit_risk",
        status: "community_estimate",
        detail: "Bank Stronghold deposit durations, interest yields and plunder risk depend on holding stability; verify live bank terms in game before depositing CrystalGold."
      }
    ]),
    limits: Object.freeze([
      "Exact CrystalGold Shop unlock thresholds and item prices must be verified in game.",
      "Capture limits (reported start 8 cities / 4 strongholds up to 8 cities / 12 strongholds) should be confirmed on the live alliance map."
    ]),
    server_progression: "8-week campaign on an expanded 8-warzone map centered on Coffee economy, Bank Strongholds, Trade Train and CrystalGold.",
    resources: Object.freeze(["Coffee Beans", "Coffee", "CrystalGold", "Whiskey"]),
    buildings: Object.freeze(["Coffee Factory", "Caffeine Institute", "Protector's Field", "CrystalGold Shop", "Tanker / Pilot / Missileer Bars", "Bank Strongholds"]),
    resistance_mechanic: "Seasonal resistance upgraded via Caffeine Institute using Coffee produced by Coffee Factories; upgrade hero-type Bars aligned with your main squad.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Venom (SSR → UR, Week 3)"]),
      awakenings: Object.freeze([]),
      exclusive_weapons: Object.freeze(["Fiona (Week 1)", "Stetmann (Week 3)", "Morrison (Week 6)"]),
      key_releases: Object.freeze([])
    }),
    professions: Object.freeze(["Engineer (recommended early to cut seasonal building costs)", "War Leader (for heavy PvP/war weeks)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["CrystalGold Shop (unlocked via seasonal buildings)", "Trade Train (sell Whiskey for CrystalGold from W2; Premium Sale W3)", "Zombie kills & Bank Stronghold income"]),
      paid_caution: "Check Bank Stronghold risk before depositing CrystalGold; never invent shop prices."
    }),
    events: Object.freeze(["Trade Train (W2; Premium Sale W3)", "Bank Strongholds (Lv 1–3 W1, Lv 6 W2, Lv 7–10 W4)", "Cross-warzone teleport (W3+)", "Wed/Sat City Wars"]),
    map_and_conquests: "8-warzone map; Cities contested Wed/Sat, Bank Strongholds contested daily except Sundays; cross-warzone teleports open Week 3.",
    alliance_strategy: "Secure safe Bank Strongholds early, align Wed/Sat city pushes with member availability, and coordinate Trade Train timing.",
    relative_milestones: Object.freeze([
      {window: "W1–W2 (D1–D14)", focus: "Coffee Factories, Caffeine Institute, Fiona EW (W1), Trade Train (W2), Bank Strongholds Lv 1–6."},
      {window: "W3–W4 (D15–D28)", focus: "Venom SSR→UR (W3), Stetmann EW (W3), cross-warzone teleport (W3), Bank Strongholds Lv 7–10 (W4)."},
      {window: "W5–W6 (D29–D42)", focus: "Morrison EW (W6), hero-type Bars optimization, Wed/Sat City Wars."},
      {window: "W7–W8 (D43–D56)", focus: "Final CrystalGold ranking push and CrystalGold Shop clearance before close."}
    ])
  }),

  6: Object.freeze({
    number: 6,
    code: "S6",
    name: "Lost Rainforest",
    reviewed_on: CANONICAL_REGISTRY_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: Object.freeze([
      src("s6-cpt-ultimate", "community_updated", "Season 6 - Lost Rainforest Ultimate Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-6-ultimate-guide"),
      src("s6-cpt-quickstart", "community_updated", "Season 6 Quickstart Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-6-quickstart"),
      src("s6-cpt-resources", "community_updated", "Season 6 Seasonal Resources Guide (CPT Hedge)", "https://cpt-hedge.com/guides/season-6-seasonal-resources"),
      src("s6-codex-overview", "community_updated", "Season 6 Overview: Lost Rainforest (Last War Codex)", "https://lastwarcodex.com/a/season-6-overview-lost-rainforest"),
      src("s6-tut-main", "community_updated", "Season 6 – Lost Rainforest Guide (Last War Tutorial)", "https://lastwartutorial.com/season-6-lost-rainforest/")
    ]),
    divergences: Object.freeze([
      {
        id: "s6_awakening_vs_ex30_priority",
        status: "community_estimate",
        detail: "Community analyses often favor reaching EX20 across core heroes and verifying marginal gain before rushing Awakening or EX30; WarBoost evaluates S6 Awakening via lib/season6-awakening.js."
      }
    ]),
    limits: Object.freeze([
      "Spending War Merit in the shop does not reduce cumulative War Merit rank (corroborated across Codex & Tutorial); always verify live shop stock and unlock thresholds in game.",
      "Awakening readiness strictly requires verified stars, EX level and named Awakening shards."
    ]),
    server_progression: "8-week Shadow Rainforest campaign splitting 8 warzones into 2 factions of 4 (Deepwood Clan vs Wetland Clan, plus neutral Great River), introducing Hero Awakening and Totems.",
    resources: Object.freeze(["Rainforest Mushroom", "Spore", "War Merit"]),
    buildings: Object.freeze(["Spore Factory", "Fungus Institute", "Protector's Field", "Bear Totem (Tank)", "Eagle Totem (Aircraft)", "Jaguar Totem (Missile)"]),
    resistance_mechanic: "Seasonal resistance raised via Fungus Institute using Spores from Spore Factories; choose Bear/Eagle/Jaguar Totem matching your main squad troop type.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Braz (SSR → UR)"]),
      awakenings: Object.freeze(Object.entries(S6_AWAKENING_HEROES).map(([hero, type]) => `${hero} (${type}, min ${S6_AWAKENING_MIN_STARS}★, EX${S6_AWAKENING_MIN_EX}, ${S6_AWAKENING_UNLOCK_SHARDS} shards)`)),
      exclusive_weapons: Object.freeze(["Kimberly, DVA, Tesla Exclusive Weapon Shards added to regular recruitment"]),
      key_releases: Object.freeze([])
    }),
    professions: Object.freeze(["Engineer / War Leader (leftover seasonal resources convert to Profession EXP at season end)"]),
    shops: Object.freeze({
      free_alternatives: Object.freeze(["War Merit Shop (opens W1 at Fungus Institute Lv 4; spending does not reduce cumulative rank)", "Daily War Merit stipends from rank", "Purge Action & Fishing events"]),
      paid_caution: "Confirm named Awakening shards and War Merit Shop stock in game before spending."
    }),
    events: Object.freeze(["Purge Action", "Fishing", "City Clash", "Altar Conquest (W3+)", "Outpost & Sanctuary battles (W5–W7)", "Faction Duel (W8)"]),
    map_and_conquests: "8 warzones split 4v4 into Deepwood Clan vs Wetland Clan across Shadow Rainforest; Altars, Outposts, Sanctuaries and Faction Duel.",
    alliance_strategy: "Coordinate 4v4 faction objectives, prioritize Fungus Institute Lv 4 early to open War Merit Shop, and align Awakening choices with main squad type.",
    relative_milestones: Object.freeze([
      {window: "W1–W2 (D1–D14)", focus: "Spore Factories, Fungus Institute Lv 4 (War Merit Shop), Kimberly Awakening (W1), Purge Action & Fishing."},
      {window: "W3–W4 (D15–D28)", focus: "DVA Awakening (W3), Braz SSR→UR, Altar Conquest begins (W3)."},
      {window: "W5–W7 (D29–D49)", focus: "Tesla Awakening (W5), Outpost & Sanctuary battles (W5–W7), Totem consolidation."},
      {window: "W8 (D50–D56)", focus: "Faction Duel (W8), final War Merit Shop purchases and resource conversion."}
    ])
  }),

  7: Object.freeze({
    number: 7,
    code: "S7",
    name: "Return to the Golden Realm",
    reviewed_on: S7_KNOWLEDGE_REVIEWED_ON,
    typical_days: 56,
    in_game_rules_priority: true,
    prices_invented: false,
    sources: S7_CROSS_CHECKED_SOURCES,
    divergences: S7_SOURCE_DIVERGENCES,
    limits: Object.freeze([
      "Exact Computing Power costs, Combat Lab level thresholds, faction assignment rules, 4 corner Consoles, and secondary Power Cell sources remain unconfirmed and must be verified in game.",
      "Community divergence on Combat Plan count (29 official Wiki show/640 vs 30 LastWarTutorial) and Awakening Swap day (D18 vs D29)."
    ]),
    server_progression: "8-week campaign (D1–D56 relative to server start) returning to the Golden Realm with 29 official Combat Plans, 7 Temple Alliance Skills, Factions and 3 Hero Awakenings.",
    resources: Object.freeze(S7_RESOURCES.map(r => r.names.en)),
    buildings: Object.freeze(S7_MAP_AND_BUILDINGS.buildings.map(b => b.name)),
    resistance_mechanic: "Curse Resistance upgraded via Curse Research Lab using Sacred Water from Blessing Fountains, supplemented by Temporary Resistance Boost Combat Plan.",
    heroes: Object.freeze({
      ur_promotions: Object.freeze(["Legacy UR promotions (verify live server list in game)"]),
      awakenings: Object.freeze(S7_AWAKENINGS.heroes.map(h => `${h.name} (${h.troop_type})`)),
      exclusive_weapons: Object.freeze(["EX Lv 20 reported prerequisite for S7 Awakenings — verify in game"]),
      key_releases: Object.freeze([])
    }),
    professions: S7_PROFESSIONS_AND_SHOPS.professions,
    shops: Object.freeze({
      free_alternatives: S7_PROFESSIONS_AND_SHOPS.free_alternatives,
      paid_caution: "War Merit Shop runs Weeks 1–8; verify actual in-game stock, currency and unlock rank. Zero prices are invented."
    }),
    events: S7_MAP_AND_BUILDINGS.conquests_and_duel,
    map_and_conquests: "100 Cities, ~168 Digging Strongholds, 30 Temples (7 Alliance Skills), Great Pyramid Capitol, Oasis, 10 Trade Posts, 4 unconfirmed Corner Consoles; Scarlet Legion vs Golden Tribe.",
    alliance_strategy: "Coordinate alliance caps (cities/strongholds/temples), time the 7 Temple Alliance Skills from confirmed availability, and align Attack/Support Combat Plans for Gold Dust Conquests and Faction Duel.",
    combat_plans: S7_COMBAT_PLANS,
    temple_skills: S7_MAP_AND_BUILDINGS.temple_skills,
    relative_milestones: Object.freeze(S7_RELATIVE_MILESTONES.map(m => ({window: `W${m.week} (D${m.day_start}–D${m.day_end})`, focus: m.en, fr: m.fr, en: m.en})))
  })
});

export function getCanonicalSeason(number){
  if (number === null || number === undefined || String(number).trim() === "") return null;
  const n = Number(number);
  if (!Number.isSafeInteger(n) || n < 0 || n > 7) return null;
  return SEASON_CANONICAL_REGISTRY[n] || null;
}

// Compute relative server day for S0 (up to 120d+) and S1–S7 (D1–D56) strictly from confirmed local server_start_date or manual day.
// Never uses a global fixed calendar.
export function computeCanonicalRelativeDay(number, {server_start_date = null, day = null} = {}, now = Date.now()){
  const entry = getCanonicalSeason(number);
  if (!entry) return {relative_day: null, max_days: null, source: "none", server_start_date: null, phase: "unknown", milestone: null};
  const maxDays = entry.typical_days || 56;
  const startIso = parseLocalServerStartDate(server_start_date);
  if (startIso) {
    const startMs = Date.parse(`${startIso}T00:00:00.000Z`);
    const nowDate = new Date(now);
    const todayUtcMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
    const diffDays = Math.floor((todayUtcMs - startMs) / 86400000) + 1;
    if (diffDays < 1) {
      return {relative_day: null, max_days: maxDays, days_until_start: 1 - diffDays, source: "server_start_date", server_start_date: startIso, phase: "preseason_countdown", milestone: null};
    }
    if (diffDays > maxDays) {
      return {relative_day: maxDays, max_days: maxDays, overflow_days: diffDays - maxDays, source: "server_start_date", server_start_date: startIso, phase: `post_day_${maxDays}_verify_in_game`, milestone: entry.relative_milestones[entry.relative_milestones.length - 1] || null};
    }
    const idx = Math.min(entry.relative_milestones.length - 1, Math.floor(((diffDays - 1) / maxDays) * entry.relative_milestones.length));
    return {relative_day: diffDays, max_days: maxDays, source: "server_start_date", server_start_date: startIso, phase: "active", milestone: entry.relative_milestones[idx] || null};
  }
  const explicitDay = day !== null && day !== undefined && String(day).trim() !== "" ? Number(day) : null;
  if (Number.isInteger(explicitDay) && explicitDay >= 1 && explicitDay <= maxDays) {
    const idx = Math.min(entry.relative_milestones.length - 1, Math.floor(((explicitDay - 1) / maxDays) * entry.relative_milestones.length));
    return {relative_day: explicitDay, max_days: maxDays, source: "confirmed_manual_day", server_start_date: null, phase: "active", milestone: entry.relative_milestones[idx] || null};
  }
  return {relative_day: null, max_days: maxDays, source: "none", server_start_date: null, phase: "unknown", milestone: null};
}

// Build personalized 3 priorities + 7-day plan for any confirmed active S0–S7 in all 22 languages.
// Offseason, interseason, ended, unknown, or future seasons return safe general-only output with zero season leak.
export function buildCanonicalSeasonPlan({
  seasonNumber = null,
  state = {},
  mainType = null,
  mainPowerM = null,
  locale = "fr",
  now = Date.now(),
  canonicalRoleVerified = false
} = {}){
  const code = seasonAdviceLocale(canonicalLanguage(locale)) || "en-GB";
  const tpl = seasonPlanCopy(code);
  const season = state?.season || {};
  const lifecycle = String(season.lifecycle || "unknown").toLowerCase();
  const num = seasonNumber !== null && seasonNumber !== undefined ? Number(seasonNumber) : (season.number !== null && season.number !== undefined && String(season.number).trim() !== "" ? Number(season.number) : null);
  const entry = getCanonicalSeason(num);

  if (!entry || lifecycle !== "active") {
    return {
      status: !entry ? "season_unconfirmed" : lifecycle === "preseason" ? "preseason_general_only" : lifecycle === "interseason" ? "interseason_general_only" : "general_only",
      season_number: Number.isSafeInteger(num) ? num : null,
      season_code: entry?.code || null,
      in_game_rules_priority: true,
      prices_invented: false,
      relative_schedule: {relative_day: null, max_days: null, source: "none", server_start_date: null, phase: "unknown", milestone: null},
      general_note: seasonUiCopy(code, "season_general_unconfirmed_note"),
      top_three_priorities: [],
      seven_day_plan: [],
      sources: [],
      divergences: [],
      limits: []
    };
  }

  const relative = computeCanonicalRelativeDay(entry.number, {server_start_date: season.server_start_date, day: season.day}, now);
  const adviceCopy = getSeasonAdviceLocaleCopy(code);
  const legacy = entry.number >= 1 && entry.number <= 6 ? legacySeasonReference(entry.number, code) : null;
  const s7Copy = entry.number === 7 ? SEASON7_ADVANCED_COPY[code] : null;
  const verifiedMainType = entry.number === 7 ? confirmedS7MainSquadType(state) : mainType;
  const mobileBrief = buildSeasonMobileBrief({
    seasonNumber: entry.number,
    lifecycle,
    state,
    mainType:verifiedMainType,
    mainPowerM,
    locale: code,
    now,
    canonicalRoleVerified
  });
  const role = canonicalRoleVerified ? String(state?.player?.role || "").toUpperCase() : "PLAYER";
  const isLeader = role === "R4" || role === "R5";
  const dayLabel = relative.relative_day ? `${tpl.dayPrefix}${relative.relative_day}` : tpl.dayUnknown;
  const heroSummary = [
    ...(entry.heroes.ur_promotions || []),
    ...(entry.heroes.awakenings || []),
    ...(entry.heroes.exclusive_weapons || [])
  ].slice(0, 4).join(", ") || (entry.heroes.key_releases || []).slice(0, 3).join(", ");

  const vars = {
    day: dayLabel,
    season: `${entry.code} · ${entry.name}`,
    resources: entry.resources.slice(0, 4).join(", "),
    buildings: entry.buildings.slice(0, 3).join(", "),
    resistance: entry.resistance_mechanic,
    role,
    alliance: entry.alliance_strategy,
    professions: entry.professions.join(" / "),
    events: entry.events.slice(0, 3).join(", "),
    heroes: heroSummary,
    shop: entry.shops.free_alternatives.slice(0, 2).join(", ")
  };

  const priorityHeadings = [
    seasonManualCopy(code, "season_manual_topic_resources"),
    isLeader && mobileBrief.alliance_actions.length
      ? seasonManualCopy(code, "season_manual_topic_alliance")
      : seasonManualCopy(code, "season_manual_topic_battle"),
    seasonManualCopy(code, entry.number === 7 ? "season_manual_topic_battle" : "season_manual_topic_profession")
  ];
  const priorities = [
    {
      rank: 1,
      id: `${entry.code.toLowerCase()}_foundations`,
      verify_in_game: true,
      heading: priorityHeadings[0],
      guidance_text: mobileBrief.priorities[0]
    },
    {
      rank: 2,
      id: isLeader ? `${entry.code.toLowerCase()}_alliance_coordination` : `${entry.code.toLowerCase()}_daily_progression`,
      verify_in_game: true,
      heading: priorityHeadings[1],
      guidance_text: isLeader && mobileBrief.alliance_actions.length
        ? mobileBrief.alliance_actions[0]
        : mobileBrief.priorities[1]
    },
    {
      rank: 3,
      id: `${entry.code.toLowerCase()}_heroes_and_shop`,
      verify_in_game: true,
      heading: priorityHeadings[2],
      guidance_text: mobileBrief.priorities[2]
    }
  ];

  const baseDay = relative.relative_day || 1;
  const localizedSteps = entry.number === 0
    ? [...adviceCopy.s0, adviceCopy.weeklyReview]
    : legacy
      ? [legacy.topics.resources, legacy.topics.curses, legacy.topics.worms, legacy.topics.battle,
        legacy.topics.alliance, legacy.topics.boosts, legacy.topics.profession_shop]
      : [s7Copy.resources, s7Copy.combat_plans, s7Copy.profession, s7Copy.alliance,
        s7Copy.seasonal_shop, tpl.steps[5], adviceCopy.weeklyReview];
  const sevenDayPlan = localizedSteps.map((stepText, idx) => {
    const relDay = relative.relative_day ? Math.min(entry.typical_days, baseDay + idx) : null;
    return {
      offset_day: idx + 1,
      relative_day: relDay,
      day_label: relDay ? `${tpl.dayPrefix}${relDay}` : `${tpl.dayPrefix}+${idx + 1}`,
      verify_in_game: true,
      guidance_text: stepText
    };
  });

  const awakeningGuidance = entry.number === 7 ? s7AwakeningForSquadType(verifiedMainType, code, {
    awakeningMatched:s7Copy.awakening_matched,
    awakeningUnknown:s7Copy.awakening_unknown,
    troops:adviceCopy.troops
  }) : null;
  return {
    status: lifecycle === "preseason" ? "preseason_confirmed" : "active_confirmed",
    season_number: entry.number,
    season_code: entry.code,
    season_name: entry.name,
    reviewed_on: entry.reviewed_on,
    in_game_rules_priority: true,
    prices_invented: false,
    locale: code,
    relative_schedule: relative,
    start_date_hint: relative.relative_day ? null : tpl.setStartHint,
    in_game_note: seasonUiCopy(code, "season_in_game_priority_note"),
    awakening_guidance: awakeningGuidance,
    shop_context: {
      season_code: entry.code,
      free_alternatives: entry.shops.free_alternatives,
      paid_caution: legacy?.topics.profession_shop || s7Copy?.seasonal_shop || adviceCopy.s0[2],
      localized_guidance: legacy?.topics.profession_shop || s7Copy?.seasonal_shop || adviceCopy.s0[2],
      prices_invented: false,
      in_game_rules_priority: true
    },
    mobile_brief: mobileBrief,
    top_three_priorities: priorities,
    seven_day_plan: sevenDayPlan,
    sources: entry.sources,
    divergences: entry.divergences,
    limits: entry.limits,
    main_power_m: Number.isFinite(Number(mainPowerM)) && Number(mainPowerM) > 0 ? Number(mainPowerM) : null
  };
}

const SEASON_CHAINS_SHORT = Object.freeze({
  fr: {
    0: "QG, Tech et ton escouade mono-type",
    1: "Fermes de protéines → Protéine immunitaire → Institut virus",
    2: "Usine d’alliage de titane → Four à haute température (chauffage)",
    3: "Fontaine de bénédiction → Eau sacrée → Labo des malédictions",
    4: "Atelier de quartz → Labo optoélectronique et Phare",
    5: "Usines de café → Café → Institut de la caféine",
    6: "Usine de spores → Spores → Institut des champignons",
    7: "Fontaines de bénédiction → Eau sacrée → Labo des malédictions (résistance)"
  },
  en: {
    0: "HQ, Tech and your mono-type squad",
    1: "Protein Farms → Immune Protein → Virus Research Institute",
    2: "Titanium Alloy Factory → High-Heat Furnace (heating)",
    3: "Blessing Fountain → Sacred Water → Curse Research Lab",
    4: "Quartz Workshop → Optoelectronic Lab and Lighthouse",
    5: "Coffee Factories → Coffee → Caffeine Institute",
    6: "Spore Factory → Spores → Fungus Institute",
    7: "Blessing Fountains → Sacred Water → Curse Research Lab (resistance)"
  }
});

const SEASON_ALLY_FOCUS_SHORT = Object.freeze({
  fr: {
    0: "VS, Tempête du Désert et Capitole",
    1: "bastions, villes et Cité de l’Apocalypse",
    2: "Four d’alliance, chauffage et Rare Soil War",
    3: "villes, Spice Wars et Pyramid War",
    4: "villes, Phare et Copper Wars",
    5: "banques, trains marchands et carte 8 zones",
    6: "factions 4v4, villes et Mérite de guerre",
    7: "villes, temples, compétences d’alliance et conquêtes"
  },
  en: {
    0: "VS, Desert Storm and Capitol",
    1: "strongholds, cities and City of Apocalypse",
    2: "Alliance Furnace, heating and Rare Soil War",
    3: "cities, Spice Wars and Pyramid War",
    4: "cities, Lighthouse and Copper Wars",
    5: "banks, trade trains and 8-zone map",
    6: "4v4 factions, cities and War Merit",
    7: "cities, temples, alliance skills and conquests"
  }
});

function inferSquadSummary(state, mainType, mainPowerM, isFr, locale){
  const troopNames=getSeasonAdviceLocaleCopy(locale).troops;
  const sq = Array.isArray(state?.squads) ? state.squads.find(x => x && (x.power > 0 || x.heroes?.length)) : null;
  const rawType = String(mainType || sq?.type || "").trim().toLowerCase();
  const normType = rawType.includes("air") || rawType.includes("avion") ? "Aircraft"
    : rawType.includes("miss") ? "Missile"
    : rawType.includes("tank") || rawType.includes("char") ? "Tank"
    : null;
  const labelType = !normType ? null : troopNames[
    normType === "Aircraft" ? "aircraft" : normType === "Missile" ? "missile" : "tank"
  ];
  const pwrNum = Number(mainPowerM ?? sq?.power);
  const pwrLabel = Number.isFinite(pwrNum) && pwrNum > 0 ? `${Math.round(pwrNum * 10) / 10}M` : null;
  const parts = [labelType, pwrLabel].filter(Boolean);
  return { normType, tag: parts.length ? ` (${parts.join(" · ")})` : "" };
}

function dedupeShort(list, limit = 3){
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = String(item || "").replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out;
}

export function buildSeasonMobileBrief({
  seasonNumber = null,
  lifecycle = null,
  state = {},
  mainType = null,
  mainPowerM = null,
  locale = "fr",
  now = Date.now(),
  canonicalRoleVerified = false
} = {}){
  const code = seasonAdviceLocale(canonicalLanguage(locale)) || "en-GB";
  const isFr = code === "fr";
  const copy = seasonMobileBriefCopy(code);
  const plan = seasonPlanCopy(code);
  const adviceCopy = getSeasonAdviceLocaleCopy(code);
  const qualityAvoid = seasonCoachQualityCopy(code).avoid;
  const qualityPreparation = seasonCoachQualityCopy(code).preparation;
  const season = state?.season || {};
  const phase = String(lifecycle || season.lifecycle || "unknown").toLowerCase();
  const num = seasonNumber !== null && seasonNumber !== undefined ? Number(seasonNumber)
    : (season.number !== null && season.number !== undefined && String(season.number).trim() !== "" ? Number(season.number) : null);
  const entry = getCanonicalSeason(num);
  const verifiedMainType=Number(num)===7?confirmedS7MainSquadType(state):mainType;
  const squad = inferSquadSummary(state, verifiedMainType, mainPowerM, isFr, code);
  const hqVal = Number(state?.player?.hq_level);
  const hqTag = Number.isInteger(hqVal) && hqVal > 0 ? (isFr ? ` et ton QG ${hqVal}` : ` and HQ ${hqVal}`) : "";
  const hasAlliance = Boolean(
    String(state?.player?.alliance || state?.alliance?.tag || "").trim() ||
    (Array.isArray(state?.alliance?.members) && state.alliance.members.length > 0)
  );
  const role = canonicalRoleVerified ? String(state?.player?.role || "").toUpperCase() : "";
  const isLeader = hasAlliance && (role === "R4" || role === "R5");

  // Unknown, interseason, ended, or S8+ -> clean general brief, zero season leak, no alliance noise.
  if (!entry || phase === "unknown" || phase === "interseason" || phase === "ended") {
    const vars = { squad: squad.tag, hq: hqTag };
    return {
      phase: !entry ? "unknown" : phase,
      season_code: entry?.code || null,
      priorities: dedupeShort([adviceCopy.s0[0], adviceCopy.s0[1], adviceCopy.s0[2]], 3),
      today_heading: seasonUiCopy(code, "season_today_heading"),
      today_actions: dedupeShort([adviceCopy.s0[3], adviceCopy.s0[4]], 2),
      next_milestone_heading: seasonUiCopy(code, "season_next_milestone_heading"),
      next_milestone_actions: dedupeShort([fillTemplate(copy.unkNext1, vars)], 2),
      alliance_heading: seasonUiCopy(code, "season_alliance_heading"),
      alliance_actions: [],
      avoid: dedupeShort([adviceCopy.s0[5], adviceCopy.caveat, qualityAvoid[2]], 3),
      in_game_note: seasonUiCopy(code, "season_in_game_priority_note"),
      sources: entry?.sources || [],
      caveats: [adviceCopy.caveat]
    };
  }

  const relative = computeCanonicalRelativeDay(entry.number, {server_start_date: season.server_start_date, day: season.day}, now);
  const vars = {code: entry.code, season: entry.code, squad: squad.tag, hq: hqTag};
  const legacy = entry.number >= 1 && entry.number <= 6
    ? legacySeasonReference(entry.number, code)
    : null;
  const s7Copy = entry.number === 7 ? SEASON7_ADVANCED_COPY[code] : null;
  const s7Awakening=entry.number===7?s7AwakeningForSquadType(verifiedMainType,code,{
    awakeningMatched:s7Copy.awakening_matched,
    awakeningUnknown:s7Copy.awakening_unknown,
    troops:adviceCopy.troops
  }):null;
  const preseasonHeroTarget = entry.number === 7 && squad.normType
    ? squad.normType === "Aircraft" ? "Carlie"
      : squad.normType === "Missile" ? "McGregor" : "Murphy"
    : null;

  if (phase === "preseason") {
    return {
      phase: "preseason",
      season_code: entry.code,
      priorities: dedupeShort([
        fillTemplate(copy.preP1, vars),
        fillTemplate(copy.preP2, vars),
        entry.number === 7 && preseasonHeroTarget
          ? fillTemplate(adviceCopy.preseasonS7Hero, {hero:preseasonHeroTarget})
          : plan.steps[5]
      ], 3),
      today_heading: seasonUiCopy(code, "season_today_heading"),
      today_actions: entry.number === 7
        ? dedupeShort([adviceCopy.preseasonS7Today], 2)
        : dedupeShort([fillTemplate(copy.preToday1, vars), plan.steps[5]], 2),
      next_milestone_heading: seasonUiCopy(code, "season_at_launch_heading"),
      next_milestone_actions: dedupeShort([
        entry.number === 7
          ? adviceCopy.s7Launch
          : legacy ? legacy.topics.resources : adviceCopy.s0[0],
        entry.number === 7 ? plan.steps[0] : legacy ? legacy.topics.curses : adviceCopy.s0[1]
      ], 2),
      alliance_heading: seasonUiCopy(code, "season_alliance_heading"),
      alliance_actions: hasAlliance
        ? dedupeShort([isLeader ? legacy?.topics.alliance || s7Copy?.alliance || plan.steps[3] : plan.steps[3]], 2)
        : [],
      avoid: dedupeShort([qualityAvoid[0], qualityAvoid[1], adviceCopy.caveat], 3),
      in_game_note: seasonUiCopy(code, "season_in_game_priority_note"),
      sources: entry.sources,
      caveats: [legacy?.reference || s7Copy?.summary || adviceCopy.caveat]
    };
  }

  // Active season S0–S7
  let nextMilestoneText = fillTemplate(copy.actNextFallback, vars);
  if (relative.relative_day && entry.relative_milestones.length) {
    const curIdx = entry.relative_milestones.indexOf(relative.milestone);
    const nextIndex = Math.min(plan.steps.length - 1, Math.max(0, curIdx >= 0 ? curIdx + 1 : 0));
    nextMilestoneText = plan.steps[nextIndex];
  }
  const avoidAct = dedupeShort([qualityAvoid[0], qualityAvoid[1], adviceCopy.caveat], 3);
  const priorities = legacy
    ? [legacy.topics.resources, legacy.topics.battle, legacy.topics.profession_shop]
    : s7Copy
      ? [s7Copy.resources, s7Copy.combat_plans, s7Awakening.guidance_text]
      : [adviceCopy.s0[0], adviceCopy.s0[1], adviceCopy.s0[2]];
  const todayActions = legacy
    ? [legacy.topics.resources, legacy.topics.battle]
    : s7Copy
      ? [plan.steps[2], plan.steps[4]]
      : [adviceCopy.s0[3], adviceCopy.s0[4]];
  const allianceAction = isLeader
    ? legacy?.topics.alliance || s7Copy?.alliance || plan.steps[3]
    : plan.steps[3];

  return {
    phase: "active",
    season_code: entry.code,
    relative_day: relative.relative_day,
    max_days: relative.max_days,
    priorities: dedupeShort(priorities, 3),
    today_heading: seasonUiCopy(code, "season_today_heading"),
    today_actions: dedupeShort(todayActions, 2),
    next_milestone_heading: seasonUiCopy(code, "season_next_milestone_heading"),
    next_milestone_actions: dedupeShort([nextMilestoneText], 2),
    alliance_heading: seasonUiCopy(code, "season_alliance_heading"),
    alliance_actions: hasAlliance
      ? dedupeShort([allianceAction], 2)
      : [],
    avoid: avoidAct,
    in_game_note: seasonUiCopy(code, "season_in_game_priority_note"),
    sources: entry.sources,
    caveats: [legacy?.reference || s7Copy?.summary || adviceCopy.caveat]
  };
}
