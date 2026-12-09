import { ownerStatisticsPanelCopy } from './owner-statistics-panel-copy.js';

const METRICS = [['registrations','registrations'],['profiles','updated_cloud_profiles'],
  ['ai','ai_counter_uses'],['scans','reserved_free_scans']];
// Kept within the authenticated document: no navigation, iframe, storage or new API.
export function createOwnerStatisticsPanel({documentRef = globalThis.document, getSession, getLocale,
  isAuthorized, onForbidden, getTitle, fetchImpl = globalThis.fetch, timeoutMs = 12000} = {}) {
  let dialog = null, content = null, status = null, refresh = null, periodButtons = [],
    request = null, sequence = 0, days = 7, locale = '', copy = null, focusBefore = null;
  const node = (tag, text, className) => {
    const el = documentRef.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  function close({restoreFocus = true} = {}) {
    sequence++; request?.abort(); request = null;
    const old = dialog; dialog = null;
    if (old) { old.replaceChildren(); if (old.open) old.close(); old.remove(); }
    content = status = refresh = null; periodButtons = [];
    if (restoreFocus && focusBefore?.isConnected) focusBefore.focus?.();
    focusBefore = null;
  }
  function allowed() { return Boolean(dialog && isAuthorized() && locale === getLocale()); }
  function paint(data) {
    const number = new Intl.NumberFormat(locale), date = new Intl.DateTimeFormat(locale, {timeZone:'UTC'});
    const cards = node('div', undefined, 'ownerStatsCards');
    for (const [label, key] of METRICS) {
      const card = node('div', undefined, 'notice');
      card.append(node('div', copy[label]), node('strong', number.format(data.metrics[key])));
      cards.append(card);
    }
    content.append(cards, node('p', copy.limits, 'notice'));
    if (data.truncated) content.append(node('p', copy.partial, 'notice warn'));
    const table = node('table'), head = node('thead'), header = node('tr');
    for (const label of ['date', ...METRICS.map(([label])=>label)]) {
      const cell = node('th', copy[label]); cell.scope = 'col'; header.append(cell);
    }
    head.append(header); table.append(head);
    const body = node('tbody');
    for (const row of data.daily) {
      const tr = node('tr'); tr.append(node('td', date.format(new Date(`${row.date}T00:00:00Z`))));
      for (const [,key] of METRICS) tr.append(node('td', number.format(row[key])));
      body.append(tr);
    }
    table.append(body);
    const scroll = node('div', undefined, 'ownerStatsTable'); scroll.tabIndex = 0;
    scroll.setAttribute('role','region'); scroll.setAttribute('aria-label',getTitle(locale));
    scroll.append(table); content.append(scroll);
    content.append(node('p', `${copy.updated} · ${date.format(new Date(data.generated_at))} · UTC`));
  }
  function validData(data, expectedDays) {
    const count = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
    return data?.ok === true && data.period_days === expectedDays && data.metrics &&
      METRICS.every(([,key])=>count(data.metrics[key])) && Array.isArray(data.daily) &&
      data.daily.length === expectedDays && Number.isFinite(Date.parse(data.generated_at)) &&
      data.daily.every(row=>/^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
        Number.isFinite(Date.parse(`${row.date}T00:00:00Z`)) && METRICS.every(([,key])=>count(row[key])));
  }
  async function load() {
    if (!allowed()) { close({restoreFocus:false}); return; }
    request?.abort(); const controller = new AbortController(); request = controller;
    const ticket = ++sequence, session = getSession(), token = session.access_token, owner = session.user.id,
      expectedDays = days;
    content.replaceChildren(); status.textContent = copy.loading;
    dialog.setAttribute('aria-busy','true'); refresh.disabled = true;
    for (const [button, value] of periodButtons) button.setAttribute('aria-pressed', String(value === days));
    const timer = setTimeout(()=>controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(`/api/support?action=admin_analytics&days=${expectedDays}`, {
        method:'GET', cache:'no-store', signal:controller.signal, headers:{Authorization:`Bearer ${token}`}
      });
      if (ticket !== sequence) return;
      if (!allowed() || getSession()?.access_token !== token || getSession()?.user?.id !== owner) {
        close({restoreFocus:false}); return;
      }
      if (response.status === 401 || response.status === 403) { onForbidden(); close({restoreFocus:false}); return; }
      const data = await response.json();
      if (ticket !== sequence) return;
      if (!allowed() || getSession()?.access_token !== token || getSession()?.user?.id !== owner) {
        close({restoreFocus:false}); return;
      }
      if (controller.signal.aborted || !response.ok || !validData(data, expectedDays)) throw new Error('statistics_unavailable');
      paint(data); status.textContent = '';
    } catch {
      if (ticket === sequence && allowed()) { content.replaceChildren(); status.textContent = copy.error; }
    } finally {
      clearTimeout(timer);
      if (ticket === sequence && dialog) { dialog.setAttribute('aria-busy','false'); refresh.disabled = false; request = null; }
    }
  }
  function open() {
    if (!isAuthorized()) return;
    if (dialog) return; // Double taps never launch a second request.
    locale = getLocale(); copy = ownerStatisticsPanelCopy(locale); days = 7;
    focusBefore = documentRef.activeElement;
    dialog = node('dialog', undefined, 'ownerStatsDialog'); dialog.id = 'ownerStatisticsPanel'; dialog.dir = locale === 'ar'?'rtl':'ltr';
    dialog.setAttribute('aria-labelledby','ownerStatisticsTitle');
    const style = node('style', '.ownerStatsDialog{box-sizing:border-box;width:min(94vw,760px);max-height:90dvh;overflow:auto;border:1px solid #326188;border-radius:18px;background:#0a1524;color:#e8f3ff;padding:16px;font:14px system-ui,sans-serif}.ownerStatsDialog::backdrop{background:rgba(2,7,16,.84)}.ownerStatsDialog h2{margin:0;font-size:1.25rem}.ownerStatsToolbar{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.ownerStatsDialog button{min-height:44px;white-space:normal}.ownerStatsDialog button[aria-pressed=true]{outline:2px solid #61a9bd}.ownerStatsCards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ownerStatsCards strong{display:block;font-size:1.8rem;margin-top:8px}.ownerStatsTable{max-width:100%;overflow:auto;overscroll-behavior:contain}.ownerStatsTable table{width:100%;border-collapse:collapse;font-size:.8rem}.ownerStatsTable td,.ownerStatsTable th{padding:10px 8px;border-bottom:1px solid #326188;text-align:start}.ownerStatsDialog :focus-visible{outline:3px solid #61a9bd;outline-offset:2px}');
    const title = node('h2', getTitle(locale)); title.id = 'ownerStatisticsTitle';
    const closeButton = node('button', copy.close, 'smallBtn'); closeButton.type = 'button';
    closeButton.addEventListener('click',()=>close());
    const toolbar = node('div',undefined,'ownerStatsToolbar');
    periodButtons = [7,30].map(value=>{
      const button = node('button',`${new Intl.NumberFormat(locale).format(value)} ${copy.days}`,'smallBtn');
      button.type = 'button'; button.addEventListener('click',()=>{if(days!==value){days=value;void load();}});
      toolbar.append(button); return [button,value];
    });
    refresh = node('button',copy.refresh,'smallBtn'); refresh.type = 'button';
    refresh.addEventListener('click',()=>{if(!refresh.disabled)void load();});
    toolbar.append(refresh);
    status = node('p'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
    content = node('div'); content.id = 'ownerStatisticsContent';
    dialog.append(style,title,closeButton,toolbar,status,content);
    const currentDialog = dialog;
    dialog.addEventListener('cancel',event=>{event.preventDefault();if(dialog===currentDialog)close();});
    dialog.addEventListener('close',()=>{if(dialog===currentDialog)close();});
    documentRef.body.append(dialog);
    dialog.showModal(); closeButton.focus(); void load();
  }
  return {open,close,refresh:load,sync:()=>{if(dialog&&!allowed())close({restoreFocus:false});}};
}
