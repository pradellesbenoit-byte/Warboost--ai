// Presentation only: the server supplies Stripe Managed Payments tax-covered
// markets; the selected value is a prefilter, not a Checkout country lock.
export const BILLING_COUNTRY_COPY = {
  fr: ["Pays disponibles pour cet essai TEST", "Ce pays n’est qu’un préfiltre. Stripe Checkout collecte l’adresse finale et peut permettre de la modifier. LIVE reste bloqué tant que le pays couvert ne peut pas être imposé avant paiement."],
  "en-GB": ["Countries available for this TEST", "This country is only a prefilter. Stripe Checkout collects the final address and may let the buyer change it. LIVE stays blocked until the covered country can be enforced before payment."],
  "en-US": ["Countries available for this TEST", "This country is only a prefilter. Stripe Checkout collects the final address and may let the buyer change it. LIVE stays blocked until the covered country can be enforced before payment."],
  es: ["Países disponibles para esta prueba TEST", "Este país es solo un filtro previo. Stripe Checkout recopila la dirección final y puede permitir cambiarla. LIVE seguirá bloqueado hasta poder imponer el país cubierto antes del pago."],
  it: ["Paesi disponibili per questa prova TEST", "Questo paese è solo un filtro preliminare. Stripe Checkout raccoglie l’indirizzo finale e può consentire di modificarlo. LIVE resta bloccato finché non si può imporre il paese coperto prima del pagamento."],
  de: ["Verfügbare Länder für diesen TEST", "Dieses Land ist nur ein Vorfilter. Stripe Checkout erfasst die endgültige Adresse und kann Änderungen zulassen. LIVE bleibt gesperrt, bis das abgedeckte Land vor der Zahlung erzwungen werden kann."],
  pt: ["Países disponíveis para este ensaio TEST", "Este país é apenas um filtro prévio. O Stripe Checkout recolhe a morada final e pode permitir alterá-la. LIVE permanece bloqueado até ser possível impor o país abrangido antes do pagamento."],
  nl: ["Beschikbare landen voor deze TEST", "Dit land is alleen een voorfilter. Stripe Checkout verzamelt het definitieve adres en kan wijziging toestaan. LIVE blijft geblokkeerd totdat het gedekte land vóór betaling kan worden afgedwongen."],
  zh: ["本次 TEST 可选国家", "此国家仅为预筛选。Stripe Checkout 会收集最终账单地址，且可能允许买家更改。只有能在付款前强制限定受支持国家后，才会解除 LIVE 阻止。"],
  ja: ["この TEST で選択できる国", "この国は事前フィルターにすぎません。Stripe Checkout は最終請求先住所を収集し、変更を許可する場合があります。支払い前に対象国を強制できるまで LIVE は停止されます。"],
  ru: ["Страны, доступные для этого TEST", "Эта страна — только предварительный фильтр. Stripe Checkout собирает окончательный адрес и может разрешить его изменить. LIVE заблокирован, пока нельзя ограничить поддерживаемую страну до оплаты."],
  ar: ["البلدان المتاحة لهذا الاختبار TEST", "هذا البلد مجرد فلتر أولي. يجمع Stripe Checkout العنوان النهائي وقد يسمح بتغييره. يظل LIVE محظورًا حتى يمكن فرض البلد المشمول قبل الدفع."],
  pl: ["Kraje dostępne w tym teście TEST", "Ten kraj jest tylko filtrem wstępnym. Stripe Checkout zbiera końcowy adres i może pozwolić na jego zmianę. LIVE pozostaje zablokowane, dopóki kraju objętego obsługą nie można wymusić przed płatnością."],
  tr: ["Bu TEST için kullanılabilen ülkeler", "Bu ülke yalnızca ön filtredir. Stripe Checkout son adresi toplar ve alıcının değiştirmesine izin verebilir. Ödeme öncesinde kapsanan ülke zorunlu kılınana kadar LIVE kapalı kalır."],
  ko: ["이 TEST에서 선택 가능한 국가", "이 국가는 사전 필터일 뿐입니다. Stripe Checkout은 최종 청구 주소를 수집하며 구매자가 변경할 수 있습니다. 결제 전에 지원 국가를 강제할 수 있을 때까지 LIVE는 차단됩니다."],
  vi: ["Các quốc gia có sẵn cho lần TEST này", "Quốc gia này chỉ là bộ lọc sơ bộ. Stripe Checkout thu thập địa chỉ cuối cùng và có thể cho phép người mua thay đổi. LIVE vẫn bị chặn cho đến khi có thể bắt buộc quốc gia được hỗ trợ trước khi thanh toán."],
  th: ["ประเทศที่ใช้ได้สำหรับ TEST นี้", "ประเทศนี้เป็นเพียงตัวกรองเบื้องต้น Stripe Checkout จะเก็บที่อยู่เรียกเก็บเงินจริงและอาจอนุญาตให้ผู้ซื้อเปลี่ยนได้ LIVE จะถูกระงับจนกว่าจะบังคับใช้ประเทศที่รองรับก่อนชำระเงินได้"],
  id: ["Negara yang tersedia untuk TEST ini", "Negara ini hanya filter awal. Stripe Checkout mengumpulkan alamat akhir dan mungkin mengizinkan pembeli mengubahnya. LIVE tetap diblokir sampai negara yang tercakup dapat diwajibkan sebelum pembayaran."],
  uk: ["Країни, доступні для цього TEST", "Ця країна є лише попереднім фільтром. Stripe Checkout збирає остаточну адресу та може дозволити її змінити. LIVE заблоковано, доки підтримувану країну не можна буде вимагати до оплати."],
  ro: ["Țări disponibile pentru acest TEST", "Această țară este doar un filtru preliminar. Stripe Checkout colectează adresa finală și poate permite modificarea ei. LIVE rămâne blocat până când țara acoperită poate fi impusă înainte de plată."],
  el: ["Διαθέσιμες χώρες για αυτό το TEST", "Αυτή η χώρα είναι μόνο ένα προκαταρκτικό φίλτρο. Το Stripe Checkout συλλέγει την τελική διεύθυνση και μπορεί να επιτρέψει την αλλαγή της. Το LIVE παραμένει αποκλεισμένο μέχρι να επιβάλλεται η καλυπτόμενη χώρα πριν από την πληρωμή."],
  cs: ["Země dostupné pro tento TEST", "Tato země je pouze předběžný filtr. Stripe Checkout shromažďuje konečnou adresu a může povolit její změnu. LIVE zůstane blokováno, dokud nebude možné vyžadovat podporovanou zemi před platbou."],
  sv: ["Tillgängliga länder för detta TEST", "Detta land är bara ett förfilter. Stripe Checkout samlar in den slutliga adressen och kan låta köparen ändra den. LIVE förblir blockerat tills det täckta landet kan krävas före betalning."]
};

export function billingCountryOptions(allowed, locale = "fr-FR") {
  let names, collator;
  try {
    names = new Intl.DisplayNames([locale], { type: "region", fallback: "code" });
    collator = new Intl.Collator(locale);
  } catch {
    // Do not invent a name or a country when a browser lacks Intl.DisplayNames.
  }
  return [...new Set(Array.isArray(allowed) ? allowed : [])]
    .filter(code => typeof code === "string" && /^[A-Z]{2}$/.test(code))
    .map(value => ({ value, label: names?.of(value) || value }))
    .sort((a, b) => collator ? collator.compare(a.label, b.label) : a.label.localeCompare(b.label));
}
