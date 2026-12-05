import { createWarBoostSupabaseAuthClient } from './lib/browser-auth.js';
import { ownerStatisticsCopy } from './lib/owner-statistics-menu.js';
import { resolveLanguage } from './i18n.js';

const get = selector => document.querySelector(selector);
let languageChoice = 'auto';
try { languageChoice = localStorage.getItem('warboost_v12_language') || 'auto'; } catch {}
const activeLocale = resolveLanguage(languageChoice);
get('#statsBack').textContent = ownerStatisticsCopy(activeLocale)[2];
let accessToken = null;
let client = null;
let requestId = 0;
const status = (message, error = false) => {
  const node = get('#statsStatus');
  node.textContent = message;
  node.classList.toggle('analyticsError', error);
};
const format = value => new Intl.NumberFormat('fr-FR').format(Number(value) || 0);

function show(data) {
  const labels = [
    ['registrations', 'Inscriptions', 'Profils créés sur la période'],
    ['updated_cloud_profiles', 'Profils cloud actualisés', 'Ce ne sont pas des connexions uniques'],
    ['ai_counter_uses', 'Usages IA comptabilisés', 'Compteur existant, couverture partielle possible'],
    ['reserved_free_scans', 'Scans lancés', 'Mesure de coût OCR, pas un nombre de scans réussis']
  ];
  const cards = get('#statsCards');
  cards.replaceChildren();
  for (const [key, title, description] of labels) {
    const card = document.createElement('div'); card.className = 'analyticsCard';
    const label = document.createElement('div'); label.className = 'analyticsLabel'; label.textContent = title;
    const value = document.createElement('div'); value.className = 'analyticsValue'; value.textContent = format(data.metrics[key]);
    const note = document.createElement('div'); note.className = 'analyticsNote'; note.textContent = description;
    card.append(label, value, note);cards.append(card);
  }
  const timeline = get('#statsTimeline');timeline.replaceChildren();
  const max = Math.max(1, ...data.daily.map(row => Number(row.registrations) || 0));
  for (const item of data.daily) {
    const row = document.createElement('div');row.className = 'analyticsRow';
    const day = document.createElement('span');day.textContent = item.date.slice(5);
    const bar = document.createElement('div');bar.className = 'analyticsBar';
    const fill = document.createElement('div');fill.className = 'analyticsFill';
    fill.style.width = `${Math.max(0, Math.min(100, 100 * Number(item.registrations) / max))}%`;
    bar.append(fill);
    const count = document.createElement('strong');count.textContent = format(item.registrations);
    row.append(day, bar, count);timeline.append(row);
  }
  const info = get('#statsDefinitions');info.replaceChildren();
  for (const description of Object.values(data.definitions || {})) {
    const line = document.createElement('p');line.textContent = description;info.append(line);
  }
  if (data.truncated) {const warn = document.createElement('p');warn.className = 'analyticsWarn';warn.textContent = 'Nombre de lignes trop élevé : certaines statistiques sont partielles.';info.prepend(warn);}
  get('#statsUpdated').textContent = `Données agrégées · UTC · Mise à jour ${new Date(data.generated_at).toLocaleString('fr-FR')} · Aucun compte individuel affiché`;
  get('#statsContent').hidden = false;
}
async function load() {
  const id = ++requestId;
  get('#statsContent').hidden = true;
  const button = get('#statsRefresh');button.disabled = true;
  status('Chargement des statistiques privées…');
  try {
    if (!accessToken) throw new Error('Connectez-vous à WarBoost avec le compte propriétaire sur ce même domaine.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let response;
    try {
      response = await fetch(`/api/support?action=admin_analytics&days=${get('#statsPeriod').value}`, {
        method: 'GET',cache: 'no-store',signal:controller.signal,
        headers: {Authorization:`Bearer ${accessToken}`}
      });
    } finally {clearTimeout(timer);}
    if (id !== requestId) return;
    const body = await response.json().catch(() => ({}));
    if (id !== requestId) return;
    if (response.status === 403) throw new Error('Accès réservé au propriétaire WarBoost.');
    if (response.status === 401) throw new Error('Session expirée : reconnectez-vous à WarBoost.');
    if (!response.ok || !body.ok) throw new Error('Statistiques indisponibles pour le moment. Aucun chiffre estimé ne sera affiché.');
    show(body);
    status(`Statistiques chargées · ${body.period_days} jours`);
  } catch (error) {
    if (id !== requestId) return;
    get('#statsContent').hidden = true;
    status(error?.message || 'Impossible de charger les statistiques.', true);
  } finally {if (id === requestId) button.disabled = false;}
}
async function initialize() {
  try {
    const result = await fetch('/api/cloud-config', {cache:'no-store'});
    const config = await result.json();
    if (!result.ok || !config?.configured) throw new Error('Connexion cloud indisponible.');
    client = createWarBoostSupabaseAuthClient({url:config.url,key:config.key,requestTimeoutMs:12000});
    const session = await client.auth.getSession();
    accessToken = session.data?.session?.access_token || null;
    client.auth.onAuthStateChange((_event, nextSession) => {
      accessToken = nextSession?.access_token || null;
      void load();
    });
    await load();
  } catch (error) {status(error.message || 'Connexion cloud indisponible.', true);}
}
get('#statsRefresh').addEventListener('click', () => {void load();});
get('#statsPeriod').addEventListener('change', () => {void load();});
void initialize();
