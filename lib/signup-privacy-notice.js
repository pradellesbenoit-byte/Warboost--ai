// Information shown next to the sign-in / sign-up form (GDPR art. 13).
// Presentation only: it grants no consent, permission or access.
export const SIGNUP_PRIVACY_NOTICE=Object.freeze({
  fr:["Ton e-mail et les données de jeu que tu saisis sont traités par Benoit Pradelles EI (WarBoost) pour fournir le service. Détails, droits et contact :","Politique de confidentialité","Mentions légales"],
  "en-GB":["Your email and the game data you enter are processed by Benoit Pradelles EI (WarBoost) to provide the service. Details, your rights and contact:","Privacy policy","Legal notice"],
  "en-US":["Your email and the game data you enter are processed by Benoit Pradelles EI (WarBoost) to provide the service. Details, your rights and contact:","Privacy policy","Legal notice"],
  es:["Tu correo y los datos de juego que introduces los trata Benoit Pradelles EI (WarBoost) para prestar el servicio. Detalles, derechos y contacto:","Política de privacidad","Aviso legal"],
  it:["La tua e-mail e i dati di gioco che inserisci sono trattati da Benoit Pradelles EI (WarBoost) per fornire il servizio. Dettagli, diritti e contatti:","Informativa sulla privacy","Note legali"],
  de:["Deine E-Mail und die von dir eingegebenen Spieldaten werden von Benoit Pradelles EI (WarBoost) zur Bereitstellung des Dienstes verarbeitet. Details, Rechte und Kontakt:","Datenschutzerklärung","Impressum"],
  pt:["O teu e-mail e os dados de jogo que introduzes são tratados por Benoit Pradelles EI (WarBoost) para prestar o serviço. Detalhes, direitos e contacto:","Política de privacidade","Aviso legal"],
  nl:["Je e-mail en de spelgegevens die je invoert worden door Benoit Pradelles EI (WarBoost) verwerkt om de dienst te leveren. Details, rechten en contact:","Privacybeleid","Juridische informatie"],
  zh:["你的电子邮箱和你输入的游戏数据由 Benoit Pradelles EI（WarBoost）处理，用于提供服务。详情、你的权利和联系方式：","隐私政策","法律声明"],
  ja:["メールアドレスと入力したゲームデータは、サービス提供のために Benoit Pradelles EI（WarBoost）が処理します。詳細、権利、連絡先：","プライバシーポリシー","法的表示"],
  ru:["Ваш e-mail и введённые игровые данные обрабатывает Benoit Pradelles EI (WarBoost) для предоставления сервиса. Подробности, права и контакты:","Политика конфиденциальности","Правовая информация"],
  ar:["تتم معالجة بريدك الإلكتروني وبيانات اللعب التي تُدخلها من قِبل Benoit Pradelles EI (WarBoost) لتقديم الخدمة. التفاصيل وحقوقك وجهة الاتصال:","سياسة الخصوصية","الإشعارات القانونية"],
  pl:["Twój e-mail i wprowadzane dane gry są przetwarzane przez Benoit Pradelles EI (WarBoost) w celu świadczenia usługi. Szczegóły, prawa i kontakt:","Polityka prywatności","Nota prawna"],
  tr:["E-postan ve girdiğin oyun verileri, hizmeti sunmak için Benoit Pradelles EI (WarBoost) tarafından işlenir. Ayrıntılar, hakların ve iletişim:","Gizlilik politikası","Yasal bildirim"],
  ko:["이메일과 입력한 게임 데이터는 서비스 제공을 위해 Benoit Pradelles EI(WarBoost)가 처리합니다. 자세한 내용, 권리 및 연락처:","개인정보 처리방침","법적 고지"],
  vi:["Email và dữ liệu trò chơi bạn nhập được Benoit Pradelles EI (WarBoost) xử lý để cung cấp dịch vụ. Chi tiết, quyền của bạn và liên hệ:","Chính sách quyền riêng tư","Thông tin pháp lý"],
  th:["อีเมลและข้อมูลเกมที่คุณป้อนจะได้รับการประมวลผลโดย Benoit Pradelles EI (WarBoost) เพื่อให้บริการ รายละเอียด สิทธิ์ของคุณ และช่องทางติดต่อ:","นโยบายความเป็นส่วนตัว","ประกาศทางกฎหมาย"],
  id:["Email dan data game yang kamu masukkan diproses oleh Benoit Pradelles EI (WarBoost) untuk menyediakan layanan. Detail, hak, dan kontak:","Kebijakan privasi","Informasi hukum"],
  uk:["Твій e-mail та введені ігрові дані обробляє Benoit Pradelles EI (WarBoost) для надання сервісу. Подробиці, права та контакти:","Політика конфіденційності","Правова інформація"],
  ro:["E-mailul tău și datele de joc pe care le introduci sunt prelucrate de Benoit Pradelles EI (WarBoost) pentru furnizarea serviciului. Detalii, drepturi și contact:","Politica de confidențialitate","Mențiuni legale"],
  el:["Το e-mail σου και τα δεδομένα παιχνιδιού που εισάγεις επεξεργάζονται από τον Benoit Pradelles EI (WarBoost) για την παροχή της υπηρεσίας. Λεπτομέρειες, δικαιώματα και επικοινωνία:","Πολιτική απορρήτου","Νομικές πληροφορίες"],
  cs:["Tvůj e-mail a zadaná herní data zpracovává Benoit Pradelles EI (WarBoost) za účelem poskytování služby. Podrobnosti, práva a kontakt:","Zásady ochrany soukromí","Právní informace"],
  sv:["Din e-post och de speldata du anger behandlas av Benoit Pradelles EI (WarBoost) för att tillhandahålla tjänsten. Detaljer, dina rättigheter och kontakt:","Integritetspolicy","Juridisk information"]
});
export function signupPrivacyCopy(locale){
  const copy=SIGNUP_PRIVACY_NOTICE[locale];
  if(!copy)throw new RangeError(`signup privacy notice unavailable: ${locale}`);
  return copy;
}
// Fills every [data-signup-privacy] element, including the auth form that the
// app clones from a template after start-up, and follows language changes.
export function mountSignupPrivacyNotice({doc,getLocale,Observer=globalThis.MutationObserver}){
  const render=()=>{
    let locale=getLocale();if(!SIGNUP_PRIVACY_NOTICE[locale])locale="fr";
    const [text,privacy,legal]=signupPrivacyCopy(locale);
    for(const box of doc.querySelectorAll("[data-signup-privacy]")){
      if(box.dataset.renderedLocale===locale)continue;
      const span=doc.createElement("span");span.textContent=text+" ";
      const a=doc.createElement("a");a.href="/privacy.html";a.textContent=privacy;
      const b=doc.createElement("a");b.href="/legal.html";b.textContent=legal;
      box.replaceChildren(span,a,doc.createTextNode(" · "),b);
      box.lang=locale;box.dir=locale==="ar"?"rtl":"ltr";box.dataset.renderedLocale=locale;
    }
  };
  render();
  const observer=Observer?new Observer(render):null;
  observer?.observe(doc.documentElement,{attributes:true,attributeFilter:["lang"],childList:true,subtree:true});
  return ()=>observer?.disconnect();
}
