import {createAdviceUiCopy} from "../lib/advice-ui-copy.js";
import assert from "node:assert/strict";
import {buildPlayerAnalysis,buildScopedPlayerAdviceState} from "../api/advice.js";
import {buildDiagnosticShop} from "../lib/diagnostic-shop.js";
import {renderDiagnosticShop} from "../lib/diagnostic-shop-ui.js";

const now=new Date().toISOString();
const old="2026-01-01T00:00:00.000Z";
const names=["Lucius","Skyler","Kimberly","Morrison","Carlie"];
const squad=(at=now,exAt=at,level=1)=>({
  id:1,power:100_000_000,updated_at:at,
  composition_source:"explicit_confirmation",composition_confirmed_at:at,
  confirmed_composition:names,
  heroes:names.map((name,index)=>({
    name,level:150,stars:5,power:2_000_000,exclusive:level,gear:"Lv.40",updated_at:at,
    field_updated_at:{level:at,stars:at,power:at,exclusive:exAt,gear:at},
    field_source:{level:"confirmed_scan",stars:"confirmed_scan",power:"confirmed_scan",exclusive:"confirmed_scan",gear:"confirmed_scan"},
  })),
});
const makeState=({formationAt=now,exAt=formationAt,level=1,technology=true}={})=>({
  owner_id:"owner-a",player_id:"player-a",
  squads:[squad(formationAt,exAt,level)],
  ...(technology?{technology:{branches:{siege_to_seize:{
    name:"Siege to Seize",state:"percent",percent:1,updated_at:now,confirmed:true,
  }}}}:{}),
  player_context:{objective:"vs",updated_at:now},
  vs:{day:3,week:1,updated_at:now},
});

const french=buildPlayerAnalysis(makeState(),"fr-FR");
assert.notEqual(french.priorities[0].kind,"technology","a branch percentage alone is not a costed technology priority");
const frenchEx=french.priorities.filter(row=>row.kind==="exclusive");
assert.deepEqual(frenchEx.slice(0,2).map(row=>row.hero),["Lucius","Skyler"]);
assert.match(frenchEx[0].action,/Première priorité EX parmi les entrées EX/);
assert.match(frenchEx[1].action,/Skyler suit Lucius/);
for(const row of french.priorities.filter(item=>item.kind==="exclusive")){
  assert.ok(row.action.split(row.hero).length-1<2,`${row.hero} must not be compared with itself`);
}
assert.equal(frenchEx[0].exclusive_priority_rank,1);
assert.equal(frenchEx[1].exclusive_priority_rank,2);

const english=buildPlayerAnalysis(makeState(),"en-US");
assert.notEqual(english.priorities[0].kind,"technology");
const englishEx=english.priorities.filter(row=>row.kind==="exclusive");
assert.match(englishEx[0].action,/First EX priority among the EX entries/);
assert.match(englishEx[1].action,/Skyler follows Lucius/);
for(const row of english.priorities.filter(item=>item.kind==="exclusive")){
  assert.ok(row.action.split(row.hero).length-1<2,`${row.hero} must not be compared with itself`);
}

const oldEx=buildPlayerAnalysis(makeState({formationAt:now,exAt:old,level:1}),"fr");
const oldLucius=oldEx.decision_trace.find(row=>row.kind==="exclusive"&&row.hero==="Lucius");
assert.equal(oldLucius.data_freshness.status,"stale","recent formation scan must not refresh old EX evidence");
assert.equal(oldLucius.data_freshness.blocks_paid,true);
assert.match(oldEx.squad_data_notice,/Date de confirmation EX inconnue|Détails anciens/);

const freshEx=buildPlayerAnalysis(makeState({formationAt:old,exAt:now,level:1,technology:false}),"fr");
const freshLucius=freshEx.decision_trace.find(row=>row.kind==="exclusive"&&row.hero==="Lucius");
assert.equal(freshLucius.data_freshness.status,"fresh","confirmed EX evidence keeps its own recent timestamp");

const zeroState=makeState({technology:false,level:0});
const zero=buildPlayerAnalysis(zeroState,"fr");
assert.ok(zero.exclusive_comparison.heroes.some(row=>row.current===0),"confirmed EX zero remains a known observation");

const otherPlayerMemory={
  ...makeState({technology:false}),
  hero_progression:[{
    hero_name:"Lucius",exclusive:29,updated_at:now,owner_id:"owner-b",player_id:"player-b",
    field_source:{exclusive:"confirmed_scan"},field_updated_at:{exclusive:now},
  }],
};
const scopedOther=buildScopedPlayerAdviceState(otherPlayerMemory,1,"owner-a");
assert.equal(scopedOther.state.hero_progression.length,0,"another player's hero memory cannot enter this advice state");

