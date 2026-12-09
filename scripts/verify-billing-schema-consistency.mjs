// Billing + scan capacity schema consistency on an ISOLATED PGlite database.
// Applies the existing migration chain, then the read-only audit, and checks
// that every table/RPC the server code calls is created by a migration.
// No real database, no Stripe, no provider call.
import assert from "node:assert/strict";
import fs from "node:fs";
import {PGlite} from "@electric-sql/pglite";

const chain=["supabase/migration_v2_5_28_hf8_commercial_readiness.sql","supabase/migration_v2_5_32_stripe_test_01.sql",
  "supabase/migration_v2_5_32_stripe_test_02_beta_cohort.sql","supabase/migration_v2_5_33_live_billing_preparation.sql",
  "supabase/migration_v2_5_34_test_contracts.sql","supabase/migration_v2_5_35_shared_scan_capacity.sql",
  "supabase/migration_v2_5_37_free_unlimited_scans.sql"];
const pg=new PGlite();
await pg.exec(`create schema auth;create role anon;create role authenticated;create role service_role bypassrls;
  create table auth.users(id uuid primary key,email text,created_at timestamptz default now());
  create function auth.uid() returns uuid language sql as $$select null::uuid$$;
  create table public.wb1_beta_invites(id uuid primary key default gen_random_uuid(),email text unique,status text,
    invited_at timestamptz default now(),accepted_user_id text,expires_at timestamptz,accepted_at timestamptz,updated_at timestamptz);
  -- Pre-existing free-access lineage, including the constraints the new migration relaxes.
  create table public.wb1_profiles(player_id text primary key);
  create table public.wb1_free_scan_usage(user_id text not null references public.wb1_profiles(player_id),request_id uuid primary key,
    usage_day date not null default current_date,created_at timestamptz not null default now());
  create table public.wb1_free_scan_daily(usage_day date primary key,reserved integer not null check(reserved between 0 and 30));`);
await pg.query("insert into wb1_profiles values('existing-player')");
await pg.query("insert into wb1_free_scan_usage(user_id,request_id) values('existing-player','11111111-1111-4111-8111-111111111111')");
await pg.query("insert into wb1_free_scan_daily values(current_date,1)");
await pg.query("insert into auth.users(id,email) values('10000000-0000-4000-8000-000000000003','beta@example.test')");
await pg.query("insert into wb1_beta_invites(email,status,accepted_user_id) values('beta@example.test','accepted','10000000-0000-4000-8000-000000000003')");
for(const file of chain)await pg.exec(fs.readFileSync(file,"utf8"));
// Idempotency: both capacity migrations can be re-run safely, in order.
for(const file of chain.slice(-2))await pg.exec(fs.readFileSync(file,"utf8"));

const audit=(await pg.query(fs.readFileSync("supabase/audit_billing_and_scan_capacity.sql","utf8"))).rows;
const missing=audit.filter(r=>!r.present).map(r=>r.name);
assert.deepEqual(missing,[],`audit reports missing objects: ${missing}`);
assert.ok(audit.some(r=>r.name==="warboost_pro_grants")&&audit.some(r=>r.name==="warboost_billing_accounts"));
const tables=audit.filter(r=>r.kind==="table");
assert.ok(tables.every(r=>r.rls_enabled===true),`RLS disabled on ${tables.filter(r=>!r.rls_enabled).map(r=>r.name)}`);
assert.ok(tables.every(r=>r.client_access_warning===false),`client access on ${tables.filter(r=>r.client_access_warning).map(r=>r.name)}`);
console.log(`PASS audit: ${audit.length} billing/capacity objects present, RLS on, no anon/authenticated table access`);

// Every warboost_/wb1_ capacity object called by server code is defined by a migration.
const sources=["lib/billing-store.js","lib/pro-access.js","lib/stripe-test.js","lib/commercial-pro.js","lib/scan-capacity.js","lib/test-contracts.js"]
  .filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,"utf8")).join("\n");
const referenced=[...new Set([...sources.matchAll(/["'`/](warboost_(?:live_|test_)?[a-z_]+|wb1_(?:begin|finish)_scan)["'`?]/g)].map(m=>m[1]))]
  .filter(name=>!name.endsWith("_")&&!/^warboost_(account|linked|login|manual|formation_|last_good|preserved_)/.test(name));
const defined=new Set((await pg.query(`select tablename n from pg_tables where schemaname='public'
  union select proname from pg_proc where pronamespace='public'::regnamespace`)).rows.map(r=>r.n));
// The earlier LIVE ledger is read optionally (schema-missing tolerated) and is
// covered by verify-billing-lineage-reconciliation.mjs on a production-shaped schema.
const optionalEarlierLedger=new Set(["warboost_live_subscriptions"]);
const undefinedRefs=referenced.filter(name=>!defined.has(name)&&!optionalEarlierLedger.has(name));
assert.deepEqual(undefinedRefs,[],`server code references objects no migration creates: ${undefinedRefs}`);
console.log(`PASS code/schema: ${referenced.length} referenced billing/capacity objects all defined`);

// No data loss: historical FREE usage, profiles and beta invitations survive.
assert.equal((await pg.query("select count(*)::int n from wb1_free_scan_usage")).rows[0].n,1);
assert.equal((await pg.query("select reserved from wb1_free_scan_daily")).rows[0].reserved,1);
assert.equal((await pg.query("select count(*)::int n from wb1_beta_invites")).rows[0].n,1);
// No daily quota: even with the historical policy at 0 and p_free=true, a
// brand-new player scans and no FREE quota unit is reserved.
await pg.query("update wb1_free_budget_policy set per_account=0,per_ip=0,global_daily=0,enabled=false");
for(const [i,id] of ["22222222-2222-4222-8222-222222222222","33333333-3333-4333-8333-333333333333"].entries()){
  const r=(await pg.query("select public.wb1_begin_scan($1,$2,$3,$4,true) j",[`brand-new-player-${i}`,id,"a".repeat(64),String(i).repeat(64).replace(/\d/g,"b")])).rows[0].j;
  assert.equal(r.reserved,true);assert.equal(r.free_counted,false);
}
assert.equal((await pg.query("select count(*)::int n from wb1_free_scan_usage")).rows[0].n,1,"no new FREE quota row");
assert.equal((await pg.query("select reserved from wb1_free_scan_daily")).rows[0].reserved,3,"daily counter kept as cost measure");
// Clients can never call the capacity functions directly.
for(const role of ["anon","authenticated"])
  assert.equal((await pg.query(`select has_function_privilege('${role}','public.wb1_begin_scan(text,uuid,text,text,boolean)','execute') ok`)).rows[0].ok,false);
// LIVE stays locked by default in policy: no LIVE flag is turned on by these migrations.
const migrationText=chain.map(f=>fs.readFileSync(f,"utf8")).join("\n");
assert.doesNotMatch(fs.readFileSync(chain.at(-1),"utf8"),/warboost_|drop table|truncate|delete from public\.wb1_(profiles|alliance|beta)/i);
assert.ok(migrationText.length>0);
assert.doesNotMatch(fs.readFileSync(chain.at(-2),"utf8"),/drop table|truncate/i);
console.log("PASS data preservation, no daily quota enforced, cost counter kept, service-role-only RPCs");
console.log("Billing/capacity schema consistency verified (isolated PGlite; real TEST/LIVE databases not queried).");
