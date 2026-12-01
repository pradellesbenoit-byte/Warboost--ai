import { createOwnerStatisticsPanel } from './owner-statistics-panel.js';
// Presentation grant only, never persisted. The statistics API checks owner again.
const COPY = {
  fr: ['Statistiques', 'Ouvrir les statistiques privées de WarBoost', 'Retour à WarBoost'],
  'en-GB': ['Statistics', 'Open private WarBoost statistics', 'Back to WarBoost'],
  'en-US': ['Statistics', 'Open private WarBoost statistics', 'Back to WarBoost'],
  es: ['Estadísticas', 'Abrir las estadísticas privadas de WarBoost', 'Volver a WarBoost'],
  it: ['Statistiche', 'Apri le statistiche private di WarBoost', 'Torna a WarBoost'],
  de: ['Statistiken', 'Private WarBoost-Statistiken öffnen', 'Zurück zu WarBoost'],
  pt: ['Estatísticas', 'Abrir as estatísticas privadas do WarBoost', 'Voltar ao WarBoost'],
  nl: ['Statistieken', 'Privéstatistieken van WarBoost openen', 'Terug naar WarBoost'],
  zh: ['统计数据', '打开 WarBoost 私人统计数据', '返回 WarBoost'],
  ja: ['統計', 'WarBoost の非公開統計を開く', 'WarBoost に戻る'],
  ru: ['Статистика', 'Открыть закрытую статистику WarBoost', 'Вернуться в WarBoost'],
  ar: ['الإحصاءات', 'فتح إحصاءات WarBoost الخاصة', 'العودة إلى WarBoost'],
  pl: ['Statystyki', 'Otwórz prywatne statystyki WarBoost', 'Wróć do WarBoost'],
  tr: ['İstatistikler', 'Özel WarBoost istatistiklerini aç', 'WarBoost’a dön'],
  ko: ['통계', 'WarBoost 비공개 통계 열기', 'WarBoost로 돌아가기'],
  vi: ['Thống kê', 'Mở thống kê riêng tư của WarBoost', 'Quay lại WarBoost'],
  th: ['สถิติ', 'เปิดสถิติส่วนตัวของ WarBoost', 'กลับไปที่ WarBoost'],
  id: ['Statistik', 'Buka statistik privat WarBoost', 'Kembali ke WarBoost'],
  uk: ['Статистика', 'Відкрити приватну статистику WarBoost', 'Повернутися до WarBoost'],
  ro: ['Statistici', 'Deschide statisticile private WarBoost', 'Înapoi la WarBoost'],
  el: ['Στατιστικά', 'Άνοιγμα ιδιωτικών στατιστικών WarBoost', 'Επιστροφή στο WarBoost'],
  cs: ['Statistiky', 'Otevřít soukromé statistiky WarBoost', 'Zpět do WarBoost'],
  sv: ['Statistik', 'Öppna privat WarBoost-statistik', 'Tillbaka till WarBoost']
};
export const ownerStatisticsCopy = locale => COPY[locale] || COPY['en-GB'];

export function createOwnerStatisticsMenu({ host, getSession, getLocale, fetchImpl = globalThis.fetch,
  documentRef = globalThis.document, now = Date.now, timeoutMs = 8000 } = {}) {
  let scope = '', generation = 0, granted = false, checked = false, pending = null, controller = null, expiryTimer = null;
  const validSession = session => Boolean(session?.user?.id && session?.access_token &&
    Number(session.expires_at) * 1000 > now());
  const key = session => validSession(session) ? `${session.user.id}|${session.access_token}` : '';
  const authorized = () => Boolean(documentRef?.visibilityState !== 'hidden' && granted && scope && key(getSession()) === scope);
  const panel = createOwnerStatisticsPanel({documentRef,getSession,getLocale,fetchImpl,timeoutMs,
    isAuthorized:authorized,onForbidden:reset,getTitle:locale=>ownerStatisticsCopy(locale)[0]});
  function remove() { host?.replaceChildren(); }
  function reset() {
    generation++; controller?.abort(); controller = null;
    panel.close({restoreFocus:false});
    clearTimeout(expiryTimer); expiryTimer = null;
    scope = ''; granted = false; checked = false; pending = null; remove();
  }
  function render() {
    remove();
    if (!host || !granted || !scope || key(getSession()) !== scope) return;
    const locale = getLocale(), copy = ownerStatisticsCopy(locale), link = documentRef.createElement('button');
    link.id = 'ownerStatisticsLink'; link.className = 'smallBtn';
    link.type = 'button'; // No document navigation: works within Android standalone PWA.
    link.textContent = `📊 ${copy[0]}`; link.setAttribute('aria-label', copy[1]);
    link.setAttribute('aria-haspopup','dialog');
    link.dir = locale === 'ar' ? 'rtl' : 'ltr';
    link.style.cssText = 'display:flex;align-items:center;min-height:44px;margin-top:12px;text-decoration:none';
    link.addEventListener('click', event => {
      event.preventDefault();
      if (!authorized()) { reset(); return; }
      panel.open();
    });
    host.append(link);
  }
  function update() {
    if (documentRef?.visibilityState === 'hidden') { reset(); return Promise.resolve(); }
    panel.sync();
    const session = getSession(), next = key(session);
    if (next !== scope) { reset(); scope = next; }
    if (!scope) { remove(); return Promise.resolve(); }
    if (granted) { render(); return Promise.resolve(); }
    if (pending) return pending;
    // A failed check stays closed until a fresh session or explicit revalidation.
    if (checked) return Promise.resolve();
    checked = true;
    const ticket = generation, requestScope = scope;
    controller = new AbortController();
    const requestController = controller, signal = requestController.signal;
    const timer = setTimeout(() => requestController.abort(), timeoutMs);
    const task = (async () => {
      try {
        const response = await fetchImpl('/api/support?action=admin_analytics&access_only=1', {
          method: 'GET', cache: 'no-store', signal,
          headers: { Authorization: `Bearer ${session.access_token}` }
        });
        const body = await response.json();
        if (signal.aborted || ticket !== generation || key(getSession()) !== requestScope) return;
        granted = response.status === 200 && body?.ok === true && body?.owner_verified === true;
        if (granted) expiryTimer = setTimeout(reset, Math.min(2147483647, Math.max(0, Number(session.expires_at) * 1000 - now())));
      } catch { if (ticket === generation) granted = false; }
      finally {
        clearTimeout(timer);
        if (ticket === generation) { pending = null; render(); }
      }
    })();
    pending = task;
    return task;
  }
  return { update, reset, closePanel:()=>panel.close({restoreFocus:false}) };
}
