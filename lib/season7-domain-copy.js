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
const ruleRows={
  "en-GB": [
    "Use Mithril for the Blessing Fountain (Sacred Water production); use Sacred Water for the Curse Research Lab (resistance). Both resources upgrade the Protector Field (capacity). Unused seasonal resources become profession XP; seasonal buildings are dismantled.",
    "Power Cells improve the Combat Lab; choose unlocked attack, support or gathering plans for your objective. Unused cells become profession XP. Desert Protectors come from eliminated units or Protector Horns, unlock skills by quantity and do not return after deployment.",
    "Captured cities produce Gold Dust for alliance ranking. Keep bases within Alliance Center range against large sandworms; small worms block dispatch temporarily (teleporting forfeits rewards); giant worms require mines. Temples unlock alliance skills. Verify the actual server grouping and rules.",
    "Season boosts unlock progressively: Murphy, Carlie and McGregor each display 5% less monster damage; stacking is unconfirmed. Enhanced Hospital displays 25% fewer PvP deaths; Warrior Monument increases rally chest chance by 1% per level (up to 5%). Miaou-lodie grants 5% mummy attack, Protector Summon and Desert Gifts from likes. Check ownership and activation before spending.",
    "If your own server shows the S7 pre-season, prepare your main squad first: choose between Carlie, Murphy and McGregor according to your formation and confirmed awakening requirements. Check owned boosts; do not assume any is active yet. No universal start date is used."
  ],
  "fr": [
    "Utilise le Mithril pour la Fontaine de bénédiction (production d’eau sacrée), puis l’eau sacrée pour le Labo de recherche sur les malédictions (résistance). Les deux améliorent le Champ du protecteur (capacité). Les ressources saisonnières inutilisées deviennent de l’EXP de profession ; les bâtiments saisonniers sont démantelés.",
    "Les cellules de puissance améliorent le Labo de combat ; choisis un plan débloqué d’attaque, de soutien ou de collecte selon ton objectif. Les cellules restantes deviennent de l’EXP de profession. Les protecteurs du désert proviennent d’unités éliminées ou de cornes de protecteur ; leur nombre débloque des compétences et ils ne reviennent pas après leur engagement.",
    "Les villes capturées produisent l’Orgrain pour le classement d’alliance. Reste à portée du Centre de l’alliance contre les grands vers ; les petits bloquent temporairement les départs (se téléporter fait perdre les récompenses) ; les géants nécessitent des mines. Les temples débloquent des compétences d’alliance. Vérifie le regroupement et les règles de ton serveur.",
    "Les bonus se débloquent progressivement : Murphy, Carlie et McGregor affichent chacun −5 % de dégâts subis contre les monstres, sans cumul confirmé. Hôpital amélioré : −25 % de morts en PvP ; Monument du guerrier : +1 % de chance de coffre en ralliement par niveau, maximum 5 %. Miaou-lodie : +5 % d’attaque de momie, invocation de protecteur et cadeaux du désert via les likes. Vérifie possession et activation avant toute dépense.",
    "Si ton serveur affiche la pré-saison 7, prépare d’abord ton escouade principale : choisis Carlie, Murphy ou McGregor selon ta formation et les prérequis d’éveil confirmés. Vérifie les bonus possédés sans supposer qu’ils sont actifs. Aucune date universelle n’est utilisée."
  ],
  "es": [
    "Usa mithril para la Fuente de Bendición (agua sagrada) y agua sagrada para el laboratorio de maldiciones (resistencia). Ambos mejoran el campo protector (capacidad). Los recursos sobrantes se convierten en EXP de profesión; los edificios se desmontan.",
    "Las células de energía mejoran el laboratorio de combate; elige un plan desbloqueado de ataque, apoyo o recolección. Las células sobrantes se convierten en EXP de profesión. Los protectores proceden de unidades eliminadas o cuernos, desbloquean habilidades por cantidad y no regresan tras desplegarse.",
    "Las ciudades capturadas producen polvo de oro para la clasificación. Mantén las bases dentro del centro de alianza contra gusanos grandes; los pequeños impiden enviar tropas (teletransportarse pierde premios); los gigantes requieren minas. Los templos desbloquean habilidades. Comprueba las reglas y el grupo de tu servidor.",
    "Los bonos se desbloquean gradualmente: Murphy, Carlie y McGregor muestran −5 % de daño de monstruos cada uno; no se confirma acumulación. Hospital mejorado: −25 % de muertes PvP; monumento: +1 % de probabilidad de cofre por nivel, máximo 5 %. Miaou-lodie: +5 % de ataque de momias, invocación de protectores y regalos por likes. Comprueba propiedad y activación antes de gastar.",
    "Si tu servidor muestra la pretemporada 7, prepara tu escuadrón principal: elige Carlie, Murphy o McGregor según tu formación y requisitos de despertar confirmados. Comprueba los bonos sin asumir que están activos. No hay fecha universal."
  ],
  "it": [
    "Usa mithril per la fontana (acqua sacra) e acqua sacra per il laboratorio delle maledizioni (resistenza). Entrambe migliorano il campo dei protettori (capacità). Le risorse residue diventano EXP professione; gli edifici stagionali vengono smantellati.",
    "Le celle energetiche migliorano il laboratorio di combattimento; scegli un piano sbloccato di attacco, supporto o raccolta. Le celle residue diventano EXP professione. I protettori derivano da unità eliminate o corni, sbloccano abilità in base al numero e non tornano dopo l'impiego.",
    "Le città conquistate producono polvere d’oro per la classifica. Resta nel raggio del centro alleanza contro i vermi grandi; quelli piccoli bloccano le partenze (teletrasportarsi perde i premi); i giganti richiedono mine. I templi sbloccano abilità. Verifica regole e raggruppamento del server.",
    "Bonus progressivi: Murphy, Carlie e McGregor mostrano ciascuno −5 % danni dai mostri; cumulo non confermato. Ospedale potenziato: −25 % morti PvP; monumento: +1 % probabilità forziere per livello, massimo 5 %. Miaou-lodie: +5 % attacco mummie, evocazione protettori e regali tramite like. Verifica possesso e attivazione prima di spendere.",
    "Se il tuo server mostra la pre-stagione 7, prepara la squadra principale: scegli Carlie, Murphy o McGregor secondo formazione e requisiti di risveglio confermati. Controlla i bonus senza presumere che siano attivi. Nessuna data universale."
  ],
  "de": [
    "Mithril verbessert den Segensbrunnen (heiliges Wasser), heiliges Wasser das Fluchlabor (Resistenz). Beide verbessern das Beschützerfeld (Kapazität). Restliche Saisonressourcen werden zu Berufs-EP; Saisongebäude werden abgebaut.",
    "Energiezellen verbessern das Kampflabor; wähle einen freigeschalteten Angriffs-, Unterstützungs- oder Sammelplan. Übrige Zellen werden zu Berufs-EP. Wüstenbeschützer entstehen aus getöteten Einheiten oder Hörnern; ihre Anzahl schaltet Fähigkeiten frei, nach Einsatz kehren sie nicht zurück.",
    "Eroberte Städte erzeugen Goldstaub für die Rangliste. Bleibe gegen große Sandwürmer im Bereich des Allianzzentrums; kleine blockieren den Truppenversand (Teleport kostet Belohnungen); Riesen erfordern Minen. Tempel schalten Allianzfähigkeiten frei. Prüfe Servergruppe und Regeln.",
    "Boni werden schrittweise freigeschaltet: Murphy, Carlie und McGregor zeigen je −5 % Monsterschaden; Stapelung unbestätigt. Verbessertes Krankenhaus: −25 % PvP-Tote; Kriegerdenkmal: +1 % Truhenchance je Stufe, maximal 5 %. Miaou-lodie: +5 % Mumienangriff, Beschwörung und Wüstengeschenke per Like. Besitz und Aktivierung vor Ausgaben prüfen.",
    "Zeigt dein Server die Saison-7-Vorbereitung, bereite den Haupttrupp vor: Carlie, Murphy oder McGregor nach Aufstellung und bestätigten Erweckungsbedingungen wählen. Boni prüfen, nicht als aktiv voraussetzen. Kein allgemeines Startdatum."
  ],
  "pt": [
    "Use mithril na fonte de bênção (água sagrada) e água sagrada no laboratório de maldições (resistência). Ambos melhoram o campo protetor (capacidade). Sobras viram EXP de profissão; edifícios sazonais são removidos.",
    "Células de energia melhoram o laboratório de combate; escolha plano desbloqueado de ataque, apoio ou coleta. Sobras viram EXP de profissão. Protetores vêm de unidades eliminadas ou cornetas, liberam habilidades conforme a quantidade e não retornam após serem enviados.",
    "Cidades conquistadas produzem pó de ouro para a classificação. Fique no alcance do centro da aliança contra vermes grandes; pequenos bloqueiam envio (teleporte perde recompensas); gigantes exigem minas. Templos liberam habilidades. Confira regras e agrupamento do servidor.",
    "Bônus progressivos: Murphy, Carlie e McGregor exibem −5 % de dano de monstros cada; acúmulo não confirmado. Hospital melhorado: −25 % de mortes PvP; monumento: +1 % de chance de baú por nível, máximo 5 %. Miaou-lodie: +5 % ataque de múmias, invocação e presentes por curtidas. Confira posse e ativação antes de gastar.",
    "Se seu servidor mostra a pré-temporada 7, prepare o esquadrão principal: escolha Carlie, Murphy ou McGregor conforme formação e requisitos de despertar confirmados. Confira bônus sem presumir ativação. Sem data universal."
  ],
  "nl": [
    "Gebruik mithril voor de zegenfontein (heilig water) en heilig water voor het vloeklaboratorium (weerstand). Beide verbeteren het beschermersveld (capaciteit). Resten worden beroeps-XP; seizoensgebouwen verdwijnen.",
    "Energiecellen verbeteren het gevechtslab; kies een vrijgespeeld aanvals-, steun- of verzamelplan. Restcellen worden beroeps-XP. Woestijnbeschermers komen uit gesneuvelde eenheden of hoorns, ontgrendelen vaardigheden op aantal en keren na inzet niet terug.",
    "Veroverde steden produceren goudstof voor de ranglijst. Blijf binnen het alliantiecentrum tegen grote zandwormen; kleine blokkeren uitzending (teleport kost beloningen); reuzen vereisen mijnen. Tempels ontgrendelen alliantievaardigheden. Controleer servergroep en regels.",
    "Bonussen komen geleidelijk: Murphy, Carlie en McGregor tonen elk −5 % monsterschade; stapeling onbevestigd. Verbeterd ziekenhuis: −25 % PvP-doden; monument: +1 % kistkans per niveau, max. 5 %. Miaou-lodie: +5 % mummieaanval, oproepen en geschenken via likes. Controleer bezit en activatie vóór uitgaven.",
    "Toont je server het voorseizoen 7, bereid je hoofdteam voor: kies Carlie, Murphy of McGregor op basis van formatie en bevestigde ontwaakvoorwaarden. Controleer bonussen zonder activatie aan te nemen. Geen universele startdatum."
  ],
  "zh": [
    "秘银用于升级祝福喷泉（圣水产量），圣水用于升级诅咒研究所（抗性）。两者可升级守护者训练场（容量）。剩余赛季资源转换为职业经验，赛季建筑拆除。",
    "能量电池用于升级战斗实验室；按目标选择已解锁的攻击、支援或采集方案。剩余电池转换为职业经验。沙漠守护者来自阵亡单位或号角，数量决定技能，出战后不返回。",
    "占领城市产生金砂以提高联盟排名。基地位于联盟中心范围内可防御大型沙虫；小型沙虫暂时阻止出兵（迁城失去奖励），巨型沙虫需要地雷。占领神庙解锁联盟技能。核对本服分组和规则。",
    "赛季加成逐步解锁：Murphy、Carlie、McGregor各显示怪物伤害降低5%，叠加未确认。强化医院降低25% PvP阵亡；战士纪念碑每级增加1%集结宝箱概率，最高5%。Miaou-lodie增加5%木乃伊攻击、召唤守护者和点赞礼物。花费前确认拥有和激活。",
    "若本服显示第7赛季预告，请优先准备主队，根据阵容和已确认的觉醒条件选择Carlie、Murphy或McGregor。核实已有加成，不假定已激活。没有统一开赛日期。"
  ],
  "ja": [
    "ミスリルで祝福の泉（聖水生産）、聖水で呪い研究所（耐性）を強化。両方で守護者の施設（収容数）を強化。余った季節資源は職業EXPに変換され、季節施設は撤去される。",
    "パワーセルで戦闘研究所を強化し、解放済みの攻撃・支援・採集プランを選ぶ。余ったセルは職業EXPになる。砂漠の守護者は戦死ユニットや角笛から得られ、数でスキルが解放され、出撃後は戻らない。",
    "占領都市はランキング用の金粉を生産。大型サンドワーム対策で連盟センター範囲内に基地を置く。小型は出兵を妨げ（移転は報酬喪失）、巨大型には地雷が必要。神殿で連盟スキルを解放。サーバーの組み合わせと規則を確認。",
    "ボーナスは順次解放：Murphy、Carlie、McGregorは各モンスター被害5%軽減、重複は未確認。強化病院はPvP戦死25%減、記念碑は集結宝箱確率が各レベル1%増、最大5%。Miaou-lodieはミイラ攻撃5%増・召喚・いいね報酬。購入前に所持と有効化を確認。",
    "サーバーにS7準備期間が表示されたら、編成と確認済み覚醒条件に応じてCarlie、Murphy、McGregorから主力を準備。所持ボーナスが有効とは限らない。全サーバー共通の開始日は使わない。"
  ],
  "ru": [
    "Мифрил улучшает фонтан благословения (святая вода), святая вода — лабораторию проклятий (сопротивление). Оба ресурса улучшают поле защитников (вместимость). Остатки превращаются в опыт профессии, сезонные здания разбираются.",
    "Энергоячейки улучшают боевую лабораторию; выбирайте открытый план атаки, поддержки или сбора. Остатки дают опыт профессии. Защитники пустыни появляются из погибших отрядов или рогов, открывают навыки численностью и не возвращаются после отправки.",
    "Захваченные города дают золотую пыль для рейтинга. Оставайтесь в радиусе центра альянса против больших червей; малые блокируют отправку (телепорт лишает наград), гиганты требуют мин. Храмы открывают навыки. Проверьте группу и правила сервера.",
    "Бонусы открываются постепенно: Murphy, Carlie и McGregor показывают по −5% урона от монстров; суммирование не подтверждено. Улучшенный госпиталь: −25% смертей PvP; монумент: +1% шанс сундука за уровень, максимум 5%. Miaou-lodie: +5% атаки мумий, призыв и подарки за лайки. Проверьте наличие и активацию перед тратами.",
    "Если сервер показывает предсезон S7, подготовьте основной отряд: выбирайте Carlie, Murphy или McGregor по составу и подтверждённым условиям пробуждения. Проверьте бонусы, не считая их активными. Единой даты нет."
  ],
  "ar": [
    "استخدم الميثريل لنافورة البركة (إنتاج الماء المقدس)، والماء المقدس لمختبر اللعنات (المقاومة). كلاهما يطور ساحة الحماة (السعة). تتحول الموارد الموسمية المتبقية إلى خبرة المهنة وتزال المباني الموسمية.",
    "تطور خلايا الطاقة مختبر القتال؛ اختر خطة هجوم أو دعم أو جمع مفتوحة تناسب هدفك. تتحول الخلايا المتبقية إلى خبرة المهنة. يأتي حماة الصحراء من الوحدات القتيلة أو الأبواق، ويفتح عددهم المهارات ولا يعودون بعد إرسالهم.",
    "تنتج المدن المحتلة غبار الذهب للترتيب. ابق ضمن نطاق مركز التحالف ضد الديدان الكبيرة؛ الصغيرة تمنع إرسال القوات مؤقتاً (النقل يفقد الجوائز)، والعملاقة تتطلب ألغاماً. تفتح المعابد مهارات التحالف. تحقق من مجموعة الخادم وقواعده.",
    "تفتح المكافآت تدريجياً: Murphy وCarlie وMcGregor يعرض كل منهم خفض ضرر الوحوش 5٪، والتراكم غير مؤكد. المستشفى المحسن يخفض وفيات PvP بنسبة 25٪، والنصب يزيد فرصة الصندوق 1٪ لكل مستوى بحد 5٪. Miaou-lodie يمنح هجوم المومياء 5٪ واستدعاء الحماة وهدايا الإعجاب. تحقق من الملكية والتفعيل قبل الإنفاق.",
    "إذا عرض خادمك مرحلة ما قبل الموسم 7 فجهز فرقتك الأساسية واختر Carlie أو Murphy أو McGregor بحسب التشكيل وشروط الإيقاظ المؤكدة. تحقق من المكافآت دون افتراض تفعيلها. لا يوجد موعد عالمي."
  ],
  "pl": [
    "Mithril rozwija fontannę błogosławieństwa (święta woda), a święta woda laboratorium klątw (odporność). Oba zasoby rozwijają pole obrońców (pojemność). Resztki stają się EXP profesji, budynki sezonowe znikają.",
    "Ogniwa energii rozwijają laboratorium walki; wybierz odblokowany plan ataku, wsparcia lub zbierania. Resztki dają EXP profesji. Obrońcy pustyni pochodzą z poległych jednostek lub rogów, odblokowują zdolności liczebnością i nie wracają po wysłaniu.",
    "Zdobyte miasta produkują złoty pył do rankingu. Trzymaj bazy w zasięgu centrum sojuszu przed dużymi robakami; małe blokują wysyłkę (teleport odbiera nagrody), olbrzymy wymagają min. Świątynie odblokowują zdolności. Sprawdź grupę i zasady serwera.",
    "Premie odblokowują się stopniowo: Murphy, Carlie i McGregor pokazują po −5% obrażeń od potworów; kumulacja niepotwierdzona. Szpital: −25% zgonów PvP; monument: +1% szansy skrzyni na poziom, maks. 5%. Miaou-lodie: +5% ataku mumii, przywołanie i prezenty za polubienia. Sprawdź posiadanie i aktywację przed wydaniem.",
    "Jeśli serwer pokazuje przygotowanie S7, przygotuj główną drużynę: wybierz Carlie, Murphy lub McGregor według składu i potwierdzonych warunków przebudzenia. Sprawdź premie, nie zakładając aktywacji. Brak wspólnej daty."
  ],
  "tr": [
    "Mithril kutsama çeşmesini (kutsal su), kutsal su lanet laboratuvarını (direnç) geliştirir. İkisi koruyucu alanını (kapasite) geliştirir. Artan sezon kaynakları meslek XP'sine dönüşür; binalar kaldırılır.",
    "Güç hücreleri savaş laboratuvarını geliştirir; açılmış saldırı, destek veya toplama planı seç. Artan hücreler meslek XP'sine dönüşür. Çöl koruyucuları ölen birliklerden veya borulardan gelir; sayı yetenek açar, gönderilince dönmezler.",
    "Ele geçirilen şehirler sıralama için altın tozu üretir. Büyük solucanlara karşı ittifak merkezi menzilinde kal; küçükler asker göndermeyi engeller (ışınlanma ödülü kaybettirir), devler mayın gerektirir. Tapınaklar yetenek açar. Sunucu grubunu ve kurallarını kontrol et.",
    "Bonuslar aşamalı açılır: Murphy, Carlie ve McGregor ayrı ayrı %5 canavar hasarı azalması gösterir; birikim doğrulanmadı. Hastane: %25 daha az PvP ölümü; anıt: seviye başına %1 sandık şansı, en fazla %5. Miaou-lodie: %5 mumya saldırısı, çağırma ve beğeni hediyeleri. Harcamadan önce sahiplik ve etkinliği kontrol et.",
    "Sunucun S7 ön sezonunu gösteriyorsa ana ekibi hazırla; diziliş ve doğrulanmış uyanış koşullarına göre Carlie, Murphy veya McGregor seç. Bonusların etkin olduğunu varsayma. Ortak başlangıç tarihi yok."
  ],
  "ko": [
    "미스릴로 축복의 분수(성수 생산), 성수로 저주 연구소(저항)를 강화한다. 두 자원으로 수호자 훈련장(수용량)을 강화한다. 남은 시즌 자원은 직업 경험치로 변환되고 시즌 건물은 철거된다.",
    "에너지 셀로 전투 연구소를 강화하고 해금된 공격·지원·채집 계획을 선택한다. 남은 셀은 직업 경험치가 된다. 사막 수호자는 전사 병력이나 뿔피리에서 얻고 수량에 따라 기술이 해금되며 출전 후 돌아오지 않는다.",
    "점령 도시는 순위에 필요한 금가루를 생산한다. 연맹 센터 범위에 기지를 두면 큰 모래벌레를 막는다. 작은 벌레는 출병을 막고(이동 시 보상 상실), 거대 벌레에는 지뢰가 필요하다. 사원은 연맹 기술을 해금한다. 서버 그룹과 규칙을 확인한다.",
    "보너스는 순차 해금: Murphy, Carlie, McGregor 각각 몬스터 피해 5% 감소 표시, 중첩 미확인. 개선 병원 PvP 사망 25% 감소, 기념비 레벨당 집결 상자 확률 1% 증가(최대 5%). Miaou-lodie 미라 공격 5%, 소환 및 좋아요 선물. 지출 전 보유와 활성화를 확인한다.",
    "서버에 S7 프리시즌이 표시되면 확인된 각성 조건과 편성에 따라 Carlie, Murphy, McGregor 중 주력 영웅을 준비한다. 보너스 활성화를 가정하지 않는다. 공통 시작일은 없다."
  ],
  "vi": [
    "Dùng mithril nâng đài phước lành (nước thiêng), nước thiêng nâng phòng nghiên cứu lời nguyền (kháng). Cả hai nâng bãi hộ vệ (sức chứa). Tài nguyên dư đổi thành EXP nghề; công trình mùa bị tháo dỡ.",
    "Pin năng lượng nâng phòng thí nghiệm chiến đấu; chọn kế hoạch tấn công, hỗ trợ hoặc thu thập đã mở. Pin dư đổi EXP nghề. Hộ vệ sa mạc đến từ lính tử trận hoặc kèn, số lượng mở kỹ năng và không quay lại sau khi xuất quân.",
    "Thành phố chiếm được tạo bụi vàng để xếp hạng. Đặt căn cứ trong phạm vi trung tâm liên minh để chống sâu lớn; sâu nhỏ chặn xuất quân (dịch chuyển mất thưởng), sâu khổng lồ cần mìn. Đền mở kỹ năng liên minh. Kiểm tra nhóm và luật máy chủ.",
    "Buff mở dần: Murphy, Carlie, McGregor mỗi người hiển thị giảm 5% sát thương quái, chưa xác nhận cộng dồn. Bệnh viện nâng cấp giảm 25% tử vong PvP; tượng đài tăng 1% cơ hội rương mỗi cấp, tối đa 5%. Miaou-lodie tăng 5% tấn công xác ướp, triệu hồi và quà lượt thích. Kiểm tra sở hữu và kích hoạt trước khi chi.",
    "Nếu máy chủ hiện tiền mùa 7, chuẩn bị đội chính: chọn Carlie, Murphy hoặc McGregor theo đội hình và điều kiện thức tỉnh đã xác nhận. Không giả định buff đã bật. Không dùng ngày bắt đầu chung."
  ],
  "th": [
    "ใช้มิธริลอัปเกรดน้ำพุพร (ผลิตน้ำศักดิ์สิทธิ์) และใช้น้ำศักดิ์สิทธิ์อัปเกรดแล็บคำสาป (ต้านทาน) ทั้งคู่ใช้เพิ่มความจุสนามผู้พิทักษ์ ทรัพยากรเหลือเปลี่ยนเป็น EXP อาชีพ อาคารฤดูกาลถูกรื้อถอน",
    "เซลล์พลังงานอัปเกรดแล็บต่อสู้ เลือกแผนโจมตี สนับสนุน หรือเก็บทรัพยากรที่ปลดล็อก เซลล์เหลือเปลี่ยนเป็น EXP อาชีพ ผู้พิทักษ์ทะเลทรายมาจากทหารเสียชีวิตหรือแตร จำนวนปลดล็อกทักษะและไม่กลับหลังส่งออก",
    "เมืองที่ยึดได้ผลิตผงทองเพื่อจัดอันดับ อยู่ในรัศมีศูนย์พันธมิตรเพื่อกันหนอนใหญ่ หนอนเล็กขัดขวางการส่งทหาร (ย้ายฐานเสียรางวัล) หนอนยักษ์ต้องใช้ทุ่นระเบิด วิหารปลดล็อกทักษะ ตรวจสอบกลุ่มและกฎเซิร์ฟเวอร์",
    "โบนัสปลดล็อกทีละขั้น Murphy, Carlie และ McGregor แสดงลดความเสียหายจากมอนสเตอร์คนละ 5% ยังไม่ยืนยันการซ้อน โรงพยาบาลลดการตาย PvP 25% อนุสาวรีย์เพิ่มโอกาสหีบ 1% ต่อระดับ สูงสุด 5% Miaou-lodie เพิ่มโจมตีมัมมี่ 5% เรียกผู้พิทักษ์และของขวัญจากไลก์ ตรวจสอบการครอบครองและเปิดใช้ก่อนจ่าย",
    "หากเซิร์ฟเวอร์แสดงช่วงก่อนฤดูกาล 7 ให้เตรียมทีมหลัก เลือก Carlie, Murphy หรือ McGregor ตามทีมและเงื่อนไขปลุกพลังที่ยืนยันแล้ว ตรวจสอบโบนัสโดยไม่สมมุติว่าเปิดใช้ ไม่มีวันเริ่มสากล"
  ],
  "id": [
    "Gunakan mithril untuk air mancur berkah (air suci), air suci untuk lab kutukan (ketahanan). Keduanya meningkatkan lapangan pelindung (kapasitas). Sisa sumber daya menjadi EXP profesi; bangunan musim dibongkar.",
    "Sel daya meningkatkan lab tempur; pilih rencana serangan, dukungan, atau pengumpulan yang terbuka. Sisa sel menjadi EXP profesi. Pelindung gurun berasal dari unit gugur atau tanduk, jumlah membuka keterampilan, dan tidak kembali setelah dikirim.",
    "Kota yang dikuasai menghasilkan debu emas untuk peringkat. Tetap dalam jangkauan pusat aliansi melawan cacing besar; cacing kecil menghalangi pengiriman (teleportasi kehilangan hadiah); raksasa memerlukan ranjau. Kuil membuka keterampilan aliansi. Periksa grup dan aturan server.",
    "Bonus terbuka bertahap: Murphy, Carlie, McGregor masing-masing menampilkan pengurangan kerusakan monster 5%, penumpukan belum dikonfirmasi. Rumah sakit: kematian PvP turun 25%; monumen: peluang peti +1% per level, maks. 5%. Miaou-lodie: serangan mumi +5%, pemanggilan dan hadiah suka. Periksa kepemilikan dan aktivasi sebelum belanja.",
    "Jika server menampilkan pramusim 7, siapkan skuad utama: pilih Carlie, Murphy atau McGregor sesuai formasi dan syarat awakening terkonfirmasi. Jangan anggap bonus sudah aktif. Tidak ada tanggal mulai universal."
  ],
  "uk": [
    "Мітрил покращує фонтан благословення (свята вода), свята вода — лабораторію проклять (опір). Обидва ресурси покращують поле захисників (місткість). Решта перетворюється на досвід професії; сезонні споруди демонтуються.",
    "Енергокомірки покращують бойову лабораторію; оберіть відкритий план атаки, підтримки або збору. Решта дає досвід професії. Захисники пустелі з’являються із загиблих військ або рогів, кількість відкриває навички, після відправлення не повертаються.",
    "Захоплені міста виробляють золотий пил для рейтингу. Тримайте бази в радіусі центру альянсу проти великих червів; малі блокують відправлення (телепорт забирає винагороду), гіганти потребують мін. Храми відкривають навички. Перевірте групу й правила сервера.",
    "Бонуси відкриваються поступово: Murphy, Carlie, McGregor мають по −5% шкоди від монстрів; сумування не підтверджено. Лікарня: −25% смертей PvP; монумент: +1% шансу скрині на рівень, максимум 5%. Miaou-lodie: +5% атаки мумій, виклик і подарунки за вподобання. Перевірте наявність та активацію перед витратами.",
    "Якщо сервер показує передсезон 7, підготуйте основний загін: оберіть Carlie, Murphy або McGregor за складом і підтвердженими вимогами пробудження. Не вважайте бонуси активними. Загальної дати немає."
  ],
  "ro": [
    "Folosește mithril pentru fântâna binecuvântării (apă sacră), apă sacră pentru laboratorul blestemelor (rezistență). Ambele îmbunătățesc câmpul protectorilor (capacitate). Resturile devin EXP profesie; clădirile sezoniere se desființează.",
    "Celulele de energie îmbunătățesc laboratorul de luptă; alege un plan de atac, sprijin sau colectare deblocat. Resturile devin EXP profesie. Protectorii deșertului provin din unități eliminate sau cornuri; numărul deblochează abilități și nu revin după trimitere.",
    "Orașele capturate produc praf de aur pentru clasament. Rămâi în raza centrului alianței împotriva viermilor mari; cei mici blochează trimiterea (teleportul pierde recompense), giganții necesită mine. Templele deblochează abilități. Verifică grupul și regulile serverului.",
    "Bonusurile se deblochează treptat: Murphy, Carlie și McGregor afișează fiecare −5% daune de la monștri; cumulul nu e confirmat. Spital: −25% morți PvP; monument: +1% șansă cufăr pe nivel, max. 5%. Miaou-lodie: +5% atac mumii, invocare și cadouri din aprecieri. Verifică posesia și activarea înainte de cheltuieli.",
    "Dacă serverul arată presezonul 7, pregătește echipa principală: alege Carlie, Murphy sau McGregor după formație și condiții de trezire confirmate. Verifică bonusurile fără a presupune activarea. Nu există dată universală."
  ],
  "el": [
    "Χρησιμοποίησε μιθρίλ για την πηγή ευλογίας (ιερό νερό) και ιερό νερό για το εργαστήριο κατάρας (αντίσταση). Και τα δύο βελτιώνουν το πεδίο προστατών (χωρητικότητα). Τα υπόλοιπα γίνονται EXP επαγγέλματος· τα εποχικά κτίρια αφαιρούνται.",
    "Οι ενεργειακές κυψέλες βελτιώνουν το εργαστήριο μάχης· διάλεξε ξεκλείδωτο σχέδιο επίθεσης, υποστήριξης ή συλλογής. Οι υπόλοιπες γίνονται EXP επαγγέλματος. Οι προστάτες προέρχονται από νεκρές μονάδες ή κέρατα, ξεκλειδώνουν ικανότητες με το πλήθος και δεν επιστρέφουν μετά την αποστολή.",
    "Οι κατειλημμένες πόλεις παράγουν χρυσόσκονη για την κατάταξη. Μείνε εντός του κέντρου συμμαχίας κατά των μεγάλων σκωλήκων· οι μικροί εμποδίζουν αποστολές (τηλεμεταφορά χάνει ανταμοιβές), οι γίγαντες απαιτούν νάρκες. Οι ναοί ξεκλειδώνουν ικανότητες. Έλεγξε ομάδα και κανόνες του διακομιστή.",
    "Τα μπόνους ξεκλειδώνουν σταδιακά: Murphy, Carlie και McGregor δείχνουν από −5% ζημιά τεράτων· σώρευση ανεπιβεβαίωτη. Νοσοκομείο −25% θάνατοι PvP· μνημείο +1% πιθανότητα σεντουκιού ανά επίπεδο, έως 5%. Miaou-lodie +5% επίθεση μούμιας, επίκληση και δώρα από like. Έλεγξε κατοχή και ενεργοποίηση πριν ξοδέψεις.",
    "Αν ο διακομιστής δείχνει προετοιμασία S7, ετοίμασε την κύρια ομάδα: διάλεξε Carlie, Murphy ή McGregor βάσει σύνθεσης και επιβεβαιωμένων απαιτήσεων αφύπνισης. Μην υποθέτεις ενεργά μπόνους. Δεν υπάρχει κοινή ημερομηνία."
  ],
  "cs": [
    "Mithrilem vylepšuj fontánu požehnání (svěcená voda), svěcenou vodou laboratoř kleteb (odolnost). Oba zdroje zlepšují pole ochránců (kapacita). Zbytky se mění na EXP povolání, sezónní budovy se odstraní.",
    "Energetické články vylepšují bojovou laboratoř; vyber odemčený plán útoku, podpory či sběru. Zbytky dávají EXP povolání. Pouštní ochránci vznikají z padlých jednotek nebo rohů; počet odemyká schopnosti, po vyslání se nevracejí.",
    "Dobytá města produkují zlatý prach pro žebříček. Zůstaň v dosahu centra aliance proti velkým červům; malí blokují vysílání (teleport ztrácí odměny), obři vyžadují miny. Chrámy odemykají schopnosti. Ověř skupinu a pravidla serveru.",
    "Bonusy se odemykají postupně: Murphy, Carlie a McGregor ukazují každý −5% poškození od monster, sčítání nepotvrzeno. Nemocnice −25% úmrtí PvP; monument +1% šance truhly za úroveň, max. 5%. Miaou-lodie +5% útok mumií, vyvolání a dárky za lajky. Ověř vlastnictví a aktivaci před výdaji.",
    "Pokud server ukazuje předsezónu 7, připrav hlavní družstvo: vyber Carlie, Murphy nebo McGregor podle sestavy a potvrzených požadavků probuzení. Nepředpokládej aktivní bonusy. Žádné společné datum."
  ],
  "sv": [
    "Använd mithril till välsignelsefontänen (heligt vatten), heligt vatten till förbannelselabbet (motstånd). Båda förbättrar skyddarfältet (kapacitet). Överskott blir yrkes-EXP; säsongsbyggnader rivs.",
    "Energiceller förbättrar stridslabbet; välj en upplåst anfalls-, stöd- eller insamlingsplan. Överskott blir yrkes-EXP. Ökenskyddare kommer från stupade enheter eller horn, antal låser upp färdigheter och de återvänder inte efter utsändning.",
    "Erövrade städer producerar guldstoft för rankning. Stanna inom allianscentrets räckvidd mot stora sandmaskar; små blockerar utsändning (teleport förlorar belöningar), jättar kräver minor. Tempel låser upp alliansfärdigheter. Kontrollera servergrupp och regler.",
    "Bonusar låses upp stegvis: Murphy, Carlie och McGregor visar varsin −5% monsterskada; stapling obekräftad. Sjukhuset −25% PvP-dödsfall; monument +1% kistchans per nivå, max 5%. Miaou-lodie +5% mumieattack, åkallan och gillagåvor. Kontrollera ägande och aktivering före köp.",
    "Om servern visar försäsong 7, förbered huvudgruppen: välj Carlie, Murphy eller McGregor enligt formation och bekräftade uppvakningskrav. Utgå inte från aktiva bonusar. Inget gemensamt startdatum."
  ]
};
ruleRows["en-US"]=ruleRows["en-GB"];
const ruleKeys=["buildings","battle","alliance","boosts","preparation"];
rows["en-US"]=rows["en-GB"];
professions["en-US"]=professions["en-GB"];
export const SEASON7_DOMAIN_COPY=Object.freeze(Object.fromEntries(
  Object.entries(rows).map(([locale,labels])=>{
    const values=[...labels,...professions[locale]];
    if(values.length!==domains.length)throw Error("season7_domain_copy_incomplete");
    if(ruleRows[locale]?.length!==ruleKeys.length)throw Error("season7_rules_copy_incomplete");
    return [locale,Object.freeze({...Object.fromEntries(domains.map((id,index)=>[
      `season7_domain_${id}`,values[index]
    ])),...Object.fromEntries(ruleKeys.map((id,index)=>[`season7_rules_${id}`,ruleRows[locale][index]]))})];
  })
));
// These two words have the same spelling in French and English.
export const SEASON7_DOMAIN_INVARIANTS=Object.freeze({
  fr:["season7_domain_alliance","season7_domain_profession"]
});