const shopAnalysis={
  priorities:[
    {kind:"technology",title:"Technologie",target:"Siège et conquête",rank:1},
    {kind:"exclusive",title:"Arme exclusive",hero:"Lucius",target:"Lucius",current:1,current_label:"EX1",next_target:"EX10",rank:2},
    {kind:"exclusive",title:"Arme exclusive",hero:"Skyler",target:"Skyler",current:1,current_label:"EX1",next_target:"EX10",rank:3},
  ],
};
const shop=buildDiagnosticShop(shopAnalysis,makeState({technology:false}),"fr",Date.now());
assert.equal(shop.length,3);
assert.match(shop[1].title,/Lucius/);
assert.match(shop[1].why,/améliorent cet EX déjà débloqué/);
assert.ok(shop[1].options.some(option=>/campagne/i.test(option.store)));
assert.ok(shop[1].options.some(option=>/honneur/i.test(option.store)));
assert.ok(shop[1].options.every(option=>option.type!=="paid"),"dated/demo paid catalogue rows are not live offers");
assert.ok(shop[1].options.every(option=>option.verdict==="hold"),"dated references never become a buy-now recommendation");
assert.match(shop[1].note,/(?:recommandations communautaires|conseils de la communauté).*divergent/i);
assert.match(shop[0].why,/Aucun nœud de recherche ni coût exact/);

const stalePriorityShop=buildDiagnosticShop({
  priorities:[{kind:"exclusive",title:"Arme exclusive",hero:"Lucius",current:1,data_freshness:{status:"stale",blocks_paid:true}}],
},makeState({technology:false}),"fr",Date.now());
assert.equal(stalePriorityShop[0].options.length,1);
assert.equal(stalePriorityShop[0].options[0].verdict,"hold");
assert.match(stalePriorityShop[0].why,/obsolète ou non daté/);

const freshOfferState=makeState({technology:false});
freshOfferState.shop={
  store_type:"campaign",currency:"campaign_points",currency_balance:500,updated_at:now,
  field_updated_at:{currency_balance:now},
  offers:[{
    item_name:"Fragment d’Arme Exclusive Universel",price:300,currency:"campaign_points",
    updated_at:now,price_confidence:0.99,currency_confidence:0.99,
  },{
    item_name:"Lucius exclusive weapon fragments",price:4.99,currency:"EUR",
    updated_at:now,price_confidence:0.99,currency_confidence:0.99,content_verified:true,
  }],
};
const freshOffer=buildDiagnosticShop({priorities:[shopAnalysis.priorities[1]]},freshOfferState,"fr",Date.now());
assert.equal(freshOffer[0].options[0].fresh,true);
assert.equal(freshOffer[0].options[0].verdict,"buy_now","fresh exact offer plus sufficient confirmed game currency can be recommended");
assert.match(freshOffer[0].options[0].why,/Lucius/);
assert.ok(freshOffer[0].options.some(option=>option.type==="paid"&&option.verdict==="verify"),
  "a fully identified current paid offer is optional and remains a verification-only choice");

const nonTopPaid=buildDiagnosticShop({
  priorities:[
    {kind:"gear",title:"Gear",hero:"Kimberly",rank:1},
    {kind:"exclusive",title:"Arme exclusive",hero:"Lucius",current:1,rank:2},
  ],
},freshOfferState,"fr",Date.now());
assert.ok(nonTopPaid[1].options.every(option=>option.type!=="paid"),"paid choices stay scoped to the overall top priority");

const htmlFr=renderDiagnosticShop(shop,{locale:"fr-FR"});
const englishShop=buildDiagnosticShop({priorities:english.priorities},makeState(),"en-US",Date.now());
const htmlEn=renderDiagnosticShop(englishShop,{locale:"en-US"});
assert.match(renderDiagnosticShop(shop,{locale:"en-US"}),/saved plan is in another language/,
  "a French recommendation must not be wrapped in English UI");
assert.ok(htmlFr.includes(createAdviceUiCopy("fr").shop.why));
assert.ok(htmlFr.includes(createAdviceUiCopy("fr").shop.verdict.hold));
assert.match(htmlEn,/Why this fits/);
assert.match(htmlEn,/Keep the currency/);
assert.doesNotMatch(htmlFr,/<script|<img/);
assert.match(renderDiagnosticShop([{title:"<script>bad</script>",why:"<img src=x>",options:[]}]),/&lt;script&gt;/);

console.log("PASS: advice TOP 3 EX ranking, field-specific freshness, owner isolation, conditional shop offers and FR/EN UI.");
