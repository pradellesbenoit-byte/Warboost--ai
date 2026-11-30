const domains=["curse_resistance","combat_plans","alliance","resources","profession","seasonal_shop",
  "profession_engineer","profession_warlord"];
const rows={
  "en-GB":["Curse resistance","Combat plans","Alliance","Resources","Profession","Seasonal shop"],
  fr:["Résistance à la malédiction","Plans de combat","Alliance","Ressources","Profession","Boutique de saison"],
  es:["Resistencia a la maldición","Planes de combate","Alianza","Recursos","Profesión","Tienda de temporada"],
  it:["Resistenza alla maledizione","Piani di combattimento","Alleanza","Risorse","Professione","Negozio stagionale"],
  de:["Fluchresistenz","Kampfpläne","Allianz","Ressourcen","Beruf","Saisonshop"],
  pt:["Resistência à maldição","Planos de combate","Aliança","Recursos","Profissão","Loja da temporada"],
  nl:["Vloekweerstand","Gevechtsplannen","Alliantie","Grondstoffen","Beroep","Seizoenswinkel"],
  zh:["诅咒抗性","战斗计划","联盟","资源","职业","赛季商店"],
  ja:["呪い耐性","戦闘計画","連盟","資源","職業","シーズンショップ"],
  ru:["Сопротивление проклятию","Боевые планы","Альянс","Ресурсы","Профессия","Сезонный магазин"],
  ar:["مقاومة اللعنة","خطط القتال","التحالف","الموارد","المهنة","متجر الموسم"],
  pl:["Odporność na klątwę","Plany walki","Sojusz","Zasoby","Profesja","Sklep sezonowy"],
  tr:["Lanet direnci","Savaş planları","İttifak","Kaynaklar","Meslek","Sezon mağazası"],
  ko:["저주 저항","전투 계획","연맹","자원","직업","시즌 상점"],
  vi:["Kháng lời nguyền","Kế hoạch chiến đấu","Liên minh","Tài nguyên","Nghề nghiệp","Cửa hàng mùa"],
  th:["ความต้านทานคำสาป","แผนการรบ","พันธมิตร","ทรัพยากร","อาชีพ","ร้านค้าฤดูกาล"],
  id:["Ketahanan kutukan","Rencana pertempuran","Aliansi","Sumber daya","Profesi","Toko musim"],
  uk:["Опір прокляттю","Бойові плани","Альянс","Ресурси","Професія","Сезонний магазин"],
  ro:["Rezistență la blestem","Planuri de luptă","Alianță","Resurse","Profesie","Magazin sezonier"],
  el:["Αντίσταση στην κατάρα","Σχέδια μάχης","Συμμαχία","Πόροι","Επάγγελμα","Εποχικό κατάστημα"],
  cs:["Odolnost vůči kletbě","Bojové plány","Aliance","Zdroje","Povolání","Sezónní obchod"],
  sv:["Motstånd mot förbannelser","Stridsplaner","Allians","Resurser","Yrke","Säsongsbutik"]
};
const professions={
  "en-GB":["Engineer","War leader"],fr:["Ingénieur","Chef de guerre"],
  es:["Ingeniero","Líder de guerra"],it:["Ingegnere","Condottiero"],
  de:["Ingenieur","Kriegsherr"],pt:["Engenheiro","Líder de guerra"],
  nl:["Ingenieur","Krijgsheer"],zh:["工程师","战争领袖"],
  ja:["エンジニア","ウォーロード"],ru:["Инженер","Военачальник"],
  ar:["مهندس","قائد حرب"],pl:["Inżynier","Dowódca wojenny"],
  tr:["Mühendis","Savaş lideri"],ko:["엔지니어","전쟁 지도자"],
  vi:["Kỹ sư","Chỉ huy chiến tranh"],th:["วิศวกร","ขุนศึก"],
  id:["Insinyur","Pemimpin perang"],uk:["Інженер","Воєначальник"],
  ro:["Inginer","Conducător de război"],el:["Μηχανικός","Πολέμαρχος"],
  cs:["Inženýr","Válečný velitel"],sv:["Ingenjör","Krigsherre"]
};
rows["en-US"]=rows["en-GB"];
professions["en-US"]=professions["en-GB"];
export const SEASON7_DOMAIN_COPY=Object.freeze(Object.fromEntries(
  Object.entries(rows).map(([locale,labels])=>{
    const values=[...labels,...professions[locale]];
    if(values.length!==domains.length)throw Error("season7_domain_copy_incomplete");
    return [locale,Object.freeze(Object.fromEntries(domains.map((id,index)=>[
      `season7_domain_${id}`,values[index]
    ])))];
  })
));
// These two words have the same spelling in French and English.
export const SEASON7_DOMAIN_INVARIANTS=Object.freeze({
  fr:["season7_domain_alliance","season7_domain_profession"]
});
