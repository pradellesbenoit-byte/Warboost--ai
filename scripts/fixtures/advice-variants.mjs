// Generated gameplay examples only. No customer profile or screenshot data.
export function adviceVariants(){
  const now=new Date().toISOString(),old="2026-01-01T00:00:00.000Z";
  const teams=[
    ["Murphy","Williams","Kimberly","Marshall","Stetmann"],
    ["Carlie","Lucius","Morrison","DVA","Skyler"],
    ["Adam","Fiona","Tesla","Swift","McGregor"]
  ];
  const squad=(id=1,type=0)=>({
    id,name:`Escouade ${id}`,power:31.44,composition_source:"explicit_confirmation",
    composition_confirmed_at:now,last_confirmed_scan_at:now,updated_at:now,
    confirmed_composition:[...teams[type]],
    heroes:teams[type].map((name,index)=>({name,level:150-index*4,stars:5-index*.25,
      power:5.18669+index,exclusive:7+index*3,gear:"Lv.40",updated_at:now,
      field_source:Object.fromEntries(["level","stars","power","exclusive","gear"].map(k=>[k,"confirmed_scan"])),
      field_updated_at:Object.fromEntries(["level","stars","power","exclusive","gear"].map(k=>[k,now]))
    }))
  });
  const base=()=>({player_id:"synthetic-owner",diagnostic_squad_id:1,
    player:{name:"Synthetic",hq_level:33,hq_level_source:"confirmed_scan",hq_level_confirmed_at:now},
    player_context:{objective:"balanced"},squads:[squad()],resources:{},drone:{},
    technology:{branches:{}},shop:{offers:[]}});
  const cases=[];
  const add=(id,change)=>{const state=base();change?.(state);cases.push({id,state});};
  for(let hq=30;hq<=35;hq++)add(`hq${hq}`,s=>{s.player.hq_level=hq;s.squads=[squad(1,(hq-30)%3)];});
  add("vs-day3",s=>{s.vs={day:3,opponent_score:500,our_score:10};});
  add("vs-trend",s=>{s.vs={day:4,our_score:5000000,their_score:6000000,updated_at:now,
    time_remaining_seconds:7200,theme:"Hero development",snapshots:[
      {our_score:1000000,their_score:3000000,updated_at:new Date(Date.now()-600000).toISOString()},
      {our_score:5000000,their_score:6000000,updated_at:now}
    ]};});
  add("vs-opponent-catchup",s=>{s.vs={day:2,our_score:6000000,their_score:5000000,updated_at:now,
    time_remaining_seconds:7200,theme:"Expansion de base",snapshots:[
      {our_score:3000000,their_score:1000000,updated_at:new Date(Date.now()-600000).toISOString()},
      {our_score:6000000,their_score:5000000,updated_at:now}
    ]};});
  add("old-composition",s=>{Object.assign(s.squads[0],{updated_at:old,composition_confirmed_at:old});});
  add("old-fields",s=>{s.squads[0].heroes.forEach(h=>{
    h.updated_at=old;Object.keys(h.field_updated_at).forEach(k=>h.field_updated_at[k]=old);
  });});
  add("partial-scan",s=>{s.squads[0].heroes=s.squads[0].heroes.slice(0,3);
    delete s.squads[0].composition_confirmed_at;delete s.squads[0].composition_source;
    delete s.squads[0].confirmed_composition;});
  add("missing-proof",s=>{delete s.squads[0].heroes[2].field_source.power;
    delete s.squads[0].heroes[2].field_source.exclusive;
    s.squads[0].heroes[2].exclusive=null;});
  add("gear-gap",s=>{s.squads[0].heroes[0].gear="Lv.10";s.squads[0].heroes[0].combat_role="frontline";});
  add("gear-top",s=>{s.squads[0].heroes.forEach(h=>Object.assign(h,{level:150,stars:5,exclusive:30}));
    s.squads[0].heroes[0].gear="Lv.10";});
  add("drone-parts",s=>{s.drone={level:140,boostCombat:{level:400},updated_at:now,
    components:[{name:"Processeur",level:8}],skill_chips:[{name:"Attack",level:5}]};});
  add("drone-top",s=>{s.squads[0].heroes.forEach(h=>Object.assign(h,{level:150,stars:5,exclusive:30}));
    s.drone={level:140,boostCombat:{level:400},updated_at:now,
      components:[{name:"Processeur",level:8}],skill_chips:[{name:"Attack",level:5}]};});
  add("tech-partial",s=>{s.technology={branches:{
    siege_to_seize:{name:"Siège et conquête",state:"percent",percent:0,updated_at:now},
    special_forces:{name:"Forces spéciales",state:"percent",percent:42,updated_at:now},
    aircraft_specialization:{name:"Aircraft",state:"locked",updated_at:now}}};});
  add("shop-observed",s=>{s.shop={store_type:"campaign",currency:"campaign_points",currency_balance:500,
    updated_at:now,field_updated_at:{currency_balance:now},offers:[
      {item_name:"Fragment d’Arme Exclusive Universel",price:300,currency:"campaign_points",
        updated_at:now,price_confidence:.99,currency_confidence:.99},
      {item_name:"Unknown fragments",price:100,currency:"honor_points",updated_at:now},
      {item_name:"Lucius exclusive weapon fragments",price:4.99,currency:"EUR",
        updated_at:now,price_confidence:.99,currency_confidence:.99,content_verified:true}
    ]};s.resources={campaign_points:500,gold:300000,updated_at:now};});
  add("season-stale",s=>{s.season={number:6,active:true};});
  add("season-unknown",s=>{s.season={number:7,name:"Oil Era",profession:"engineer"};});
  add("season-ended",s=>{s.season={number:6,name:"Season of Fire",profession:"war_leader",lifecycle:"ended"};});
  add("season7-active",s=>{s.season={number:7,lifecycle:"active",lifecycle_source:"confirmed_scan",
    updated_at:now,day:10,total_days:60,profession:"engineer",resistance:400};});
  add("season6-active",s=>{s.season={number:6,lifecycle:"active",lifecycle_source:"confirmed_scan",
    updated_at:now,day:20,total_days:60,profession:"war_leader",resistance:500};});
  add("season6-technology",s=>{s.season={number:6,lifecycle:"active",lifecycle_source:"confirmed_scan",
    updated_at:now,day:20,total_days:60,profession:"engineer",resistance:500};
    s.technology={branches:{heroes:{name:"Héros",state:"percent",percent:45,updated_at:now},
      tank:{name:"Tank",state:"percent",percent:50,updated_at:now},
      siege_to_seize:{name:"Siège et conquête",state:"percent",percent:42,updated_at:now}}};});
  for(const unlocked of [false,true])add(`awakening-${unlocked?"unlocked":"unknown"}`,s=>{
    s.season={number:6,lifecycle:"active",lifecycle_source:"confirmed_scan",updated_at:now,day:20,total_days:60};
    s.squads[0].heroes.forEach(h=>Object.assign(h,{level:150,stars:5,exclusive:30}));
    s.squads[0].heroes[2].awakening=unlocked?{unlocked:true,stars:1,named_shards:50}:{named_shards:0};
  });
  add("locked-ex",s=>{s.squads[0].heroes.forEach(h=>h.exclusive=0);});
  add("partial-progression",s=>{s.squads[0].heroes[0].level=null;s.squads[0].heroes[1].stars=null;
    s.squads[0].heroes[2].gear=null;s.squads[0].heroes[3].skills={first:5,second:10};
    s.resources={unknown_shards:12,hero_exp:1000,updated_at:old};});
  add("four-squads",s=>{s.squads=[squad(1,1),squad(2,0),squad(3,2),squad(4,1)];
    s.hero_progression=[{hero_name:"Lucius",owner_id:"different-owner",exclusive:30,updated_at:now,
      field_source:{exclusive:"confirmed_scan"},field_updated_at:{exclusive:now}}];});
  add("fourth-empty",s=>{s.squads=[squad(1),squad(2,1),squad(3,2),{id:4,heroes:[]}];});
  return cases;
}
