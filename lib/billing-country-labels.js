// Presentation only: this module never adds to the server-approved country list.
export const BILLING_COUNTRY_COPY = {
  fr: ["Pays disponibles pour cet essai TEST", "Pays de facturation déclaré uniquement. Stripe vérifie séparément les informations de paiement ; ce choix ne valide pas à lui seul le pays ni la taxe."],
  "en-GB": ["Countries available for this TEST", "Declared billing country only. Stripe checks payment information separately; this choice alone does not verify the country or tax."],
  "en-US": ["Countries available for this TEST", "Declared billing country only. Stripe checks payment information separately; this choice alone does not verify the country or tax."],
  es: ["Países disponibles para esta prueba TEST", "Solo es el país de facturación declarado. Stripe comprueba los datos de pago por separado; esta selección no valida por sí sola el país ni los impuestos."],
  it: ["Paesi disponibili per questa prova TEST", "È solo il paese di fatturazione dichiarato. Stripe verifica separatamente i dati di pagamento; questa scelta da sola non convalida il paese né le imposte."],
  de: ["Verfügbare Länder für diesen TEST", "Dies ist nur das angegebene Rechnungsland. Stripe prüft Zahlungsdaten separat; die Auswahl allein bestätigt weder Land noch Steuer."],
  pt: ["Países disponíveis para este ensaio TEST", "É apenas o país de faturação declarado. A Stripe verifica os dados de pagamento separadamente; esta escolha não valida, por si só, o país nem os impostos."],
  nl: ["Beschikbare landen voor deze TEST", "Dit is alleen het opgegeven factuurland. Stripe controleert betaalgegevens afzonderlijk; deze keuze alleen bevestigt het land of de belasting niet."],
  zh: ["本次 TEST 可选国家", "这只是声明的账单国家。Stripe 会另行核验付款信息；仅凭此选择不能确认国家或税务。"],
  ja: ["この TEST で選択できる国", "申告された請求先の国です。Stripe は決済情報を別途確認します。この選択だけでは国や税務の確認にはなりません。"],
  ru: ["Страны, доступные для этого TEST", "Это только заявленная страна выставления счёта. Stripe отдельно проверяет платёжные данные; сам выбор не подтверждает страну или налог."],
  ar: ["البلدان المتاحة لهذا الاختبار TEST", "هذا هو بلد الفوترة المُصرّح به فقط. تتحقق Stripe من معلومات الدفع بشكل منفصل؛ ولا يؤكد هذا الاختيار وحده البلد أو الضريبة."],
  pl: ["Kraje dostępne w tym teście TEST", "To wyłącznie zadeklarowany kraj rozliczenia. Stripe osobno sprawdza dane płatności; sam wybór nie potwierdza kraju ani podatku."],
  tr: ["Bu TEST için kullanılabilen ülkeler", "Bu yalnızca beyan edilen fatura ülkesidir. Stripe ödeme bilgilerini ayrıca kontrol eder; bu seçim tek başına ülkeyi veya vergiyi doğrulamaz."],
  ko: ["이 TEST에서 선택 가능한 국가", "신고된 청구 국가일 뿐입니다. Stripe가 결제 정보를 별도로 확인하며, 이 선택만으로 국가나 세금이 검증되지는 않습니다."],
  vi: ["Các quốc gia có sẵn cho lần TEST này", "Đây chỉ là quốc gia thanh toán do bạn khai báo. Stripe kiểm tra thông tin thanh toán riêng; lựa chọn này không tự xác minh quốc gia hay thuế."],
  th: ["ประเทศที่ใช้ได้สำหรับ TEST นี้", "นี่เป็นเพียงประเทศสำหรับเรียกเก็บเงินที่แจ้งไว้ Stripe จะตรวจสอบข้อมูลการชำระเงินแยกต่างหาก การเลือกนี้เพียงอย่างเดียวไม่ยืนยันประเทศหรือภาษี"],
  id: ["Negara yang tersedia untuk TEST ini", "Ini hanya negara penagihan yang dinyatakan. Stripe memeriksa informasi pembayaran secara terpisah; pilihan ini saja tidak memverifikasi negara atau pajak."],
  uk: ["Країни, доступні для цього TEST", "Це лише заявлена країна виставлення рахунку. Stripe окремо перевіряє платіжні дані; сам вибір не підтверджує країну чи податок."],
  ro: ["Țări disponibile pentru acest TEST", "Aceasta este doar țara de facturare declarată. Stripe verifică separat datele de plată; alegerea nu validează singură țara sau taxa."],
  el: ["Διαθέσιμες χώρες για αυτό το TEST", "Αυτή είναι μόνο η δηλωμένη χώρα χρέωσης. Η Stripe ελέγχει χωριστά τα στοιχεία πληρωμής· η επιλογή από μόνη της δεν επαληθεύει τη χώρα ή τον φόρο."],
  cs: ["Země dostupné pro tento TEST", "Jde pouze o uvedenou fakturační zemi. Stripe ověřuje platební údaje samostatně; samotná volba neověřuje zemi ani daň."],
  sv: ["Tillgängliga länder för detta TEST", "Detta är endast det angivna faktureringslandet. Stripe kontrollerar betalningsuppgifter separat; valet i sig verifierar varken land eller skatt."]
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
