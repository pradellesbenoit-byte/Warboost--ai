import {componentCopyLocale} from "./component-copy-locale.js";
import {rosterSyncCopy} from "./roster-sync-copy.js";
import {cloudOperationCopy} from "./account-cloud-operation-copy.js";
import {cloudSaveDiagnosticCopy} from "./cloud-save-diagnostic-copy.js";
import {accountSyncStatusCopy} from "./account-sync-status-copy.js";
import {squadReviewStatusCopy} from "./squad-review-status-copy.js";
import {squadComparisonCopy} from "./squad-comparison-copy.js";

const keys=["pending","unknown","verified","last","retry","unconfirmed","auth","forbidden"];
const rows={
fr:"Des modifications sont en attente de synchronisation.|La synchronisation de cette session n’est pas encore vérifiée.|Synchronisation vérifiée pour cette session.|Dernière synchronisation enregistrée : {date}.|Vérifier le cloud, sans enregistrer|Le résultat de la synchronisation n’est pas confirmé. Tes données locales sont conservées.|La session a été refusée ou a expiré. Vérifie la connexion au même compte.|Accès cloud refusé : vérifie ton consentement et tes droits.",
en:"Changes are awaiting synchronization.|Synchronization for this session has not yet been verified.|Synchronization verified for this session.|Last recorded synchronization: {date}.|Check cloud without saving|The synchronization result is unconfirmed. Your local data is preserved.|The session was rejected or expired. Check sign-in to the same account.|Cloud access denied: check your consent and permissions.",
de:"Änderungen warten auf Synchronisierung.|Die Synchronisierung dieser Sitzung wurde noch nicht geprüft.|Synchronisierung für diese Sitzung geprüft.|Letzte gespeicherte Synchronisierung: {date}.|Cloud prüfen, ohne zu speichern|Das Synchronisierungsergebnis ist unbestätigt. Lokale Daten bleiben erhalten.|Die Sitzung wurde abgelehnt oder ist abgelaufen. Prüfe die Anmeldung beim selben Konto.|Cloud-Zugriff verweigert: prüfe Einwilligung und Berechtigungen.",
es:"Hay cambios pendientes de sincronización.|La sincronización de esta sesión aún no está verificada.|Sincronización verificada para esta sesión.|Última sincronización registrada: {date}.|Comprobar la nube sin guardar|El resultado no está confirmado. Tus datos locales se conservan.|La sesión fue rechazada o caducó. Comprueba el acceso a la misma cuenta.|Acceso a la nube denegado: revisa consentimiento y permisos.",
it:"Ci sono modifiche in attesa di sincronizzazione.|La sincronizzazione di questa sessione non è ancora verificata.|Sincronizzazione verificata per questa sessione.|Ultima sincronizzazione registrata: {date}.|Verifica il cloud senza salvare|Il risultato non è confermato. I dati locali sono conservati.|La sessione è stata rifiutata o è scaduta. Verifica l’accesso allo stesso account.|Accesso cloud negato: verifica consenso e permessi.",
pt:"Há alterações à espera de sincronização.|A sincronização desta sessão ainda não foi verificada.|Sincronização verificada para esta sessão.|Última sincronização registada: {date}.|Verificar a nuvem sem guardar|O resultado não está confirmado. Os dados locais são preservados.|A sessão foi recusada ou expirou. Verifica o acesso à mesma conta.|Acesso à nuvem recusado: verifica consentimento e permissões.",
pl:"Zmiany oczekują na synchronizację.|Synchronizacja tej sesji nie została jeszcze zweryfikowana.|Synchronizacja tej sesji zweryfikowana.|Ostatnia zapisana synchronizacja: {date}.|Sprawdź chmurę bez zapisywania|Wynik nie jest potwierdzony. Dane lokalne są zachowane.|Sesja została odrzucona lub wygasła. Sprawdź logowanie do tego samego konta.|Brak dostępu do chmury: sprawdź zgodę i uprawnienia.",
tr:"Değişiklikler eşitleme bekliyor.|Bu oturumun eşitlemesi henüz doğrulanmadı.|Bu oturumun eşitlemesi doğrulandı.|Son kaydedilen eşitleme: {date}.|Kaydetmeden bulutu kontrol et|Eşitleme sonucu doğrulanmadı. Yerel verilerin korunuyor.|Oturum reddedildi veya süresi doldu. Aynı hesaba girişi kontrol et.|Bulut erişimi reddedildi: onay ve izinleri kontrol et.",
ru:"Изменения ожидают синхронизации.|Синхронизация этой сессии ещё не проверена.|Синхронизация этой сессии проверена.|Последняя записанная синхронизация: {date}.|Проверить облако без сохранения|Результат не подтверждён. Локальные данные сохранены.|Сессия отклонена или истекла. Проверь вход в тот же аккаунт.|Доступ к облаку запрещён: проверь согласие и права.",
uk:"Зміни очікують синхронізації.|Синхронізацію цієї сесії ще не перевірено.|Синхронізацію цієї сесії перевірено.|Остання записана синхронізація: {date}.|Перевірити хмару без збереження|Результат не підтверджено. Локальні дані збережено.|Сесію відхилено або її строк минув. Перевір вхід у той самий обліковий запис.|Доступ до хмари заборонено: перевір згоду та права.",
ar:"توجد تغييرات بانتظار المزامنة.|لم يتم التحقق من مزامنة هذه الجلسة بعد.|تم التحقق من مزامنة هذه الجلسة.|آخر مزامنة مسجلة: {date}.|التحقق من السحابة دون حفظ|نتيجة المزامنة غير مؤكدة. بياناتك المحلية محفوظة.|تم رفض الجلسة أو انتهت صلاحيتها. تحقق من تسجيل الدخول إلى الحساب نفسه.|رُفض الوصول إلى السحابة: تحقق من الموافقة والصلاحيات.",
ja:"変更は同期待ちです。|このセッションの同期はまだ確認されていません。|このセッションの同期を確認しました。|最後に記録された同期：{date}。|保存せずにクラウドを確認|同期結果は未確認です。ローカルデータは保持されています。|セッションが拒否されたか期限切れです。同じアカウントへのログインを確認してください。|クラウドへのアクセスが拒否されました。同意と権限を確認してください。",
ko:"변경 사항이 동기화를 기다리고 있습니다.|이 세션의 동기화는 아직 확인되지 않았습니다.|이 세션의 동기화를 확인했습니다.|마지막으로 기록된 동기화: {date}.|저장 없이 클라우드 확인|동기화 결과가 확인되지 않았습니다. 로컬 데이터는 보존됩니다.|세션이 거부되었거나 만료되었습니다. 같은 계정의 로그인을 확인하세요.|클라우드 접근이 거부되었습니다. 동의와 권한을 확인하세요.",
zh:"更改正在等待同步。|尚未验证此会话的同步。|已验证此会话的同步。|上次记录的同步：{date}。|检查云端，不保存|同步结果尚未确认。本地数据已保留。|会话被拒绝或已过期。请检查同一账号的登录状态。|云端访问被拒绝：请检查同意设置和权限。",
ro:"Există modificări în așteptarea sincronizării.|Sincronizarea acestei sesiuni nu a fost încă verificată.|Sincronizarea acestei sesiuni a fost verificată.|Ultima sincronizare înregistrată: {date}.|Verifică cloudul fără salvare|Rezultatul nu este confirmat. Datele locale sunt păstrate.|Sesiunea a fost refuzată sau a expirat. Verifică autentificarea în același cont.|Acces cloud refuzat: verifică acordul și permisiunile.",
el:"Υπάρχουν αλλαγές σε αναμονή συγχρονισμού.|Ο συγχρονισμός αυτής της συνεδρίας δεν έχει ακόμη επαληθευτεί.|Ο συγχρονισμός αυτής της συνεδρίας επαληθεύτηκε.|Τελευταίος καταγεγραμμένος συγχρονισμός: {date}.|Έλεγχος cloud χωρίς αποθήκευση|Το αποτέλεσμα δεν επιβεβαιώθηκε. Τα τοπικά δεδομένα διατηρούνται.|Η συνεδρία απορρίφθηκε ή έληξε. Έλεγξε τη σύνδεση στον ίδιο λογαριασμό.|Η πρόσβαση στο cloud απορρίφθηκε: έλεγξε συγκατάθεση και δικαιώματα.",
cs:"Změny čekají na synchronizaci.|Synchronizace této relace ještě nebyla ověřena.|Synchronizace této relace byla ověřena.|Poslední zaznamenaná synchronizace: {date}.|Ověřit cloud bez ukládání|Výsledek není potvrzen. Místní data jsou zachována.|Relace byla odmítnuta nebo vypršela. Zkontroluj přihlášení ke stejnému účtu.|Přístup ke cloudu odmítnut: zkontroluj souhlas a oprávnění.",
id:"Perubahan menunggu sinkronisasi.|Sinkronisasi sesi ini belum diverifikasi.|Sinkronisasi sesi ini telah diverifikasi.|Sinkronisasi terakhir yang tercatat: {date}.|Periksa cloud tanpa menyimpan|Hasil belum dikonfirmasi. Data lokal tetap tersimpan.|Sesi ditolak atau kedaluwarsa. Periksa login ke akun yang sama.|Akses cloud ditolak: periksa persetujuan dan izin.",
th:"มีการเปลี่ยนแปลงที่รอการซิงค์|ยังไม่ได้ตรวจสอบการซิงค์ของเซสชันนี้|ตรวจสอบการซิงค์ของเซสชันนี้แล้ว|การซิงค์ที่บันทึกล่าสุด: {date}|ตรวจสอบคลาวด์โดยไม่บันทึก|ยังไม่ยืนยันผลการซิงค์ ข้อมูลในเครื่องยังคงอยู่|เซสชันถูกปฏิเสธหรือหมดอายุ โปรดตรวจสอบการเข้าสู่ระบบบัญชีเดิม|การเข้าถึงคลาวด์ถูกปฏิเสธ โปรดตรวจสอบความยินยอมและสิทธิ์",
vi:"Có thay đổi đang chờ đồng bộ.|Đồng bộ của phiên này chưa được xác minh.|Đã xác minh đồng bộ cho phiên này.|Lần đồng bộ được ghi nhận gần nhất: {date}.|Kiểm tra đám mây, không lưu|Kết quả chưa được xác nhận. Dữ liệu cục bộ được giữ nguyên.|Phiên bị từ chối hoặc hết hạn. Kiểm tra đăng nhập cùng tài khoản.|Truy cập đám mây bị từ chối: kiểm tra sự đồng ý và quyền.",
nl:"Wijzigingen wachten op synchronisatie.|Synchronisatie voor deze sessie is nog niet gecontroleerd.|Synchronisatie voor deze sessie gecontroleerd.|Laatst vastgelegde synchronisatie: {date}.|Cloud controleren zonder opslaan|Het resultaat is niet bevestigd. Lokale gegevens blijven behouden.|De sessie is geweigerd of verlopen. Controleer de aanmelding bij hetzelfde account.|Cloudtoegang geweigerd: controleer toestemming en rechten.",
sv:"Ändringar väntar på synkronisering.|Synkroniseringen för denna session har ännu inte verifierats.|Synkroniseringen för denna session har verifierats.|Senast registrerade synkronisering: {date}.|Kontrollera molnet utan att spara|Resultatet är obekräftat. Lokala data bevaras.|Sessionen nekades eller har löpt ut. Kontrollera inloggningen på samma konto.|Molnåtkomst nekad: kontrollera samtycke och behörigheter."
};
export const ACCOUNT_SYNC_COPY=Object.fromEntries(Object.entries(rows).flatMap(([code,row])=>{
  const values=row.split("|");
  if(values.length!==keys.length)throw Error("account_sync_copy_incomplete");
  const copy=Object.fromEntries(keys.map((key,i)=>["account_sync_"+key,values[i]]));
  const existing=rosterSyncCopy(code);
  for(const key of ["network","timeout","conflict","server"])copy["account_sync_"+key]=existing[key];
  Object.assign(copy,cloudOperationCopy(code));
  Object.assign(copy,cloudSaveDiagnosticCopy(code));
  Object.assign(copy,accountSyncStatusCopy(code));
  Object.assign(copy,squadReviewStatusCopy(code));
  Object.assign(copy,squadComparisonCopy(code));
  Object.assign(copy,code==="fr"?{
    account_public_ready:"Compte connecté",
    account_public_confirmed:"Sauvegarde confirmée",
    account_public_pending:"Synchronisation en attente",
    account_public_review:"Vérification nécessaire",
    account_public_pending_help:"La sauvegarde actuelle n’est pas encore confirmée. Tu peux réessayer avec « Synchroniser WarBoost ».",
    account_public_review_help:"La sauvegarde actuelle n’est pas confirmée. Vérifie ta connexion et ta session ; si le problème persiste, contacte le support.",
    account_public_support:"Contacter le support"
  }:{
    account_public_ready:"Account connected",
    account_public_confirmed:"Save confirmed",
    account_public_pending:"Sync pending",
    account_public_review:"Verification needed",
    account_public_pending_help:"The current save is not confirmed yet. You can retry using “Sync WarBoost”.",
    account_public_review_help:"The current save is not confirmed. Check your connection and session; if the problem persists, contact support.",
    account_public_support:"Contact support"
  });
  return (code==="en"?["en-GB","en-US"]:[code]).map(locale=>[locale,componentCopyLocale(locale,copy)]);
}));
