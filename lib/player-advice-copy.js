import {createLocalizedMessages} from "./localized-message.js";

// Presentation-only counterpart of the old API copy object. In particular this
// module cannot access a profile store, run a scan, choose a priority or charge.
export function createPlayerAdviceCopy(locale,{heroNames=[],messages:sharedMessages=null}={}){
  const messages=sharedMessages||createLocalizedMessages(locale,{allowedNames:heroNames});
  const say=(suffix,params)=>messages.text(`advice_core_${suffix}`,params);
  const squads=Array.from({length:4},(_,index)=>say("squad_name",{number:index+1}));
  const unknownHeroes=Array.from({length:5},(_,index)=>say("hero_name",{number:index+1}));
  const quantity=value=>typeof value==="number"?value:{type:"quantity",value:String(value)};
  const scanList=value=>{
    const rows=Array.isArray(value)?value:String(value).split(", ").filter(Boolean);
    if(!rows.every(name=>squads.includes(name)))throw new TypeError("unverified_squad_label");
    return {type:"message_list",value:rows};
  };
  const copy={
    main:(squad,power)=>say("main",{squad,power:quantity(power)}),
    mainDetail:(squad,power,detail)=>say("main_detail",{squad,power:quantity(power),detail}),
    noSquad:say("no_squad"),
    needHeroes:squad=>say("need_heroes",{squad}),
    level:(hero,gap,target)=>say("level",{hero,gap,target}),
    stars:(hero,gap)=>say("stars",{hero,gap}),
    exclusive:(hero,gap,target)=>say("exclusive",{hero,gap,target}),
    gear:(hero,gap,target)=>say("gear",{hero,gap,target}),
    drone:(level,power)=>{
      const label=level?say("drone_level",{level}):say("drone_unread");
      const details=power?say("drone_power",{level:label,power:quantity(power)}):label;
      return say("drone",{details});
    },
    scanMissing:list=>say("scan_missing",{squads:scanList(list)}),
    actionLevel:hero=>say("action_level",{hero}),
    actionStars:hero=>say("action_stars",{hero}),
    actionExclusive:hero=>say("action_exclusive",{hero}),
    actionGear:hero=>say("action_gear",{hero}),
    actionDrone:say("action_drone"),actionScan:say("action_scan"),
    freeHero:say("free_hero"),paidHero:say("paid_hero"),
    freeLevel:say("free_level"),paidLevel:say("paid_level"),
    freeExclusive:say("free_exclusive"),paidExclusive:say("paid_exclusive"),
    freeGear:say("free_gear"),paidGear:say("paid_gear"),
    freeDrone:say("free_drone"),paidDrone:say("paid_drone"),
    freeNone:say("free_none"),paidNone:say("paid_none"),
    focusHold:squad=>say("focus_hold",{squad}),
    squadStatusMain:say("status_main"),squadStatusReady:say("status_ready"),
    squadStatusLow:say("status_low"),squadStatusMissing:say("status_missing"),
    confidence:value=>say("confidence",{value}),
    titles:Object.freeze(Object.fromEntries(["scan","level","stars","exclusive","gear","drone","focus"]
      .map(kind=>[kind,say(`title_${kind}`)])))
  };
  return Object.freeze({...copy,localization:messages,
    squadName:id=>squads[Number(id)-1]||null,heroName:slot=>unknownHeroes[Number(slot)-1]||null});
}
