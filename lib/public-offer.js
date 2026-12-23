// Public FREE launch offer (warboost.fr). Shared by the browser and API routes:
// no imports, no Node or DOM dependencies.
//
// Stripe TEST is a tooling surface for explicitly configured test hosts
// (for example checkout-test.warboost.fr). The public launch hosts must never
// render or initiate it, whatever the deployment environment or the API says.
export const PUBLIC_LAUNCH_HOSTS=Object.freeze(["warboost.fr","www.warboost.fr"]);

export function normalizeHost(value){
  const raw=String(value||"").split(",")[0].trim().toLowerCase();
  if(!raw)return "";
  const host=raw.startsWith("[")?raw.slice(0,raw.indexOf("]")+1):raw.replace(/:\d+$/,"");
  return host.replace(/\.$/,"");
}
export function isPublicLaunchHost(value){return PUBLIC_LAUNCH_HOSTS.includes(normalizeHost(value))}

// Which commercial UI the PRO section may render.
// - "native": store builds never sell anything.
// - "test": Stripe TEST tooling, only away from the public launch hosts.
// - "live": real payments, only once the server reports LIVE as ready.
// - "free": everything else — public free access and optional PRO,
//   no purchase button, no TEST wording.
export function commercialSurface({mode,liveReady=false,host="",native=false}={}){
  if(native)return "native";
  if(mode==="test"&&!isPublicLaunchHost(host))return "test";
  if(mode==="live"&&liveReady===true)return "live";
  return "free";
}

const copy=(status,price,note,signedOut,free,active,unavailable,legal,release,access)=>
  Object.freeze({status,price,note,signedOut,free,active,unavailable,legal,release,access});
const EN=(personalised)=>copy("Optional PRO","€4.99 / month, taxes included",
  `Free, unlimited scans. Optional PRO: ${personalised} AI advice, €4.99/month including taxes; automatic monthly renewal, cancel anytime. Payment availability is shown in the app.`,
  "Create a free account or sign in: no invitation or code needed.",
  "Your account has free access: scans, data entry, saving and management according to your permissions.",
  "PRO access active on this account.","PRO payment is unavailable in this context. Check the app for current availability.",
  "Consumer mediation and legal notice","Free access · no invitation","Free access and consent");

