import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createOwnerStatisticsMenu, ownerStatisticsCopy } from '../lib/owner-statistics-menu.js';
import { LANGUAGES } from '../i18n.js';

class Element {
  constructor() { this.children = []; this.attrs = {}; this.events = {}; this.style = {}; }
  replaceChildren() { this.children = []; }
  append(node) { this.children.push(node); }
  setAttribute(key, value) { this.attrs[key] = value; }
  addEventListener(key, callback) { this.events[key] = callback; }
}
const session = id => ({ user: { id, role: 'owner', email: 'not-an-authorization@example.invalid' },
  access_token: `synthetic-${id}`, expires_at: (Date.now() + 60000) / 1000 });
const response = (status, body) => ({ status, json: async () => body });
function fixture(fetchImpl) {
  const host = new Element();
  const state = { session: session('a'), locale: 'fr' };
  let calls = 0;
  const controller = createOwnerStatisticsMenu({ host, getSession: () => state.session,
    getLocale: () => state.locale, documentRef: { createElement: () => new Element() },
    fetchImpl: async (url, options) => {
      calls++;
      assert.equal(url, '/api/support?action=admin_analytics&access_only=1');
      assert.equal(options.method, 'GET'); assert.equal(options.cache, 'no-store');
      assert.equal(options.headers.Authorization, `Bearer ${state.session.access_token}`);
      return fetchImpl(url, options);
    }, timeoutMs: 15 });
  return { host, state, controller, get calls() { return calls; } };
}
let count = 0;
async function test(name, run) { await run(); count++; console.log(`PASS ${name}`); }
await test('guest and expired sessions: absent from DOM, no request', async () => {
  const f = fixture(() => { throw Error('must not request'); });
  for (const candidate of [null, {user:{id:'a',role:'owner'}}, {...session('a'),expires_at:1}]) {
    f.state.session = candidate; await f.controller.update(); assert.equal(f.host.children.length, 0);
  }
  assert.equal(f.calls, 0); f.controller.reset();
});
await test('owner: no flash before server proof, same-origin mobile link and all 23 locale labels', async () => {
  let resolve;
  const f = fixture(() => new Promise(r => { resolve = r; }));
  const before = JSON.stringify(f.state);
  const pending = f.controller.update(); assert.equal(f.host.children.length, 0);
  resolve(response(200, {ok:true,owner_verified:true})); await pending;
  assert.equal(f.host.children[0].href, undefined);
  assert.equal(f.host.children[0].type, 'button');
  assert.equal(f.host.children[0].attrs['aria-haspopup'], 'dialog');
  assert.match(f.host.children[0].style.cssText, /min-height:44px/);
  const locales = LANGUAGES.map(([code]) => code).filter(code => code !== 'auto');
  assert.equal(locales.length, 23);
  for (const locale of locales) {
    f.state.locale = locale; await f.controller.update();
    const link = f.host.children[0], copy = ownerStatisticsCopy(locale);
    assert.equal(link.textContent, `📊 ${copy[0]}`); assert.equal(link.attrs['aria-label'], copy[1]);
    assert.equal(link.dir, locale === 'ar' ? 'rtl' : 'ltr');
  }
  assert.equal(f.calls, 1, 'language changes do not repeat authorization calls');
  f.state.locale = 'fr'; assert.equal(JSON.stringify(f.state), before); f.controller.reset();
});
await test('401/403/503, missing proof and network failure never expose link or retry-loop', async () => {
  for (const answer of [response(401,{}),response(403,{}),response(503,{}),
    response(200,{ok:true}),response(200,{ok:true,owner_verified:'true'}),null]) {
    const f = fixture(async () => { if (!answer) throw Error('offline'); return answer; });
    await f.controller.update(); await f.controller.update();
    assert.equal(f.host.children.length, 0); assert.equal(f.calls, 1); f.controller.reset();
  }
});
await test('logout/account change immediately removes grant and ignores delayed old-owner response', async () => {
  let resolve;
  const f = fixture(() => new Promise(r => { resolve = r; }));
  const pending = f.controller.update();
  f.state.session = null; await f.controller.update();
  resolve(response(200,{ok:true,owner_verified:true})); await pending;
  assert.equal(f.host.children.length, 0);
  f.state.session = session('b');
  const next = f.controller.update(); assert.equal(f.host.children.length, 0);
  resolve(response(403,{})); await next; assert.equal(f.host.children.length, 0);
  f.controller.reset();
});
await test('stale click refused; logout/reconnect and PWA reset require fresh server proof', async () => {
  const f = fixture(async () => response(200,{ok:true,owner_verified:true}));
  await f.controller.update();
  const link = f.host.children[0]; let prevented = false;
  f.state.session = session('b');
  link.events.click({preventDefault(){prevented=true;}});
  assert.equal(prevented,true); assert.equal(f.host.children.length,0);
  await f.controller.update(); assert.equal(f.calls,2);
  f.controller.reset(); assert.equal(f.host.children.length,0);
  await f.controller.update(); assert.equal(f.calls,3); f.controller.reset();
});
await test('timeout fails closed without a second request', async () => {
  const f = fixture((_url,{signal}) => new Promise((_resolve,reject) =>
    signal.addEventListener('abort',()=>reject(new Error('timeout')))));
  await f.controller.update(); await f.controller.update();
  assert.equal(f.host.children.length,0); assert.equal(f.calls,1); f.controller.reset();
});
await test('app wiring, shared Auth storage, guarded server route and safe dashboard return', async () => {
  const app = await readFile('app.js','utf8'), dashboard = await readFile('admin-analytics.js','utf8');
  assert.match(app,/getSession:\(\)=>cloudSession,getLocale:\(\)=>lang/);
  assert.match(app,/pagehide",\(\)=>ownerStatisticsMenu.reset\(\)/);
  assert.match(app,/visibilityState==="hidden"\)ownerStatisticsMenu.reset/);
  assert.match(dashboard,/createWarBoostSupabaseAuthClient/);
  assert.match(await readFile('admin-analytics.html','utf8'),/id="statsBack" href="\/"/);
  assert.match(dashboard,/get\('#statsContent'\).hidden = true/);
});
console.log(`PASS ${count} owner statistics menu scenarios; 23 locales; synthetic DOM/sessions, no customer data or writes.`);
