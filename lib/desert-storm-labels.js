function cleanLabel(value,fallback){const text=String(value??"").trim();return text||fallback}

export function desertStormMissionLabel(code,{groupIndex=0,translate}={}){
  const label=key=>cleanLabel(typeof translate==="function"?translate(key):key,key);
  const refinery1=`${label("refinery")} 1`,refinery2=`${label("refinery")} 2`,
    hospital1=`${label("hospital")} 1`,hospital2=`${label("hospital")} 2`,
    hospital3=`${label("hospital")} 3`,hospital4=`${label("hospital")} 4`;
  const hospitalForGroup=groupIndex>=3?hospital2:hospital1,refineryForGroup=groupIndex===1?refinery2:refinery1;
  const labels={
    oil_refinery:label("refinery"),field_hospital:label("hospital"),nuclear_silo:label("silo"),oil_well:label("wells"),
    refinery_1:refinery1,
    refinery_2:refinery2,
    "oil_refinery#1":refinery1,
    "oil_refinery#2":refinery2,
    info_center:label("info"),
    science_hub:label("science"),
    hospital_1:hospital1,
    hospital_2:hospital2,
    hospital_3:hospital3,
    hospital_4:hospital4,
    "field_hospital#1":hospital1,
    "field_hospital#2":hospital2,
    "field_hospital#3":hospital3,
    "field_hospital#4":hospital4,
    hold_refinery_2:`${label("hold")} ${refinery2}`,
    // Legacy compound codes stay readable for old exports only; current plans
    // are upgraded to one primary objective per group and phase.
    refinery_science:`${refinery1} + ${label("science")}`,
    refinery_info:`${refinery2} + ${label("info")}`,
    hospital_pair:hospitalForGroup,
    mobile_capture:`${label("mobile")} · ${label("free_capture")}`,
    compact_opening:`${refinery1} + ${label("science")} / ${refinery2} + ${label("info")}`,
    refinery_info_hospital:`${refinery2} + ${label("info")} + ${hospital1} + ${hospital2}`,
    hospitals_mobile:`${hospital1} + ${hospital2} + ${label("mobile")}`,
    silo_anchor:`${label("silo")} · ${label("anchor")}`,
    silo_support:`${label("silo")} · ${label("support")}`,
    arsenal:label("arsenal"),
    mercenary_factory:label("mercenary"),
    silo_mobile:`${label("silo")} / ${label("mobile")}`,
    buff_or_silo_support:`${label("central_buff")} / ${label("silo")}`,
    buffs_then_silo:`${label("central_buffs")} → ${label("silo")}`,
    hold_silo:`${label("hold")} ${label("silo")}`,
    hold_refinery:`${label("hold")} ${refineryForGroup}`,
    support_silo:`${label("support")} ${label("silo")}`,
    support_weak_side:`${label("support")} · ${label("weak_side")}`,
    oil_wells_if_stable:`${label("wells")} · ${label("if_stable")}`,
    hold_best_objectives:`${label("hold")} · ${label("best_objectives")}`,
    mobile_support:`${label("mobile")} · ${label("support")}`
  };
  return labels[code]||String(code||"—").replaceAll("_"," ");
}

// Conditional, sequential follow-up: never a second simultaneous target.
export function desertStormFollowupLabel(followup,{groupIndex=0,translate}={}){
  if(!followup||typeof followup!=="object"||!followup.target||!followup.after)return "";
  const options={groupIndex,translate};
  const primary=desertStormMissionLabel(followup.after,options),target=desertStormMissionLabel(followup.target,options);
  const template=typeof translate==="function"?translate("followup",{primary,target}):"";
  return template&&template!=="followup"&&template!=="ds_followup"?template:`→ ${target}`;
}