export const PUBLIC_OFFER_COPY=Object.freeze({
  fr:copy("PRO en option","4,99 € TTC / mois",
    "Scans gratuits et illimités. PRO optionnel : conseils IA personnalisés à 4,99 € TTC/mois, renouvellement automatique, résiliation à tout moment. La disponibilité du paiement est indiquée dans l’application.",
    "Crée un compte gratuit ou connecte-toi : aucune invitation ni code n’est nécessaire.",
    "Ton compte est en accès gratuit : scans, saisie, sauvegarde et gestion selon tes droits.",
    "Accès PRO actif sur ce compte.","Le paiement PRO n’est pas disponible dans ce contexte. Consulte l’application pour connaître sa disponibilité.",
    "Médiation de la consommation et mentions légales","Accès gratuit · sans invitation","Accès gratuit et consentement"),
  "en-GB":EN("Personalised"),
  "en-US":EN("Personalized"),
  es:copy("PRO opcional","4,99 € / mes, impuestos incluidos",
    "Escaneos gratuitos e ilimitados. PRO opcional: consejos de IA personalizados por 4,99 € al mes, impuestos incluidos; renovación mensual automática y cancelación en cualquier momento. La disponibilidad del pago se indica en la aplicación.",
    "Crea una cuenta gratuita o inicia sesión: no se necesita invitación ni código.",
    "Tu cuenta tiene acceso gratuito: escaneos, introducción de datos, guardado y gestión según tus permisos.",
    "Acceso PRO activo en esta cuenta.","El pago de PRO no está disponible en este contexto. Consulta la aplicación para ver su disponibilidad.",
    "Mediación de consumo y aviso legal","Acceso gratuito · sin invitación","Acceso gratuito y consentimiento"),
  it:copy("PRO opzionale","4,99 € / mese, tasse incluse",
    "Scansioni gratuite e illimitate. PRO è opzionale: consigli IA personalizzati a 4,99 € al mese, tasse incluse; rinnovo mensile automatico, annullabile in qualsiasi momento. La disponibilità del pagamento è indicata nell’app.",
    "Crea un account gratuito o accedi: non servono inviti né codici.",
    "Il tuo account ha accesso gratuito: scansioni, inserimento dati, salvataggio e gestione secondo i tuoi permessi.",
    "Accesso PRO attivo su questo account.","Il pagamento PRO non è disponibile in questo contesto. Consulta l’app per verificarne la disponibilità.",
    "Mediazione dei consumatori e note legali","Accesso gratuito · senza invito","Accesso gratuito e consenso"),
  de:copy("PRO optional","4,99 € / Monat inkl. Steuern",
    "Kostenlose, unbegrenzte Scans. PRO ist optional: personalisierte KI-Beratung für 4,99 € pro Monat inkl. Steuern; automatische monatliche Verlängerung, jederzeit kündbar. Die Zahlungs-Verfügbarkeit wird in der App angezeigt.",
    "Erstelle ein kostenloses Konto oder melde dich an: keine Einladung und kein Code nötig.",
    "Dein Konto hat kostenlosen Zugang: Scans, Dateneingabe, Speichern und Verwaltung gemäß deinen Rechten.",
    "PRO-Zugang auf diesem Konto aktiv.","PRO-Zahlungen sind in diesem Kontext nicht verfügbar. Die aktuelle Verfügbarkeit findest du in der App.",
    "Verbraucherschlichtung und Impressum","Kostenloser Zugang · ohne Einladung","Kostenloser Zugang und Einwilligung"),
  pt:copy("PRO opcional","4,99 € / mês, impostos incluídos",
    "Scans gratuitos e ilimitados. PRO opcional: conselhos de IA personalizados por 4,99 € por mês, impostos incluídos; renovação mensal automática, cancelável a qualquer momento. A disponibilidade do pagamento é indicada na aplicação.",
    "Cria uma conta gratuita ou inicia sessão: não é preciso convite nem código.",
    "A tua conta tem acesso gratuito: análises de capturas, introdução de dados, gravação e gestão de acordo com as tuas permissões.",
    "Acesso PRO ativo nesta conta.","O pagamento PRO não está disponível neste contexto. Consulta a aplicação para verificar a disponibilidade.",
    "Mediação de consumo e aviso legal","Acesso gratuito · sem convite","Acesso gratuito e consentimento"),
  nl:copy("PRO optioneel","€ 4,99 / maand incl. belastingen",
    "Gratis en onbeperkt scannen. PRO is optioneel: persoonlijk AI-advies voor € 4,99 per maand inclusief belastingen; automatische maandelijkse verlenging, op elk moment opzegbaar. De beschikbaarheid van betalingen staat in de app.",
    "Maak een gratis account aan of log in: geen uitnodiging of code nodig.",
    "Je account heeft gratis toegang: scans, gegevensinvoer, opslaan en beheer volgens je rechten.",
    "PRO-toegang actief op dit account.","PRO-betaling is in deze context niet beschikbaar. Bekijk de app voor de actuele beschikbaarheid.",
    "Consumentenbemiddeling en juridische informatie","Gratis toegang · zonder uitnodiging","Gratis toegang en toestemming"),
  zh:copy("PRO 可选","每月 4.99 €（含税）",
    "扫描免费且不限次数。PRO 为可选服务：个性化 AI 建议每月 4.99 欧元（含税），每月自动续费，可随时取消。付款是否可用以应用内显示为准。",
    "创建免费账户或登录：无需邀请或代码。",
    "你的账户为免费访问：扫描、录入、保存及按权限管理。",
    "此账户的 PRO 访问已启用。","当前情境下无法使用 PRO 付款。请在应用中查看最新状态。",
    "消费者调解与法律声明","免费访问 · 无需邀请","免费访问与同意"),
  ja:copy("PROは任意","月額 4.99 €（税込）",
    "スキャンは無料・回数無制限です。任意のPROでは、パーソナライズされたAIアドバイスを月額4.99 €（税込）で利用できます。毎月自動更新され、いつでも解約できます。支払いの利用可否はアプリ内に表示されます。",
    "無料アカウントを作成するかログインしてください。招待やコードは不要です。",
    "このアカウントは無料で利用できます：スキャン、入力、保存、権限に応じた管理。",
    "このアカウントで PRO アクセスが有効です。","この状況ではPROの支払いを利用できません。最新の状況はアプリで確認してください。",
    "消費者調停と法的表示","無料アクセス · 招待不要","無料アクセスと同意"),
  ru:copy("PRO — по желанию","4,99 € / месяц, налоги включены",
    "Сканирование бесплатно и без ограничений. PRO — по желанию: персональные советы ИИ за 4,99 € в месяц с налогами; автоматическое ежемесячное продление, отмена в любое время. Доступность оплаты указана в приложении.",
    "Создайте бесплатный аккаунт или войдите: приглашение и код не нужны.",
    "У вашего аккаунта бесплатный доступ: сканы, ввод данных, сохранение и управление согласно вашим правам.",
    "Доступ PRO активен в этом аккаунте.","Оплата PRO недоступна в этом контексте. Проверьте текущую доступность в приложении.",
    "Потребительская медиация и правовая информация","Бесплатный доступ · без приглашения","Бесплатный доступ и согласие"),
  ar:copy("PRO اختياري","4.99 € شهريًا شاملة الضرائب",
    "عمليات المسح مجانية وغير محدودة. اشتراك PRO اختياري: نصائح ذكاء اصطناعي مخصصة مقابل 4.99 € شهريًا شاملة الضرائب، مع تجديد شهري تلقائي وإمكانية الإلغاء في أي وقت. تظهر إمكانية الدفع في التطبيق.",
    "أنشئ حسابًا مجانيًا أو سجّل الدخول: لا حاجة إلى دعوة أو رمز.",
    "لحسابك وصول مجاني: المسح وإدخال البيانات والحفظ والإدارة وفق صلاحياتك.",
    "وصول PRO مفعّل على هذا الحساب.","الدفع مقابل PRO غير متاح في هذا السياق. تحقّق من الحالة الحالية في التطبيق.",
    "الوساطة الاستهلاكية والإشعار القانوني","وصول مجاني · دون دعوة","الوصول المجاني والموافقة"),
  pl:copy("PRO opcjonalne","4,99 € / miesiąc z podatkami",
    "Skanowanie jest bezpłatne i nielimitowane. PRO jest opcjonalne: spersonalizowane porady AI kosztują 4,99 € miesięcznie z podatkami; subskrypcja odnawia się automatycznie co miesiąc i można ją anulować w dowolnym momencie. Dostępność płatności jest wskazana w aplikacji.",
    "Utwórz darmowe konto lub zaloguj się: zaproszenie ani kod nie są potrzebne.",
    "Twoje konto ma darmowy dostęp: skany, wprowadzanie danych, zapis i zarządzanie zgodnie z uprawnieniami.",
    "Dostęp PRO aktywny na tym koncie.","Płatność PRO jest niedostępna w tym kontekście. Sprawdź aktualną dostępność w aplikacji.",
    "Mediacja konsumencka i nota prawna","Darmowy dostęp · bez zaproszenia","Darmowy dostęp i zgoda"),
  tr:copy("İsteğe bağlı PRO","Aylık 4,99 €, vergiler dahil",
    "Taramalar ücretsiz ve sınırsızdır. İsteğe bağlı PRO, kişiselleştirilmiş yapay zekâ tavsiyeleri için ayda 4,99 € (vergiler dahil) tutarındadır; her ay otomatik yenilenir ve istenildiği zaman iptal edilebilir. Ödeme kullanılabilirliği uygulamada gösterilir.",
    "Ücretsiz hesap oluştur veya giriş yap: davet ya da kod gerekmez.",
    "Hesabının ücretsiz erişimi var: taramalar, veri girişi, kaydetme ve yetkilerine göre yönetim.",
    "Bu hesapta PRO erişimi etkin.","PRO ödemesi bu bağlamda kullanılamıyor. Güncel durumu uygulamadan kontrol et.",
    "Tüketici arabuluculuğu ve yasal bildirim","Ücretsiz erişim · davetsiz","Ücretsiz erişim ve onay"),
  ko:copy("선택형 PRO","월 4.99 € (세금 포함)",
    "스캔은 무료이며 무제한입니다. 선택형 PRO는 맞춤형 AI 조언을 월 €4.99(세금 포함)에 제공합니다. 매월 자동 갱신되며 언제든지 취소할 수 있습니다. 결제 가능 여부는 앱에 표시됩니다.",
    "무료 계정을 만들거나 로그인하세요. 초대나 코드는 필요 없습니다.",
    "이 계정은 무료 이용 중입니다: 스캔, 입력, 저장 및 권한에 따른 관리.",
    "이 계정에서 PRO 이용이 활성화되어 있습니다.","현재 환경에서는 PRO 결제를 이용할 수 없습니다. 앱에서 최신 상태를 확인하세요.",
    "소비자 조정 및 법적 고지","무료 이용 · 초대 불필요","무료 이용 및 동의"),
  vi:copy("PRO tùy chọn","4,99 € / tháng, đã gồm thuế",
    "Quét miễn phí và không giới hạn. PRO tùy chọn: tư vấn AI cá nhân hóa với giá 4,99 € mỗi tháng, đã gồm thuế; tự động gia hạn hằng tháng và có thể hủy bất cứ lúc nào. Tình trạng thanh toán được hiển thị trong ứng dụng.",
    "Tạo tài khoản miễn phí hoặc đăng nhập: không cần lời mời hay mã.",
    "Tài khoản của bạn được truy cập miễn phí: quét, nhập dữ liệu, lưu và quản lý theo quyền của bạn.",
    "Quyền PRO đang hoạt động trên tài khoản này.","Thanh toán PRO không khả dụng trong ngữ cảnh này. Hãy xem ứng dụng để biết trạng thái hiện tại.",
    "Hòa giải người tiêu dùng và thông tin pháp lý","Truy cập miễn phí · không cần lời mời","Truy cập miễn phí và đồng ý"),
  th:copy("PRO เป็นตัวเลือก","4.99 € / เดือน รวมภาษี",
    "สแกนฟรีไม่จำกัด PRO เป็นบริการเสริม: คำแนะนำ AI เฉพาะบุคคลราคา 4.99 € ต่อเดือนรวมภาษี ต่ออายุอัตโนมัติทุกเดือนและยกเลิกได้ทุกเมื่อ สถานะการชำระเงินแสดงในแอป",
    "สร้างบัญชีฟรีหรือเข้าสู่ระบบ ไม่ต้องใช้คำเชิญหรือรหัส",
    "บัญชีของคุณใช้งานฟรี: สแกน กรอกข้อมูล บันทึก และจัดการตามสิทธิ์ของคุณ",
    "บัญชีนี้เปิดใช้ PRO อยู่","ยังไม่สามารถชำระเงิน PRO ในบริบทนี้ได้ โปรดตรวจสอบสถานะล่าสุดในแอป",
    "การไกล่เกลี่ยผู้บริโภคและประกาศทางกฎหมาย","ใช้งานฟรี · ไม่ต้องมีคำเชิญ","การใช้งานฟรีและความยินยอม"),
  id:copy("PRO opsional","4,99 € / bulan, termasuk pajak",
    "Pemindaian gratis dan tanpa batas. PRO opsional: saran AI personal seharga €4,99 per bulan termasuk pajak; diperpanjang otomatis setiap bulan dan dapat dibatalkan kapan saja. Ketersediaan pembayaran ditampilkan di aplikasi.",
    "Buat akun gratis atau masuk: tidak perlu undangan atau kode.",
    "Akunmu memiliki akses gratis: pemindaian, input data, penyimpanan, dan pengelolaan sesuai izinmu.",
    "Akses PRO aktif di akun ini.","Pembayaran PRO tidak tersedia dalam konteks ini. Periksa ketersediaan terbaru di aplikasi.",
    "Mediasi konsumen dan pemberitahuan hukum","Akses gratis · tanpa undangan","Akses gratis dan persetujuan"),
  uk:copy("PRO — за бажанням","4,99 € / місяць, з податками",
    "Сканування безкоштовне й без обмежень. PRO — за бажанням: персональні поради ШІ за 4,99 € на місяць із податками; автоматичне щомісячне поновлення, скасувати можна будь-коли. Доступність оплати показано в застосунку.",
    "Створіть безкоштовний акаунт або увійдіть: запрошення чи код не потрібні.",
    "Ваш акаунт має безкоштовний доступ: скани, введення даних, збереження й керування відповідно до ваших прав.",
    "Доступ PRO активний у цьому акаунті.","Оплата PRO недоступна в цьому контексті. Перевірте актуальну доступність у застосунку.",
    "Споживча медіація та правова інформація","Безкоштовний доступ · без запрошення","Безкоштовний доступ і згода"),
  ro:copy("PRO opțional","4,99 € / lună, taxe incluse",
    "Scanările sunt gratuite și nelimitate. PRO este opțional: sfaturi IA personalizate la 4,99 € pe lună, cu taxe incluse; reînnoire automată lunară, cu anulare oricând. Disponibilitatea plății este indicată în aplicație.",
    "Creează un cont gratuit sau conectează-te: nu este nevoie de invitație sau cod.",
    "Contul tău are acces gratuit: scanări, introducere de date, salvare și gestionare conform drepturilor tale.",
    "Acces PRO activ pe acest cont.","Plata PRO nu este disponibilă în acest context. Verifică disponibilitatea actuală în aplicație.",
    "Medierea consumatorilor și mențiuni legale","Acces gratuit · fără invitație","Acces gratuit și consimțământ"),
  el:copy("Προαιρετικό PRO","4,99 € / μήνα, με φόρους",
    "Οι σαρώσεις είναι δωρεάν και απεριόριστες. Το PRO είναι προαιρετικό: εξατομικευμένες συμβουλές AI με 4,99 € τον μήνα, με φόρους· αυτόματη μηνιαία ανανέωση, ακύρωση οποτεδήποτε. Η διαθεσιμότητα πληρωμής εμφανίζεται στην εφαρμογή.",
    "Δημιούργησε δωρεάν λογαριασμό ή συνδέσου: δεν χρειάζεται πρόσκληση ή κωδικός.",
    "Ο λογαριασμός σου έχει δωρεάν πρόσβαση: σαρώσεις, καταχώριση, αποθήκευση και διαχείριση σύμφωνα με τα δικαιώματά σου.",
    "Η πρόσβαση PRO είναι ενεργή σε αυτόν τον λογαριασμό.","Η πληρωμή PRO δεν είναι διαθέσιμη σε αυτό το πλαίσιο. Δες την τρέχουσα διαθεσιμότητα στην εφαρμογή.",
    "Διαμεσολάβηση καταναλωτών και νομική ενημέρωση","Δωρεάν πρόσβαση · χωρίς πρόσκληση","Δωρεάν πρόσβαση και συναίνεση"),
  cs:copy("PRO volitelné","4,99 € / měsíc vč. daní",
    "Skenování je zdarma a bez omezení. PRO je volitelné: personalizované rady AI za 4,99 € měsíčně včetně daní; automatické měsíční obnovení, zrušení kdykoli. Dostupnost platby je uvedena v aplikaci.",
    "Vytvoř si bezplatný účet nebo se přihlas: pozvánka ani kód nejsou potřeba.",
    "Tvůj účet má bezplatný přístup: skeny, zadávání dat, ukládání a správa podle tvých oprávnění.",
    "Přístup PRO je na tomto účtu aktivní.","Platba PRO není v tomto kontextu dostupná. Aktuální dostupnost najdeš v aplikaci.",
    "Spotřebitelská mediace a právní informace","Bezplatný přístup · bez pozvánky","Bezplatný přístup a souhlas"),
  sv:copy("PRO är valfritt","4,99 € / månad inkl. skatter",
    "Skanningar är gratis och obegränsade. PRO är valfritt: personliga AI-råd för 4,99 € per månad inklusive skatt; automatisk månadsförnyelse, kan sägas upp när som helst. Betalningens tillgänglighet visas i appen.",
    "Skapa ett gratis konto eller logga in: ingen inbjudan eller kod behövs.",
    "Ditt konto har gratis åtkomst: skanningar, datainmatning, sparande och hantering enligt dina behörigheter.",
    "PRO-åtkomst är aktiv på det här kontot.","PRO-betalning är inte tillgänglig i det här sammanhanget. Kontrollera aktuell tillgänglighet i appen.",
    "Konsumentmedling och rättslig information","Gratis åtkomst · ingen inbjudan","Gratis åtkomst och samtycke")
});

export function publicOfferCopy(locale){
  return PUBLIC_OFFER_COPY[locale]||(String(locale||"").startsWith("en")?PUBLIC_OFFER_COPY["en-GB"]:PUBLIC_OFFER_COPY.fr);
}

// Official French legal notice: mediation and mandatory notices stay one tap
// away instead of a full clause inside the account panel.
export const PUBLIC_LEGAL_NOTICE_URL="/legal.html?lang=fr&official=1";
