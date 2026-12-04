const copy={
  fr:["Simulation uniquement : aucun e-mail envoyé.","Tester les notifications sans envoyer","Simulation enregistrée, aucun e-mail envoyé."],
  "en-GB":["Simulation only: no email sent.","Test notifications without sending","Simulation recorded; no email sent."],
  "en-US":["Simulation only: no email sent.","Test notifications without sending","Simulation recorded; no email sent."],
  es:["Solo simulación: no se envían correos.","Probar notificaciones sin enviar","Simulación registrada; ningún correo enviado."],
  it:["Solo simulazione: nessuna email inviata.","Prova notifiche senza inviare","Simulazione registrata; nessuna email inviata."],
  de:["Nur Simulation: keine E-Mail versendet.","Benachrichtigungen ohne Versand testen","Simulation gespeichert; keine E-Mail versendet."],
  pt:["Apenas simulação: nenhum email enviado.","Testar notificações sem enviar","Simulação registada; nenhum email enviado."],
  nl:["Alleen simulatie: geen e-mail verzonden.","Meldingen testen zonder te verzenden","Simulatie opgeslagen; geen e-mail verzonden."],
  zh:["仅模拟：不发送电子邮件。","测试通知但不发送","模拟已记录，未发送邮件。"],
  ja:["シミュレーションのみ：メールは送信されません。","送信せずに通知をテスト","シミュレーションを記録しました。メールは未送信です。"],
  ru:["Только имитация: письма не отправляются.","Проверить уведомления без отправки","Имитация сохранена; письма не отправлены."],
  ar:["محاكاة فقط: لن يتم إرسال بريد إلكتروني.","اختبار الإشعارات دون إرسال","تم تسجيل المحاكاة؛ لم يتم إرسال بريد."],
  pl:["Tylko symulacja: bez wysyłania e-maili.","Testuj powiadomienia bez wysyłania","Symulacja zapisana; nie wysłano e-maili."],
  tr:["Yalnızca simülasyon: e-posta gönderilmez.","Bildirimleri göndermeden dene","Simülasyon kaydedildi; e-posta gönderilmedi."],
  ko:["시뮬레이션 전용: 이메일을 보내지 않습니다.","전송 없이 알림 테스트","시뮬레이션이 기록되었습니다. 이메일은 전송되지 않았습니다."],
  vi:["Chỉ mô phỏng: không gửi email.","Thử thông báo mà không gửi","Đã lưu mô phỏng; không gửi email."],
  th:["จำลองเท่านั้น: ไม่มีการส่งอีเมล","ทดสอบการแจ้งเตือนโดยไม่ส่ง","บันทึกการจำลองแล้ว ไม่มีการส่งอีเมล"],
  id:["Hanya simulasi: tidak mengirim email.","Uji notifikasi tanpa mengirim","Simulasi tersimpan; tidak ada email terkirim."],
  uk:["Лише імітація: листи не надсилаються.","Перевірити сповіщення без надсилання","Імітацію збережено; листи не надіслано."],
  ro:["Doar simulare: nu se trimit e-mailuri.","Testează notificările fără trimitere","Simulare înregistrată; niciun e-mail trimis."],
  el:["Μόνο προσομοίωση: δεν αποστέλλεται email.","Δοκιμή ειδοποιήσεων χωρίς αποστολή","Η προσομοίωση αποθηκεύτηκε· δεν εστάλη email."],
  cs:["Pouze simulace: žádný e-mail se neodesílá.","Otestovat oznámení bez odeslání","Simulace uložena; žádný e-mail nebyl odeslán."],
  sv:["Endast simulering: inga mejl skickas.","Testa aviseringar utan att skicka","Simulering sparad; inga mejl skickades."]
};
export function notificationCopy(locale){
  const [intro,action,done]=copy[locale]||copy[String(locale).split("-")[0]]||copy.fr;
  return {intro,action,done};
}
