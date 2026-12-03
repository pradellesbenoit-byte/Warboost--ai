// New controls only; preserve the existing 23-locale panel and immutable text.
const keys=["pdf","invoicePdf","cancelConfirmed","cancelUnknown","operationUnknown","mailBlocked"];
const rows={
  fr:["Télécharger le contrat PDF","Télécharger la facture Stripe PDF","Annulation TEST vérifiée auprès de Stripe.","Annulation : aucune confirmation fournisseur disponible.","État des opérations indisponible. Aucun succès présumé.","Courriels bloqués : canal serveur autorisé absent. Aucun envoi ni réception confirmé."],
  "en-GB":["Download contract PDF","Download Stripe invoice PDF","TEST cancellation verified with Stripe.","Cancellation: no provider confirmation available.","Operations status unavailable. No success assumed.","Email blocked: no authorised server channel. No sending or receipt confirmed."],
  "en-US":["Download contract PDF","Download Stripe invoice PDF","TEST cancellation verified with Stripe.","Cancellation: no provider confirmation available.","Operations status unavailable. No success assumed.","Email blocked: no authorized server channel. No sending or receipt confirmed."],
  es:["Descargar contrato PDF","Descargar factura Stripe PDF","Cancelación TEST verificada con Stripe.","Cancelación: sin confirmación del proveedor.","Estado no disponible. No se presupone éxito.","Correo bloqueado: falta canal autorizado. Envío y recepción sin confirmar."],
  it:["Scarica contratto PDF","Scarica fattura Stripe PDF","Annullamento TEST verificato con Stripe.","Annullamento: nessuna conferma del fornitore.","Stato non disponibile. Nessun successo presunto.","Email bloccata: manca un canale autorizzato. Invio e ricezione non confermati."],
  de:["Vertrags-PDF herunterladen","Stripe-Rechnung als PDF herunterladen","TEST-Kündigung bei Stripe verifiziert.","Kündigung: keine Anbieterbestätigung verfügbar.","Status nicht verfügbar. Kein Erfolg angenommen.","E-Mail gesperrt: kein autorisierter Serverkanal. Versand und Empfang unbestätigt."],
  pt:["Descarregar contrato PDF","Descarregar fatura Stripe PDF","Cancelamento TEST verificado no Stripe.","Cancelamento: sem confirmação do fornecedor.","Estado indisponível. Não se presume sucesso.","Email bloqueado: falta canal autorizado. Envio e receção não confirmados."],
  nl:["Contract-PDF downloaden","Stripe-factuur-PDF downloaden","TEST-annulering bij Stripe geverifieerd.","Annulering: geen providerbevestiging beschikbaar.","Status niet beschikbaar. Geen succes aangenomen.","E-mail geblokkeerd: geen geautoriseerd kanaal. Verzending en ontvangst onbevestigd."],
  zh:["下载合同 PDF","下载 Stripe 发票 PDF","已向 Stripe 核实测试取消。","取消：暂无服务商确认。","操作状态不可用。不推定成功。","邮件已阻止：缺少授权服务器渠道。未确认发送或接收。"],
  ja:["契約PDFをダウンロード","Stripe請求書PDFをダウンロード","StripeでTEST取消を確認済み。","取消：決済事業者の確認なし。","操作状況を取得できません。成功とは見なしません。","メール停止：承認済みサーバー経路なし。送信・受信とも未確認。"],
  ru:["Скачать договор PDF","Скачать счёт Stripe PDF","Отмена TEST проверена в Stripe.","Отмена: подтверждение провайдера отсутствует.","Статус недоступен. Успех не предполагается.","Почта заблокирована: нет разрешённого канала. Отправка и получение не подтверждены."],
  ar:["تنزيل العقد PDF","تنزيل فاتورة Stripe PDF","تم التحقق من إلغاء TEST لدى Stripe.","الإلغاء: لا يوجد تأكيد من المزود.","حالة العمليات غير متاحة. لا يُفترض النجاح.","البريد محظور: لا توجد قناة خادم معتمدة. الإرسال والاستلام غير مؤكدين."],
  pl:["Pobierz umowę PDF","Pobierz fakturę Stripe PDF","Anulowanie TEST potwierdzone w Stripe.","Anulowanie: brak potwierdzenia dostawcy.","Status niedostępny. Nie zakładamy sukcesu.","Poczta zablokowana: brak autoryzowanego kanału. Wysyłka i odbiór niepotwierdzone."],
  tr:["Sözleşme PDF indir","Stripe fatura PDF indir","TEST iptali Stripe üzerinden doğrulandı.","İptal: sağlayıcı onayı yok.","İşlem durumu yok. Başarı varsayılmaz.","E-posta engellendi: yetkili sunucu kanalı yok. Gönderim ve alım doğrulanmadı."],
  ko:["계약 PDF 다운로드","Stripe 청구서 PDF 다운로드","Stripe에서 TEST 취소를 확인했습니다.","취소: 제공업체 확인 없음.","작업 상태를 확인할 수 없습니다. 성공으로 간주하지 않습니다.","이메일 차단: 승인된 서버 채널 없음. 발송과 수신 모두 미확인."],
  vi:["Tải hợp đồng PDF","Tải hóa đơn Stripe PDF","Đã xác minh hủy TEST với Stripe.","Hủy: chưa có xác nhận từ nhà cung cấp.","Không có trạng thái. Không mặc định thành công.","Email bị chặn: thiếu kênh máy chủ được phép. Chưa xác nhận gửi hoặc nhận."],
  th:["ดาวน์โหลดสัญญา PDF","ดาวน์โหลดใบแจ้งหนี้ Stripe PDF","ยืนยันการยกเลิก TEST กับ Stripe แล้ว","การยกเลิก: ยังไม่มีการยืนยันจากผู้ให้บริการ","ไม่พบสถานะการดำเนินการ ไม่ถือว่าสำเร็จ","อีเมลถูกบล็อก: ไม่มีช่องทางเซิร์ฟเวอร์ที่อนุญาต ยังไม่ยืนยันการส่งหรือรับ"],
  id:["Unduh kontrak PDF","Unduh faktur Stripe PDF","Pembatalan TEST terverifikasi di Stripe.","Pembatalan: belum ada konfirmasi penyedia.","Status tidak tersedia. Tidak menganggap berhasil.","Email diblokir: kanal server resmi tidak ada. Pengiriman dan penerimaan belum terkonfirmasi."],
  uk:["Завантажити договір PDF","Завантажити рахунок Stripe PDF","Скасування TEST перевірено в Stripe.","Скасування: підтвердження постачальника відсутнє.","Стан недоступний. Успіх не припускається.","Пошту заблоковано: немає дозволеного каналу. Надсилання й отримання не підтверджені."],
  ro:["Descarcă contractul PDF","Descarcă factura Stripe PDF","Anularea TEST verificată la Stripe.","Anulare: fără confirmarea furnizorului.","Stare indisponibilă. Nu se presupune succes.","Email blocat: lipsește canalul autorizat. Trimiterea și primirea nu sunt confirmate."],
  el:["Λήψη σύμβασης PDF","Λήψη τιμολογίου Stripe PDF","Η ακύρωση TEST επαληθεύτηκε στο Stripe.","Ακύρωση: χωρίς επιβεβαίωση παρόχου.","Κατάσταση μη διαθέσιμη. Δεν θεωρείται επιτυχία.","Email αποκλεισμένο: λείπει εγκεκριμένο κανάλι. Αποστολή και παραλαβή ανεπιβεβαίωτες."],
  cs:["Stáhnout smlouvu PDF","Stáhnout fakturu Stripe PDF","Zrušení TEST ověřeno u Stripe.","Zrušení: bez potvrzení poskytovatele.","Stav není dostupný. Úspěch se nepředpokládá.","E-mail blokován: chybí schválený kanál. Odeslání a přijetí nepotvrzeno."],
  sv:["Hämta avtals-PDF","Hämta Stripe-faktura som PDF","TEST-uppsägning verifierad hos Stripe.","Uppsägning: ingen leverantörsbekräftelse.","Status saknas. Ingen framgång förutsätts.","E-post blockerad: ingen godkänd serverkanal. Sändning och mottagning obekräftade."]
};
export function getTestOperationCopy(locale="fr"){
  const row=rows[locale]||rows[String(locale).split("-")[0]]||rows.fr;
  const extra=invoiceOperatorRows[locale]||invoiceOperatorRows[String(locale).split("-")[0]]||invoiceOperatorRows.fr;
  return {...Object.fromEntries(keys.map((k,i)=>[k,row[i]])),
    ...Object.fromEntries(["invoiceView","invoiceReady","invoiceFailed","operatorConfirm","operatorExecute","operatorPending"].map((k,i)=>[k,extra[i]])),
    ...Object.fromEntries(["invoiceView","invoiceFailed"].map((k,i)=>[k,(invoiceAccessRows[locale]||invoiceAccessRows[String(locale).split("-")[0]]||invoiceAccessRows.fr)[i]]))};
}
const invoiceAccessRows={
  fr:["Consulter et télécharger ma facture","Lien officiel de facture indisponible. Réessaie plus tard ou utilise le portail client Stripe."],
  "en-GB":["View and download my invoice","Official invoice link unavailable. Try again later or use the Stripe customer portal."],
  "en-US":["View and download my invoice","Official invoice link unavailable. Try again later or use the Stripe customer portal."],
  es:["Consultar y descargar mi factura","Enlace oficial de factura no disponible. Inténtalo más tarde o usa el portal de clientes de Stripe."],
  it:["Visualizza e scarica la mia fattura","Link ufficiale della fattura non disponibile. Riprova più tardi o usa il portale clienti Stripe."],
  de:["Meine Rechnung ansehen und herunterladen","Offizieller Rechnungslink nicht verfügbar. Versuche es später erneut oder nutze das Stripe-Kundenportal."],
  pt:["Consultar e descarregar a minha fatura","Ligação oficial da fatura indisponível. Tenta mais tarde ou utiliza o portal de clientes Stripe."],
  nl:["Mijn factuur bekijken en downloaden","Officiële factuurlink niet beschikbaar. Probeer het later opnieuw of gebruik het Stripe-klantenportaal."],
  zh:["查看并下载我的发票","官方发票链接暂不可用。请稍后重试或使用 Stripe 客户门户。"],
  ja:["請求書を表示・ダウンロード","公式請求書リンクを取得できません。後でもう一度試すか、Stripeカスタマーポータルをご利用ください。"],
  ru:["Посмотреть и скачать мой счёт","Официальная ссылка на счёт недоступна. Повторите позже или используйте клиентский портал Stripe."],
  ar:["عرض فاتورتي وتنزيلها","رابط الفاتورة الرسمي غير متاح. حاول لاحقًا أو استخدم بوابة عملاء Stripe."],
  pl:["Wyświetl i pobierz moją fakturę","Oficjalny link do faktury jest niedostępny. Spróbuj później lub użyj portalu klienta Stripe."],
  tr:["Faturamı görüntüle ve indir","Resmî fatura bağlantısı kullanılamıyor. Daha sonra tekrar deneyin veya Stripe müşteri portalını kullanın."],
  ko:["내 청구서 보기 및 다운로드","공식 청구서 링크를 사용할 수 없습니다. 나중에 다시 시도하거나 Stripe 고객 포털을 이용하세요."],
  vi:["Xem và tải hóa đơn của tôi","Liên kết hóa đơn chính thức không khả dụng. Hãy thử lại sau hoặc dùng cổng khách hàng Stripe."],
  th:["ดูและดาวน์โหลดใบแจ้งหนี้ของฉัน","ลิงก์ใบแจ้งหนี้อย่างเป็นทางการไม่พร้อมใช้งาน โปรดลองอีกครั้งภายหลังหรือใช้พอร์ทัลลูกค้า Stripe"],
  id:["Lihat dan unduh faktur saya","Tautan faktur resmi tidak tersedia. Coba lagi nanti atau gunakan portal pelanggan Stripe."],
  uk:["Переглянути й завантажити мій рахунок","Офіційне посилання на рахунок недоступне. Спробуйте пізніше або скористайтеся клієнтським порталом Stripe."],
  ro:["Consultă și descarcă factura mea","Linkul oficial al facturii nu este disponibil. Încearcă mai târziu sau folosește portalul pentru clienți Stripe."],
  el:["Προβολή και λήψη του τιμολογίου μου","Ο επίσημος σύνδεσμος τιμολογίου δεν είναι διαθέσιμος. Δοκιμάστε αργότερα ή χρησιμοποιήστε την πύλη πελατών Stripe."],
  cs:["Zobrazit a stáhnout mou fakturu","Oficiální odkaz na fakturu není dostupný. Zkuste to později nebo použijte zákaznický portál Stripe."],
  sv:["Visa och hämta min faktura","Den officiella fakturalänken är inte tillgänglig. Försök senare eller använd Stripes kundportal."]
};
const invoiceOperatorRows={
  fr:["Consulter ma facture Stripe","Facture reçue. Si aucun fichier ne s’ouvre, utilisez le lien Stripe ou le portail client.","PDF indisponible. Consultez la facture Stripe ou le portail client.","Je confirme l’annulation de l’abonnement TEST et le remboursement TEST de 4,99 €.","Annuler et rembourser · TEST","Traitement non confirmé. Actualisez pour vérifier l’état serveur."],
  "en-GB":["View my Stripe invoice","Invoice received. If no file opens, use the Stripe link or billing portal.","PDF unavailable. View the Stripe invoice or billing portal.","I confirm cancellation of the TEST subscription and a €4.99 TEST refund.","Cancel and refund · TEST","Processing not confirmed. Refresh to check server status."],
  "en-US":["View my Stripe invoice","Invoice received. If no file opens, use the Stripe link or billing portal.","PDF unavailable. View the Stripe invoice or billing portal.","I confirm cancellation of the TEST subscription and a €4.99 TEST refund.","Cancel and refund · TEST","Processing not confirmed. Refresh to check server status."],
  es:["Ver mi factura Stripe","Factura recibida. Si no se abre, use el enlace Stripe o el portal.","PDF no disponible. Consulte Stripe o el portal.","Confirmo cancelar la suscripción TEST y reembolsar 4,99 € en TEST.","Cancelar y reembolsar · TEST","Proceso sin confirmar. Actualice el estado del servidor."],
  it:["Visualizza fattura Stripe","Fattura ricevuta. Se non si apre, usa Stripe o il portale.","PDF non disponibile. Consulta Stripe o il portale.","Confermo annullamento dell’abbonamento TEST e rimborso TEST di 4,99 €.","Annulla e rimborsa · TEST","Elaborazione non confermata. Aggiorna lo stato del server."],
  de:["Meine Stripe-Rechnung ansehen","Rechnung erhalten. Falls keine Datei öffnet, Stripe-Link oder Portal nutzen.","PDF nicht verfügbar. Stripe-Rechnung oder Portal öffnen.","Ich bestätige die Kündigung des TEST-Abos und eine TEST-Erstattung von 4,99 €.","Kündigen und erstatten · TEST","Verarbeitung unbestätigt. Serverstatus aktualisieren."],
  pt:["Ver a minha fatura Stripe","Fatura recebida. Se não abrir, use Stripe ou o portal.","PDF indisponível. Consulte Stripe ou o portal.","Confirmo cancelar a subscrição TEST e reembolsar 4,99 € em TEST.","Cancelar e reembolsar · TEST","Processamento não confirmado. Atualize o estado do servidor."],
  nl:["Mijn Stripe-factuur bekijken","Factuur ontvangen. Gebruik bij problemen Stripe of het portaal.","PDF niet beschikbaar. Bekijk Stripe of het portaal.","Ik bevestig annulering van het TEST-abonnement en een TEST-terugbetaling van € 4,99.","Annuleren en terugbetalen · TEST","Verwerking niet bevestigd. Vernieuw de serverstatus."],
  zh:["查看我的 Stripe 发票","已收到发票。若文件未打开，请使用 Stripe 链接或账单门户。","PDF 不可用。请查看 Stripe 发票或账单门户。","我确认取消测试订阅并进行 4.99 欧元的测试退款。","取消并退款 · TEST","处理尚未确认。请刷新以查看服务器状态。"],
  ja:["Stripe請求書を見る","請求書を受信しました。開かない場合はStripeリンクか請求ポータルをご利用ください。","PDFを取得できません。Stripe請求書か請求ポータルをご覧ください。","TEST契約の取消と4.99ユーロのTEST返金を確認します。","取消・返金 · TEST","処理は未確認です。更新してサーバー状況をご確認ください。"],
  ru:["Открыть мой счёт Stripe","Счёт получен. Если файл не открывается, используйте Stripe или портал.","PDF недоступен. Откройте Stripe или портал.","Подтверждаю отмену подписки TEST и возврат 4,99 € в TEST.","Отменить и вернуть · TEST","Обработка не подтверждена. Обновите статус сервера."],
  ar:["عرض فاتورتي في Stripe","تم استلام الفاتورة. إن لم يفتح الملف فاستخدم رابط Stripe أو البوابة.","PDF غير متاح. اعرض الفاتورة في Stripe أو البوابة.","أؤكد إلغاء اشتراك TEST واسترداد 4.99 يورو في TEST.","إلغاء واسترداد · TEST","المعالجة غير مؤكدة. حدّث حالة الخادم."],
  pl:["Zobacz moją fakturę Stripe","Otrzymano fakturę. Jeśli plik się nie otworzy, użyj Stripe lub portalu.","PDF niedostępny. Sprawdź Stripe lub portal.","Potwierdzam anulowanie subskrypcji TEST i zwrot TEST 4,99 €.","Anuluj i zwróć · TEST","Przetwarzanie niepotwierdzone. Odśwież stan serwera."],
  tr:["Stripe faturamı görüntüle","Fatura alındı. Dosya açılmazsa Stripe veya portalı kullanın.","PDF kullanılamıyor. Stripe veya portalı açın.","TEST aboneliğini iptal etmeyi ve 4,99 € TEST iadesini onaylıyorum.","İptal ve iade · TEST","İşlem doğrulanmadı. Sunucu durumunu yenileyin."],
  ko:["내 Stripe 청구서 보기","청구서를 받았습니다. 열리지 않으면 Stripe 링크나 결제 포털을 이용하세요.","PDF를 받을 수 없습니다. Stripe나 결제 포털을 확인하세요.","TEST 구독 취소와 4.99유로 TEST 환불을 확인합니다.","취소 및 환불 · TEST","처리가 확인되지 않았습니다. 서버 상태를 새로고침하세요."],
  vi:["Xem hóa đơn Stripe","Đã nhận hóa đơn. Nếu không mở được, dùng Stripe hoặc cổng thanh toán.","Không có PDF. Xem Stripe hoặc cổng thanh toán.","Tôi xác nhận hủy đăng ký TEST và hoàn 4,99 € trong TEST.","Hủy và hoàn tiền · TEST","Chưa xác nhận xử lý. Làm mới trạng thái máy chủ."],
  th:["ดูใบแจ้งหนี้ Stripe ของฉัน","ได้รับใบแจ้งหนี้แล้ว หากเปิดไม่ได้ให้ใช้ Stripe หรือพอร์ทัล","PDF ไม่พร้อมใช้งาน โปรดดู Stripe หรือพอร์ทัล","ฉันยืนยันยกเลิกสมาชิก TEST และคืนเงิน TEST 4.99 ยูโร","ยกเลิกและคืนเงิน · TEST","ยังไม่ยืนยันการดำเนินการ โปรดรีเฟรชสถานะเซิร์ฟเวอร์"],
  id:["Lihat faktur Stripe saya","Faktur diterima. Jika tidak terbuka, gunakan Stripe atau portal.","PDF tidak tersedia. Buka Stripe atau portal.","Saya mengonfirmasi pembatalan langganan TEST dan pengembalian TEST €4,99.","Batalkan dan kembalikan · TEST","Pemrosesan belum dikonfirmasi. Segarkan status server."],
  uk:["Переглянути рахунок Stripe","Рахунок отримано. Якщо файл не відкривається, скористайтесь Stripe або порталом.","PDF недоступний. Відкрийте Stripe або портал.","Підтверджую скасування підписки TEST та повернення TEST 4,99 €.","Скасувати й повернути · TEST","Обробку не підтверджено. Оновіть стан сервера."],
  ro:["Vezi factura mea Stripe","Factura primită. Dacă nu se deschide, folosește Stripe sau portalul.","PDF indisponibil. Consultă Stripe sau portalul.","Confirm anularea abonamentului TEST și rambursarea TEST de 4,99 €.","Anulează și rambursează · TEST","Procesare neconfirmată. Actualizează starea serverului."],
  el:["Προβολή τιμολογίου Stripe","Το τιμολόγιο ελήφθη. Αν δεν ανοίξει, χρησιμοποιήστε Stripe ή την πύλη.","Το PDF δεν είναι διαθέσιμο. Δείτε Stripe ή την πύλη.","Επιβεβαιώνω ακύρωση συνδρομής TEST και επιστροφή TEST 4,99 €.","Ακύρωση και επιστροφή · TEST","Η επεξεργασία δεν επιβεβαιώθηκε. Ανανεώστε την κατάσταση."],
  cs:["Zobrazit fakturu Stripe","Faktura přijata. Pokud se neotevře, použijte Stripe nebo portál.","PDF není dostupné. Otevřete Stripe nebo portál.","Potvrzuji zrušení předplatného TEST a vrácení TEST 4,99 €.","Zrušit a vrátit · TEST","Zpracování nepotvrzeno. Obnovte stav serveru."],
  sv:["Visa min Stripe-faktura","Faktura mottagen. Om filen inte öppnas, använd Stripe eller portalen.","PDF saknas. Visa Stripe eller portalen.","Jag bekräftar uppsägning av TEST-abonnemanget och TEST-återbetalning av 4,99 €.","Avsluta och återbetala · TEST","Bearbetning obekräftad. Uppdatera serverstatus."]
};
