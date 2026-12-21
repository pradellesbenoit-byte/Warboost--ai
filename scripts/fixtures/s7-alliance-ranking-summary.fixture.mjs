// Private regression fixture transcribed from the user's written capture summary.
// This is test-only evidence, not seeded into application defaults or shared data.
const lists = {
  "864": [37052366966,31928455206,31163588159,25649919377,25219734960,24003128107,21163038422,14417426651,11652073720,9904609080],
  "823": [36648644899,31535267670,30454134088,29006682597,19928019222,19575448078,16012424962,14207827976,11733837248,1530813896],
  "850": [34959454059,34270084392,32964136092,30078079691,26252497801,18357145155,16710158396,13082968386,11810753790,4503914782],
  "889": [32016771697,28982539996,25893976810,25297520368,22375348691,21161583371,10214436659,2246685878,2147819620,1695022374],
  "898": [34609407572,22948791918,21494437655,14529628176,13897954743,3950999688,2013481644,1423910473,1125786394,1109742156],
  "841": [33797682128,28807050625,24492781707,22135883615,13652377289,9184407075,6317787857,2310903964,2193481499,1761117079],
  "923": [22222912528,21420021265,21239025398,20961432620,19673157435,4936847776,2087581553,1545175775,1470081450,1052589500]
};

const allianceTags864 = ["OPJ1","POn","Qki","m8v","OPJ2","knC","faM","wi4","OPNT","POCO"];
const rows = Object.entries(lists).flatMap(([server, powers]) => powers.map((power, index) => ({
  server,
  rank: index + 1,
  alliance_tag: server === "864" ? allianceTags864[index] : null,
  alliance_name: null,
  power,
  server_confirmed: true,
  server_confirmation: "manual",
  rank_confirmed: true,
  power_confirmed: true,
  identity_confirmed: server === "864",
  confirmed: true,
  captured_at: "2026-12-21T12:00:00.000Z",
  source: "player_capture"
})));

rows.push(
  ...[
    { rank: 1, alliance_tag: null, alliance_name: null, power: null, confirmed: false },
    { rank: 2, alliance_tag: "ALL4", alliance_name: "ALL FOR 1", power: 23507821272, confirmed: true },
    { rank: 3, alliance_tag: "Btd", alliance_name: null, power: 23101441320, confirmed: true },
    { rank: 4, alliance_tag: "AoY", alliance_name: null, power: 22445689370, confirmed: true },
    { rank: 5, alliance_tag: "LuX", alliance_name: null, power: 14951401515, confirmed: true },
    { rank: 6, alliance_tag: "TMSH", alliance_name: null, power: 5546588556, confirmed: true },
    { rank: 7, alliance_tag: "Frw", alliance_name: null, power: 4837374393, confirmed: true },
    { rank: 8, alliance_tag: "EUB", alliance_name: null, power: 2140812108, confirmed: true },
    { rank: 9, alliance_tag: null, alliance_name: null, power: null, confirmed: false }
  ].map((entry) => ({
    ...entry,
    server: "884",
    server_confirmed: true,
    server_confirmation: "manual",
    rank_confirmed: entry.confirmed,
    power_confirmed: entry.confirmed,
    identity_confirmed: Boolean(entry.alliance_tag || entry.alliance_name) && entry.confirmed,
    captured_at: "2026-12-21T12:00:00.000Z",
    source: "player_capture"
  }))
);

export const FIXTURE = Object.freeze({
  captured_at: "2026-12-21T12:00:00.000Z",
  expected_server_count: 8,
  servers: Object.freeze([
    ...Object.keys(lists).map((server) => Object.freeze({ server, expected_rows: 10 })),
    Object.freeze({ server: "884", expected_rows: 9 })
  ]),
  rows: Object.freeze(rows.map((row) => Object.freeze(row)))
});
