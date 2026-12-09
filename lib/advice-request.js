import {translator} from "../i18n.js";
import {adviceLanguageCopy} from "./advice-language.js";

// Reuse fully localized, context-neutral notices, not scan retry instructions
// or raw server messages (which may contain internal or foreign-language text).
const keys=Object.freeze({
  auth:"account_sync_auth",pro:"pro_required",consent:"beta_consent_required",
  quota:"roster_capture_status_rate_limited",server:"roster_capture_status_server",
  network:"roster_capture_status_network",timeout:"roster_capture_status_timeout"
});
const invalid=Object.freeze({
  fr:"Aucune analyse valide reçue. Ton plan enregistré et tes scans sont conservés.",
  "en-GB":"No valid analysis received. Your saved plan and scans are preserved.",
  "en-US":"No valid analysis received. Your saved plan and scans are preserved.",
  es:"No se ha recibido un análisis válido. Se conservan el plan guardado y los escaneos.",
  it:"Nessuna analisi valida ricevuta. Il piano salvato e le scansioni sono conservati.",
  de:"Keine gültige Analyse empfangen. Dein gespeicherter Plan und deine Scans bleiben erhalten.",
  pt:"Nenhuma análise válida recebida. O plano guardado e as digitalizações são preservados.",
  nl:"Geen geldige analyse ontvangen. Je opgeslagen plan en scans blijven behouden.",
  zh:"未收到有效分析。已保存的计划和扫描数据均已保留。",
  ja:"有効な分析を受信できませんでした。保存済みのプランとスキャンデータは保持されています。",
  ru:"Корректный анализ не получен. Сохранённый план и результаты сканирования сохранены.",
  ar:"لم يتم استلام تحليل صالح. تم الاحتفاظ بخطتك المحفوظة وبيانات المسح.",
  pl:"Nie otrzymano prawidłowej analizy. Zapisany plan i skany zostały zachowane.",
  tr:"Geçerli bir analiz alınamadı. Kayıtlı planınız ve taramalarınız korunuyor.",
  ko:"유효한 분석을 받지 못했습니다. 저장된 계획과 스캔 데이터는 유지됩니다.",
  vi:"Chưa nhận được phân tích hợp lệ. Kế hoạch và dữ liệu quét đã lưu vẫn được giữ nguyên.",
  th:"ไม่ได้รับผลวิเคราะห์ที่ถูกต้อง แผนและข้อมูลสแกนที่บันทึกไว้ยังคงอยู่",
  id:"Analisis yang valid tidak diterima. Rencana dan hasil pemindaian tersimpan tetap dipertahankan.",
  uk:"Коректний аналіз не отримано. Збережений план і результати сканування збережено.",
  ro:"Nu s-a primit o analiză validă. Planul salvat și scanările sunt păstrate.",
  el:"Δεν ελήφθη έγκυρη ανάλυση. Το αποθηκευμένο πλάνο και οι σαρώσεις διατηρούνται.",
  cs:"Nebyla přijata platná analýza. Uložený plán a skeny zůstávají zachovány.",
  sv:"Ingen giltig analys mottogs. Din sparade plan och dina skanningar finns kvar."
});
const forbidden=Object.freeze({
  fr:"Accès à l’analyse refusé. Vérifie tes droits et ton consentement.",
  "en-GB":"Analysis access denied. Check your permissions and consent.",
  "en-US":"Analysis access denied. Check your permissions and consent.",
  es:"Acceso al análisis denegado. Comprueba tus permisos y consentimiento.",
  it:"Accesso all’analisi negato. Verifica le autorizzazioni e il consenso.",
  de:"Zugriff auf die Analyse verweigert. Prüfe deine Berechtigungen und Einwilligung.",
  pt:"Acesso à análise recusado. Verifica as permissões e o consentimento.",
  nl:"Toegang tot de analyse geweigerd. Controleer je rechten en toestemming.",
  zh:"分析访问被拒绝。请检查权限和同意设置。",
  ja:"分析へのアクセスが拒否されました。権限と同意設定を確認してください。",
  ru:"Доступ к анализу запрещён. Проверьте права доступа и согласие.",
  ar:"تم رفض الوصول إلى التحليل. تحقق من الصلاحيات والموافقة.",
  pl:"Odmowa dostępu do analizy. Sprawdź uprawnienia i zgodę.",
  tr:"Analiz erişimi reddedildi. İzinlerinizi ve onayınızı kontrol edin.",
  ko:"분석 접근이 거부되었습니다. 권한과 동의 설정을 확인하세요.",
  vi:"Quyền truy cập phân tích bị từ chối. Hãy kiểm tra quyền và sự đồng ý.",
  th:"ไม่อนุญาตให้เข้าถึงการวิเคราะห์ โปรดตรวจสอบสิทธิ์และความยินยอม",
  id:"Akses analisis ditolak. Periksa izin dan persetujuan Anda.",
  uk:"Доступ до аналізу заборонено. Перевірте права доступу та згоду.",
  ro:"Accesul la analiză a fost refuzat. Verifică permisiunile și consimțământul.",
  el:"Η πρόσβαση στην ανάλυση απορρίφθηκε. Έλεγξε τα δικαιώματα και τη συγκατάθεση.",
  cs:"Přístup k analýze byl zamítnut. Zkontroluj oprávnění a souhlas.",
  sv:"Åtkomst till analysen nekades. Kontrollera dina behörigheter och ditt samtycke."
});
export function adviceRequestFailure({status=0,code="",error=null}={}){
  const token=String(code).toLowerCase();
  let kind="invalid";
  if(status===401)kind="auth";
  else if(status===403)kind=token==="pro_required"?"pro":"forbidden";
  else if(status===428||token==="beta_consent_required")kind="consent";
  else if(status===429)kind="quota";
  else if(status===408||status===504||error?.timeout||error?.name==="AbortError"||
    /timeout|timed_out/i.test(String(error?.code||error?.name||"")))kind="timeout";
  else if(["advice_language_mismatch","advice_language_unverified","advice_locale_unsupported"].includes(token))kind="language";
  else if(status>=500)kind="server";
  else if(error)kind="network";
  return {kind,status:Number.isInteger(status)&&status>=400&&status<=599?status:0};
}
export function adviceRequestFailureMessage(failure={},locale){
  const {kind,status}=failure,t=translator(locale);
  const text=kind==="language"?adviceLanguageCopy(locale).failed:
    kind==="forbidden"?forbidden[locale]:keys[kind]?t(keys[kind]):invalid[locale];
  return `${text||adviceLanguageCopy(locale).unavailable}${status?` (HTTP ${status})`:""}`;
}
