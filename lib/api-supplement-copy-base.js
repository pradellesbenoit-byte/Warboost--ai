// Authored presentation expressions extracted without scoring/data mutations.
export const API_SUPPLEMENT_EN={
"site_0":()=>({
    incomplete:(n,slots)=>`Incomplete composition: ${n}/5 heroes identified${slots.length?`; slots to confirm: ${slots.join(", ")}`:""}. Confirm only the missing identities in scan review.`,
    unconfirmed:"Five names are present, but the composition has no explicit confirmation. Verify all five identities before relying on full-squad advice.",
    conflict:"A current identity or composition conflict affects this squad. Review the flagged names before following its priorities.",
    stale:f=>`The confirmed composition is old (${f?.label||"date needs refresh"}). Refresh the squad before relying on a full ranking.`,
    fieldLabels:{level:"level",stars:"stars",power:"power",exclusive:"exclusive weapon (EX)",gear:"gear"},
    missing:(rows)=>`Unconfirmed details — ${rows.join("; ")}. These details alone do not require a full rescan; confirm only what is useful and visible.`,
    aged:(rows)=>`Older details to recheck — ${rows.join("; ")}. Purchases remain blocked until the affected data is refreshed.`,
    undated:(rows)=>`EX confirmation date unknown — ${rows.join("; ")}. A formation scan does not refresh this field; verify the EX before buying.`
  }),
"site_1":(caps)=>(`${caps.join(", ")}: EX30 already reached in the 10/20/30 model, so no additional EX spend is ranked.`),
"site_2":(missing)=>(`Verify ${missing.join(", ")} EX before a complete comparison.`),
"site_3":(sq)=>(`Squad ${sq} · main gear target to confirm`),
"site_4":(target,unknown)=>(unknown?`Exact gear target not confirmed: ${target}. A fresh scan can identify the hero and gear.`:`Current gear target: ${target}.`),
"site_5":()=>("WarBoost reference · availability unverified"),
"site_6":(stats)=>(`Reference built from provided Last War screenshots: ${stats.named} named items across ${stats.stores} shop families. It helps recognition and comparison but never claims live availability.`),
"site_7":(score)=>(`WarBoost reference match ${score}%`),
"site_8":(dedup,rawOffers,stores,uniqueOffers)=>(`${stores} recently scanned shops · ${uniqueOffers} unique offers${dedup?` (${rawOffers} visible rows)`:""}.`),
"site_9":()=>({
    situation:{strong_lead:(g,p)=>`Very comfortable lead: +${g} (${p}% of total score).`,lead:(g,p)=>`Solid lead: +${g} (${p}% of total score).`,narrow_lead:(g,p)=>`Narrow lead: +${g} (${p}% of total score).`,even:()=>"Extremely close duel.",narrow_trail:(g,p)=>`Narrow deficit: −${g}.`,trail:(g,p)=>`Meaningful deficit: −${g}.`,strong_trail:(g,p)=>`Large deficit: −${g}.`,unknown:()=>"Live score is not confirmed."},
    decision:{scan:"SCAN",save:"SAVE",monitor:"MONITOR",protect:"PROTECT THE LEAD",push:"PUSH",push_hard:"PUSH HARD",ended:"VS ENDED"},
    urgency:{unknown:"Unknown",low:"Low",medium:"Medium",high:"High",critical:"Critical"},
    action:{save:"The lead allows you to save. Do not spend only to inflate the score: use today's resources only when they also advance your personal priorities.",monitor:"The duel needs monitoring. Avoid a large spend until the trend is clearer.",protect:"Observed pace could threaten the lead before the end. Protect the gap with resources that score today, then rescan soon.",push:"You are behind: focus only on resources that score today and remain aligned with Diagnostic PRO.",push_hard:"The deficit or remaining time calls for coordinated action. R5/R4 should coordinate confirmed contributors instead of isolated spending.",scan:"Scan VS to get the real score before any major decision.",ended:"Today's VS window has ended. Do not spend more resources for this window and do not request another scan; keep the result and prepare the next useful scoring window."},
    late:"Less than 2 hours remain: scan more often and decide from the real gap.",
    visibleContribution:(score)=>`Visible contribution: ${score}. Raw ranking is secondary and never justifies spending by itself.`,
    trendO:(a,b,m)=>`Since the previous scan (${m} min), your alliance gained ${a} and the opponent ${b}; the opponent accelerated more.`,
    trendU:(a,b,m)=>`Since the previous scan (${m} min), your alliance gained ${a} versus ${b} for the opponent.`,
    etaOpponent:(eta,beforeEnd)=>beforeEnd?`At unchanged pace, the opponent could close the gap in about ${eta}.`:`At unchanged pace, projected opponent catch-up is about ${eta}, beyond the time remaining.`,
    etaUs:(eta,beforeEnd)=>beforeEnd?`At unchanged pace, your alliance could close the deficit in about ${eta}.`:`At unchanged pace, projected catch-up would take about ${eta}, beyond the time remaining.`,
    needSecond:"A second scan is needed to measure the opponent's real scoring pace.",
    rankingGuard:"Visible ranking is kept only in scan details; missing from the list never means inactive."
  }),
"site_10":(args={})=>({ex20:"S6 community discussions often favor reaching EX20 on several main heroes before a premature EX30 rush. This is context only and does not add score points.",ex30:"S6 community discussions caution against a premature EX30 rush while several main heroes are below EX20. This is context only and does not subtract score points.",gear:"Recent multi-source community evidence supports concentrating scarce gear resources on the main squad.",drone:"Official Last War support confirms that some high-level Drone Component Chests are event-limited. Availability alone does not make Drone the top priority; account ROI still decides.",airPos:`Dated Air-main community discussions mention ${args.hero||'this hero'} as a relevant progression option. This is explanatory context only: account data, breakpoint cost and timing decide the numeric rank.`,airNeg:`Dated Air-main community discussions are mixed on ${args.hero||'this hero'} in generic ordering. This is not a penalty or ban: account data, a close breakpoint and measured need decide the numeric rank.`}),
"site_11":()=>({
    refresh:"Confirm or refresh the active season in game before any numeric S7 advice.",
    summary:"S7 is active in the saved state. Levels, costs, availability, and gains must be checked on the current in-game screen; no return is predicted.",
    domains:{
      curse_resistance:"S7 uses the Curse Research Lab and Blessing Fountain; do not transfer S6 rules. Compare only the currently visible level and resistance, then verify the next threshold and cost in game.",
      combat_plans:"Choose a plan only if it is visible and available in the current Combat Lab, for a confirmed PvP, PvE, or VS objective. Do not infer unlocks, higher-star effects, or Power Cells storage from an unverified level.",
      alliance:"For R4/R5, verify the map, city/temple bonus, and schedule shown on that server. Community details remain estimates; this advice changes no permissions.",
      resources:"Keep Stronghold Mithril, city Gold Dust, and Sacred Water distinct. Individual costs, stocks, and production are unknown without current game data; no ROI is calculated.",
      profession:"Use only the recorded profession and skills visibly unlocked. If the profession or next prerequisite is missing, verify it in game before spending.",
      seasonal_shop:"Rank an S7 offer only with a recent view of the offer, currency, balance, and account need. A discount or reference price alone never suggests a purchase."
    }
  }),
"site_12":()=>({tech_center:"Tech Center",tank_center:"Tank Center",barracks:"Barracks",hospital:"Hospital",drill_ground:"Drill Ground"})
};
