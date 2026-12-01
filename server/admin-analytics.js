// WarBoost private adoption metrics. Read-only, aggregate-only, owner access.
import { requireUser } from '../lib/auth.js';
import { fetchWithTimeout } from '../lib/http-timeout.js';

const pick = (...names) => names.map(name => String(process.env[name] || '').trim()).find(Boolean) || '';
const supabaseUrl = () => pick('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'VITE_SUPABASE_URL').replace(/\/$/, '');
const serviceKey = () => pick('SUPABASE_SERVICE_ROLE_KEY');
const PAGE_SIZE = 500;
const MAX_ROWS = 10000;

function problem(status, code) {
  return Object.assign(new Error(code), { status, code });
}
function safeDate(input) {
  const date = new Date(input);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : '';
}
function dateStart(days, now = new Date()) {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(midnight - (days - 1) * 86400000).toISOString().slice(0, 10);
}

async function requestRows(table, query, { maxRows = MAX_ROWS } = {}) {
  const base = supabaseUrl(), key = serviceKey();
  if (!base || !key) throw problem(503, 'ANALYTICS_STORAGE_UNAVAILABLE');
  const url = new URL(`${base}/rest/v1/${table}`);
  for (const [name, value] of Object.entries(query)) url.searchParams.set(name, String(value));
  const result = [];
  for (let start = 0; start < maxRows; start += PAGE_SIZE) {
    const response = await fetchWithTimeout(url.toString(), {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        Range: `${start}-${start + PAGE_SIZE - 1}`
      }
    }, 10000);
    if (!response.ok) throw problem(503, 'ANALYTICS_QUERY_UNAVAILABLE');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw problem(503, 'ANALYTICS_INVALID_RESULT');
    result.push(...rows);
    if (rows.length < PAGE_SIZE) return { rows: result, truncated: false };
  }
  return { rows: result, truncated: true };
}

async function requireOwner(user) {
  if (!user?.id || !/^[0-9a-f-]{36}$/i.test(String(user.id))) throw problem(403, 'ADMIN_REQUIRED');
  const answer = await requestRows('warboost_admins', {
    select: 'role', user_id: `eq.${user.id}`, limit: '1'
  }, { maxRows: PAGE_SIZE });
  if (!answer.rows.some(row => row.role === 'owner')) throw problem(403, 'ADMIN_REQUIRED');
}

export function summarizeAdminAnalytics({ registrations, cloudUpdates, aiUsage, scanReservations }, days, now = new Date()) {
  const period = days === 30 ? 30 : 7;
  const dayKeys = Array.from({ length: period }, (_, i) => {
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return new Date(today - (period - 1 - i) * 86400000).toISOString().slice(0, 10);
  });
  const daily = dayKeys.map(date => ({ date, registrations: 0, updated_cloud_profiles: 0, ai_counter_uses: 0, reserved_free_scans: 0 }));
  const byDay = new Map(daily.map(row => [row.date, row]));
  for (const row of registrations.rows) {
    const bucket = byDay.get(safeDate(row.created_at));
    if (bucket) bucket.registrations++;
  }
  for (const row of cloudUpdates.rows) {
    const bucket = byDay.get(safeDate(row.updated_at));
    if (bucket) bucket.updated_cloud_profiles++;
  }
  for (const row of aiUsage.rows) {
    const bucket = byDay.get(String(row.usage_day || ''));
    if (bucket) bucket.ai_counter_uses += Math.max(0, Number(row.used) || 0);
  }
  for (const row of scanReservations.rows) {
    const bucket = byDay.get(String(row.usage_day || ''));
    if (bucket) bucket.reserved_free_scans += Math.max(0, Number(row.reserved) || 0);
  }
  const sum = key => daily.reduce((total, row) => total + row[key], 0);
  return {
    period_days: period,
    generated_at: now.toISOString(),
    timezone: 'UTC',
    metrics: {
      registrations: sum('registrations'),
      updated_cloud_profiles: sum('updated_cloud_profiles'),
      ai_counter_uses: sum('ai_counter_uses'),
      reserved_free_scans: sum('reserved_free_scans')
    },
    daily,
    truncated: [registrations, cloudUpdates, aiUsage, scanReservations].some(result => result.truncated),
    definitions: {
      registrations: 'Nouveaux profils créés, et non connexions réussies.',
      updated_cloud_profiles: 'Profils cloud modifiés pendant la période ; pas des sessions ni des visiteurs uniques.',
      ai_counter_uses: 'Consommations enregistrées par le compteur IA existant, pas une mesure exhaustive des analyses PRO.',
      reserved_free_scans: 'Réservations de scans gratuits, pas des scans terminés ni validés.',
      visitors: 'Visiteurs et pages vues à consulter dans Vercel Analytics ; aucune donnée personnelle exposée.'
    }
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'METHOD_NOT_ALLOWED' });
  try {
    const user = await requireUser(req);
    await requireOwner(user); // Server-side owner privilege, never a UI/email flag.
    if (req.query?.access_only === '1') return res.status(200).json({ ok: true, owner_verified: true });
    const days = String(req.query?.days) === '30' ? 30 : 7;
    const start = dateStart(days);
    const timestamp = `${start}T00:00:00Z`;
    const [registrations, cloudUpdates, aiUsage, scanReservations] = await Promise.all([
      requestRows('profiles', { select: 'created_at', created_at: `gte.${timestamp}`, order: 'created_at.asc' }),
      requestRows('wb1_profiles', { select: 'updated_at', updated_at: `gte.${timestamp}`, order: 'updated_at.asc' }),
      requestRows('warboost_ai_usage', { select: 'usage_day,used', usage_day: `gte.${start}`, order: 'usage_day.asc' }),
      requestRows('wb1_free_scan_daily', { select: 'usage_day,reserved', usage_day: `gte.${start}`, order: 'usage_day.asc' })
    ]);
    return res.status(200).json({
      ok: true,
      ...summarizeAdminAnalytics({ registrations, cloudUpdates, aiUsage, scanReservations }, days)
    });
  } catch (error) {
    const status = [401, 403, 405, 503].includes(Number(error?.status)) ? Number(error.status) : 503;
    return res.status(status).json({
      ok: false,
      error: status === 401 ? 'AUTH_REQUIRED' : status === 403 ? 'ADMIN_REQUIRED' : 'ANALYTICS_UNAVAILABLE'
    });
  }
}
