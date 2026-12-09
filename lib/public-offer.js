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
// - "free": everything else — public free access, PRO announced as coming soon,
//   no purchase button, no TEST wording.
export function commercialSurface({mode,liveReady=false,host="",native=false}={}){
  if(native)return "native";
  if(mode==="test"&&!isPublicLaunchHost(host))return "test";
  if(mode==="live"&&liveReady===true)return "live";
  return "free";
}

const copy=(status,price,note,signedOut,free,active,unavailable,legal,release,access)=>
  Object.freeze({status,price,note,signedOut,free,active,unavailable,legal,release,access});
const EN=(personalised)=>copy("Coming soon","€4.99 / month, taxes included",
  `Free access, no payment. ${personalised} PRO AI analyses will open later; no subscription or payment is possible today.`,
  "Create a free account or sign in: no invitation or code needed.",
  "Your account has free access: scans, data entry, saving and management according to your permissions.",
  "PRO access active on this account.","The PRO subscription is not open yet. No payment is possible.",
  "Consumer mediation and legal notice","Free access · no invitation","Free access and consent");

export const PUBLIC_OFFER_COPY=Object.freeze({
  fr:copy("Prochainement disponible","4,99 € TTC / mois",
    "Accès gratuit sans paiement. Les analyses IA personnalisées PRO ouvriront plus tard ; aucun abonnement ni paiement n’est possible aujourd’hui.",
    "Crée un compte gratuit ou connecte-toi : aucune invitation ni code n’est nécessaire.",
    "Ton compte est en accès gratuit : scans, saisie, sauvegarde et gestion selon tes droits.",
    "Accès PRO actif sur ce compte.","L’abonnement PRO n’est pas encore ouvert. Aucun paiement n’est possible.",
    "Médiation de la consommation et mentions légales","Accès gratuit · sans invitation","Accès gratuit et consentement"),
  "en-GB":EN("Personalised"),
  "en-US":EN("Personalized"),
  es:copy("Próximamente","4,99 € / mes, impuestos incluidos",
    "Acceso gratuito sin pago. Los análisis de IA personalizados PRO llegarán más adelante; hoy no es posible ninguna suscripción ni pago.",
    "Crea una cuenta gratuita o inicia sesión: no se necesita invitación ni código.",
    "Tu cuenta tiene acceso gratuito: escaneos, introducción de datos, guardado y gestión según tus permisos.",
    "Acceso PRO activo en esta cuenta.","La suscripción PRO aún no está abierta. No es posible ningún pago.",
    "Mediación de consumo y aviso legal","Acceso gratuito · sin invitación","Acceso gratuito y consentimiento"),
  it:copy("Prossimamente disponibile","4,99 € / mese, tasse incluse",
    "Accesso gratuito senza pagamento. Le analisi IA personalizzate PRO arriveranno più avanti; oggi non è possibile alcun abbonamento né pagamento.",
    "Crea un account gratuito o accedi: non servono inviti né codici.",
    "Il tuo account ha accesso gratuito: scansioni, inserimento dati, salvataggio e gestione secondo i tuoi permessi.",
    "Accesso PRO attivo su questo account.","L’abbonamento PRO non è ancora aperto. Nessun pagamento è possibile.",
    "Mediazione dei consumatori e note legali","Accesso gratuito · senza invito","Accesso gratuito e consenso"),
  de:copy("Demnächst verfügbar","4,99 € / Monat inkl. Steuern",
    "Kostenloser Zugang ohne Zahlung. Personalisierte PRO-KI-Analysen folgen später; heute ist weder ein Abonnement noch eine Zahlung möglich.",
    "Erstelle ein kostenloses Konto oder melde dich an: keine Einladung und kein Code nötig.",
    "Dein Konto hat kostenlosen Zugang: Scans, Dateneingabe, Speichern und Verwaltung gemäß deinen Rechten.",
    "PRO-Zugang auf diesem Konto aktiv.","Das PRO-Abonnement ist noch nicht geöffnet. Es ist keine Zahlung möglich.",
    "Verbraucherschlichtung und Impressum","Kostenloser Zugang · ohne Einladung","Kostenloser Zugang und Einwilligung"),
  pt:copy("Disponível em breve","4,99 € / mês, impostos incluídos",
    "Acesso gratuito sem pagamento. As análises de IA personalizadas PRO chegarão mais tarde; hoje não é possível qualquer subscrição nem pagamento.",
    "Cria uma conta gratuita ou inicia sessão: não é preciso convite nem código.",
    "A tua conta tem acesso gratuito: análises de capturas, introdução de dados, gravação e gestão de acordo com as tuas permissões.",
    "Acesso PRO ativo nesta conta.","A subscrição PRO ainda não está aberta. Nenhum pagamento é possível.",
    "Mediação de consumo e aviso legal","Acesso gratuito · sem convite","Acesso gratuito e consentimento"),
  nl:copy("Binnenkort beschikbaar","€ 4,99 / maand incl. belastingen",
    "Gratis toegang zonder betaling. Gepersonaliseerde PRO-AI-analyses volgen later; vandaag is geen abonnement of betaling mogelijk.",
    "Maak een gratis account aan of log in: geen uitnodiging of code nodig.",
    "Je account heeft gratis toegang: scans, gegevensinvoer, opslaan en beheer volgens je rechten.",
    "PRO-toegang actief op dit account.","Het PRO-abonnement is nog niet geopend. Er is geen betaling mogelijk.",
    "Consumentenbemiddeling en juridische informatie","Gratis toegang · zonder uitnodiging","Gratis toegang en toestemming"),
  zh:copy("即将推出","每月 4.99 €（含税）",
    "免费访问，无需付款。个性化 PRO AI 分析将在稍后开放；目前无法订阅或付款。",
    "创建免费账户或登录：无需邀请或代码。",
    "你的账户为免费访问：扫描、录入、保存及按权限管理。",
    "此账户的 PRO 访问已启用。","PRO 订阅尚未开放，目前无法付款。",
    "消费者调解与法律声明","免费访问 · 无需邀请","免费访问与同意"),
  ja:copy("近日提供予定","月額 4.99 €（税込）",
    "無料で利用でき、支払いは不要です。パーソナライズされた PRO AI 分析は後日提供予定で、現在は購読も支払いもできません。",
    "無料アカウントを作成するかログインしてください。招待やコードは不要です。",
    "このアカウントは無料で利用できます：スキャン、入力、保存、権限に応じた管理。",
    "このアカウントで PRO アクセスが有効です。","PRO 購読はまだ開始されていません。支払いはできません。",
    "消費者調停と法的表示","無料アクセス · 招待不要","無料アクセスと同意"),
  ru:copy("Скоро будет доступно","4,99 € / месяц, налоги включены",
    "Бесплатный доступ без оплаты. Персональные ИИ-анализы PRO появятся позже; сегодня подписка и оплата невозможны.",
    "Создайте бесплатный аккаунт или войдите: приглашение и код не нужны.",
    "У вашего аккаунта бесплатный доступ: сканы, ввод данных, сохранение и управление согласно вашим правам.",
    "Доступ PRO активен в этом аккаунте.","Подписка PRO ещё не открыта. Оплата невозможна.",
    "Потребительская медиация и правовая информация","Бесплатный доступ · без приглашения","Бесплатный доступ и согласие"),
  ar:copy("متاح قريبًا","4.99 € شهريًا شاملة الضرائب",
    "وصول مجاني دون دفع. ستتوفر تحليلات PRO المخصصة بالذكاء الاصطناعي لاحقًا؛ لا يمكن الاشتراك أو الدفع اليوم.",
    "أنشئ حسابًا مجانيًا أو سجّل الدخول: لا حاجة إلى دعوة أو رمز.",
    "لحسابك وصول مجاني: المسح وإدخال البيانات والحفظ والإدارة وفق صلاحياتك.",
    "وصول PRO مفعّل على هذا الحساب.","اشتراك PRO غير مفتوح بعد. لا يمكن إجراء أي دفع.",
    "الوساطة الاستهلاكية والإشعار القانوني","وصول مجاني · دون دعوة","الوصول المجاني والموافقة"),
  pl:copy("Wkrótce dostępne","4,99 € / miesiąc z podatkami",
    "Darmowy dostęp bez płatności. Spersonalizowane analizy AI PRO pojawią się później; dziś nie można wykupić subskrypcji ani zapłacić.",
    "Utwórz darmowe konto lub zaloguj się: zaproszenie ani kod nie są potrzebne.",
    "Twoje konto ma darmowy dostęp: skany, wprowadzanie danych, zapis i zarządzanie zgodnie z uprawnieniami.",
    "Dostęp PRO aktywny na tym koncie.","Subskrypcja PRO nie jest jeszcze otwarta. Płatność nie jest możliwa.",
    "Mediacja konsumencka i nota prawna","Darmowy dostęp · bez zaproszenia","Darmowy dostęp i zgoda"),
  tr:copy("Yakında","Aylık 4,99 €, vergiler dahil",
    "Ödemesiz ücretsiz erişim. Kişiselleştirilmiş PRO yapay zekâ analizleri daha sonra açılacak; bugün abonelik veya ödeme mümkün değil.",
    "Ücretsiz hesap oluştur veya giriş yap: davet ya da kod gerekmez.",
    "Hesabının ücretsiz erişimi var: taramalar, veri girişi, kaydetme ve yetkilerine göre yönetim.",
    "Bu hesapta PRO erişimi etkin.","PRO aboneliği henüz açık değil. Ödeme yapılamaz.",
    "Tüketici arabuluculuğu ve yasal bildirim","Ücretsiz erişim · davetsiz","Ücretsiz erişim ve onay"),
  ko:copy("출시 예정","월 4.99 € (세금 포함)",
    "결제 없이 무료로 이용할 수 있습니다. 맞춤형 PRO AI 분석은 나중에 제공되며, 현재는 구독이나 결제가 불가능합니다.",
    "무료 계정을 만들거나 로그인하세요. 초대나 코드는 필요 없습니다.",
    "이 계정은 무료 이용 중입니다: 스캔, 입력, 저장 및 권한에 따른 관리.",
    "이 계정에서 PRO 이용이 활성화되어 있습니다.","PRO 구독은 아직 열리지 않았습니다. 결제할 수 없습니다.",
    "소비자 조정 및 법적 고지","무료 이용 · 초대 불필요","무료 이용 및 동의"),
  vi:copy("Sắp ra mắt","4,99 € / tháng, đã gồm thuế",
    "Truy cập miễn phí, không cần thanh toán. Phân tích AI cá nhân hóa PRO sẽ mở sau; hiện chưa thể đăng ký hay thanh toán.",
    "Tạo tài khoản miễn phí hoặc đăng nhập: không cần lời mời hay mã.",
    "Tài khoản của bạn được truy cập miễn phí: quét, nhập dữ liệu, lưu và quản lý theo quyền của bạn.",
    "Quyền PRO đang hoạt động trên tài khoản này.","Gói PRO chưa mở. Không thể thanh toán.",
    "Hòa giải người tiêu dùng và thông tin pháp lý","Truy cập miễn phí · không cần lời mời","Truy cập miễn phí và đồng ý"),
  th:copy("เร็ว ๆ นี้","4.99 € / เดือน รวมภาษี",
    "ใช้งานฟรีโดยไม่ต้องชำระเงิน การวิเคราะห์ AI แบบเฉพาะบุคคลของ PRO จะเปิดในภายหลัง ขณะนี้ยังไม่สามารถสมัครหรือชำระเงินได้",
    "สร้างบัญชีฟรีหรือเข้าสู่ระบบ ไม่ต้องใช้คำเชิญหรือรหัส",
    "บัญชีของคุณใช้งานฟรี: สแกน กรอกข้อมูล บันทึก และจัดการตามสิทธิ์ของคุณ",
    "บัญชีนี้เปิดใช้ PRO อยู่","ยังไม่เปิดการสมัคร PRO ไม่สามารถชำระเงินได้",
    "การไกล่เกลี่ยผู้บริโภคและประกาศทางกฎหมาย","ใช้งานฟรี · ไม่ต้องมีคำเชิญ","การใช้งานฟรีและความยินยอม"),
  id:copy("Segera hadir","4,99 € / bulan, termasuk pajak",
    "Akses gratis tanpa pembayaran. Analisis AI PRO yang dipersonalisasi akan dibuka nanti; saat ini langganan atau pembayaran belum dapat dilakukan.",
    "Buat akun gratis atau masuk: tidak perlu undangan atau kode.",
    "Akunmu memiliki akses gratis: pemindaian, input data, penyimpanan, dan pengelolaan sesuai izinmu.",
    "Akses PRO aktif di akun ini.","Langganan PRO belum dibuka. Pembayaran tidak dapat dilakukan.",
    "Mediasi konsumen dan pemberitahuan hukum","Akses gratis · tanpa undangan","Akses gratis dan persetujuan"),
  uk:copy("Незабаром","4,99 € / місяць, з податками",
    "Безкоштовний доступ без оплати. Персоналізовані ШІ-аналізи PRO з’являться пізніше; сьогодні підписка й оплата неможливі.",
    "Створіть безкоштовний акаунт або увійдіть: запрошення чи код не потрібні.",
    "Ваш акаунт має безкоштовний доступ: скани, введення даних, збереження й керування відповідно до ваших прав.",
    "Доступ PRO активний у цьому акаунті.","Підписка PRO ще не відкрита. Оплата неможлива.",
    "Споживча медіація та правова інформація","Безкоштовний доступ · без запрошення","Безкоштовний доступ і згода"),
  ro:copy("Disponibil în curând","4,99 € / lună, taxe incluse",
    "Acces gratuit, fără plată. Analizele IA personalizate PRO vor fi disponibile mai târziu; astăzi nu este posibil niciun abonament sau plată.",
    "Creează un cont gratuit sau conectează-te: nu este nevoie de invitație sau cod.",
    "Contul tău are acces gratuit: scanări, introducere de date, salvare și gestionare conform drepturilor tale.",
    "Acces PRO activ pe acest cont.","Abonamentul PRO nu este încă deschis. Nu este posibilă nicio plată.",
    "Medierea consumatorilor și mențiuni legale","Acces gratuit · fără invitație","Acces gratuit și consimțământ"),
  el:copy("Σύντομα διαθέσιμο","4,99 € / μήνα, με φόρους",
    "Δωρεάν πρόσβαση χωρίς πληρωμή. Οι εξατομικευμένες αναλύσεις AI του PRO θα ανοίξουν αργότερα· σήμερα δεν είναι δυνατή συνδρομή ή πληρωμή.",
    "Δημιούργησε δωρεάν λογαριασμό ή συνδέσου: δεν χρειάζεται πρόσκληση ή κωδικός.",
    "Ο λογαριασμός σου έχει δωρεάν πρόσβαση: σαρώσεις, καταχώριση, αποθήκευση και διαχείριση σύμφωνα με τα δικαιώματά σου.",
    "Η πρόσβαση PRO είναι ενεργή σε αυτόν τον λογαριασμό.","Η συνδρομή PRO δεν έχει ανοίξει ακόμη. Δεν είναι δυνατή καμία πληρωμή.",
    "Διαμεσολάβηση καταναλωτών και νομική ενημέρωση","Δωρεάν πρόσβαση · χωρίς πρόσκληση","Δωρεάν πρόσβαση και συναίνεση"),
  cs:copy("Již brzy","4,99 € / měsíc vč. daní",
    "Bezplatný přístup bez platby. Personalizované AI analýzy PRO budou spuštěny později; dnes není možné předplatné ani platba.",
    "Vytvoř si bezplatný účet nebo se přihlas: pozvánka ani kód nejsou potřeba.",
    "Tvůj účet má bezplatný přístup: skeny, zadávání dat, ukládání a správa podle tvých oprávnění.",
    "Přístup PRO je na tomto účtu aktivní.","Předplatné PRO zatím není otevřené. Platba není možná.",
    "Spotřebitelská mediace a právní informace","Bezplatný přístup · bez pozvánky","Bezplatný přístup a souhlas"),
  sv:copy("Kommer snart","4,99 € / månad inkl. skatter",
    "Gratis åtkomst utan betalning. Personliga PRO-AI-analyser öppnar senare; i dag går det inte att teckna abonnemang eller betala.",
    "Skapa ett gratis konto eller logga in: ingen inbjudan eller kod behövs.",
    "Ditt konto har gratis åtkomst: skanningar, datainmatning, sparande och hantering enligt dina behörigheter.",
    "PRO-åtkomst är aktiv på det här kontot.","PRO-abonnemanget är inte öppet än. Ingen betalning är möjlig.",
    "Konsumentmedling och rättslig information","Gratis åtkomst · ingen inbjudan","Gratis åtkomst och samtycke")
});

export function publicOfferCopy(locale){
  return PUBLIC_OFFER_COPY[locale]||(String(locale||"").startsWith("en")?PUBLIC_OFFER_COPY["en-GB"]:PUBLIC_OFFER_COPY.fr);
}

// Official French legal notice: mediation and mandatory notices stay one tap
// away instead of a full clause inside the account panel.
export const PUBLIC_LEGAL_NOTICE_URL="/legal.html?lang=fr&official=1";
