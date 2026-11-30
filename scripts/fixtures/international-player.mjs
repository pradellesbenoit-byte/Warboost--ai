// Synthetic only: no database, authenticated account or provider request.
export function internationalPlayerFixture(now=new Date().toISOString()){
  const teams=[
    ["Carlie","Lucius","Morrison","DVA","Skyler"],
    ["Murphy","Williams","Kimberly","Marshall","Stetmann"],
    ["Adam","Violet","Tesla","Sarah","Mason"],
    ["Swift","McGregor","Fiona","Venom","Richard"]
  ];
  return {player_id:"synthetic-international-owner",updated_at:now,
    player:{name:"Synthetic",hq_level:30},technology:{},drone:{},
    shop:{offers:[],snapshots:[]},vs:{},season:{},
    squads:teams.map((names,index)=>({id:index+1,power:30,updated_at:now,
      composition_source:"explicit_confirmation",composition_confirmed_at:now,
      last_confirmed_scan_at:now,confirmed_composition:[...names],
      heroes:names.map(name=>({name,level:150,stars:5,power:5,exclusive:7,updated_at:now,
        field_updated_at:{exclusive:now,power:now},
        field_source:{exclusive:"confirmed_manual",power:"confirmed_manual"}}))}))};
}
