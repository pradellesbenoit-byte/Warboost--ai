// Billing lineage reconciliation, offline only (PGlite + mocked PostgREST).
// 1) A schema shaped like the production metadata audited read-only on 5 Dec 2026
//    (earlier LIVE ledger present, warboost_pro_grants/warboost_billing_accounts
//    absent) accepts the manual chain v2_5_32 → v2_5_36 without losing a row.
// 2) PRO entitlement reads verified paid LIVE rows from both ledgers.
// No real database, no Stripe, no paid call.
import assert from "node:assert/strict";
import fs from "node:fs";
import {PGlite} from "@electric-sql/pglite";

const LIVE_PRICE="price_live_fixture",LIVE_PRODUCT="prod_live_fixture";
const paidUser="20000000-0000-4000-8000-000000000001",testUser="20000000-0000-4000-8000-000000000002";
const pg=new PGlite();
await pg.exec(`create schema auth;create role anon;create role authenticated;create role service_role bypassrls;
  create table auth.users(id uuid primary key,email text,created_at timestamptz default now());
  create function auth.uid() returns uuid language sql as $$select null::uuid$$;
  create table public.wb1_beta_invites(id uuid primary key default gen_random_uuid(),email text unique,status text,
    invited_at timestamptz default now(),accepted_user_id text,expires_at timestamptz,accepted_at timestamptz,updated_at timestamptz);
  -- Production-shaped tables (columns from the read-only metadata audit).
  create table public.warboost_subscriptions(user_id uuid primary key references auth.users(id),stripe_customer_id text,
    stripe_subscription_id text,stripe_price_id text,plan text not null default 'free',status text not null default 'inactive',
    cancel_at_period_end boolean not null default false,current_period_end timestamptz,updated_at timestamptz not null default now());
  create table public.warboost_live_billing_accounts(user_id uuid primary key references auth.users(id),stripe_customer_id text unique,
    reconcile_token uuid,reconcile_until timestamptz,created_at timestamptz not null default now());
  create table public.warboost_live_subscriptions(user_id uuid primary key references auth.users(id),stripe_customer_id text not null,
    stripe_subscription_id text not null unique,stripe_price_id text,stripe_product_id text,plan text not null,status text not null,
    cancel_at_period_end boolean not null default false,current_period_end timestamptz,livemode boolean not null default true check(livemode),
    provider_event_created bigint,provider_event_id text,updated_at timestamptz not null default now());
  create table public.warboost_live_checkout_attempts(user_id uuid primary key references auth.users(id),nonce uuid not null default gen_random_uuid(),
    state text not null default 'creating',session_id text unique,checkout_url text,expires_at timestamptz not null,lease_until timestamptz,created_at timestamptz not null default now());
  create table public.warboost_live_commercial_consents(consent_event_id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),
    consent_version text not null,terms_url text not null,privacy_url text not null,billing_country text not null,accepted_at timestamptz not null default now());
  create table public.warboost_live_billing_events(event_id text primary key,event_type text not null,processed boolean not null default false,
    processing_status text not null default 'pending',customer_id text,subscription_id text,user_id uuid,provider_created bigint,processing_token uuid,
    lease_until timestamptz,attempts integer not null default 0,error_code text,received_at timestamptz not null default now(),processed_at timestamptz,updated_at timestamptz not null default now());
  create table public.wb1_free_budget_policy(singleton boolean primary key default true check(singleton),enabled boolean not null default true,
    per_account integer not null default 3,global_daily integer not null default 30,per_ip integer not null default 10,updated_at timestamptz not null default now());
  create table public.wb1_free_scan_usage(user_id text not null,request_id uuid primary key,usage_day date not null default current_date,created_at timestamptz not null default now());
  create table public.wb1_free_scan_daily(usage_day date primary key,reserved integer not null check(reserved between 0 and 30));
  create table public.wb1_free_scan_ip_daily(usage_day date not null,ip_digest text not null,reserved integer not null,primary key(usage_day,ip_digest));
  insert into public.wb1_free_budget_policy(singleton) values(true);`);
await pg.query("insert into auth.users(id,email) values($1,'paid@example.test'),($2,'tester@example.test')",[paidUser,testUser]);
await pg.query("insert into warboost_live_billing_accounts(user_id,stripe_customer_id) values($1,'cus_live_fixture')",[paidUser]);
await pg.query(`insert into warboost_live_subscriptions(user_id,stripe_customer_id,stripe_subscription_id,stripe_price_id,stripe_product_id,
  plan,status,current_period_end,provider_event_created) values($1,'cus_live_fixture','sub_live_fixture',$2,$3,'pro','active',now()+interval '20 days',100)`,
  [paidUser,LIVE_PRICE,LIVE_PRODUCT]);
await pg.query("insert into warboost_subscriptions(user_id,stripe_subscription_id,plan,status) values($1,'sub_test_fixture','pro','active')",[testUser]);
await pg.query("insert into wb1_free_scan_usage(user_id,request_id) values('existing','11111111-1111-4111-8111-111111111111')");

const chain=["supabase/migration_v2_5_28_hf8_commercial_readiness.sql","supabase/migration_v2_5_32_stripe_test_01.sql",
  "supabase/migration_v2_5_32_stripe_test_02_beta_cohort.sql","supabase/migration_v2_5_33_live_billing_preparation.sql",
  "supabase/migration_v2_5_34_test_contracts.sql","supabase/migration_v2_5_35_shared_scan_capacity.sql",
  "supabase/migration_v2_5_36_billing_lineage_reconciliation.sql","supabase/migration_v2_5_37_free_unlimited_scans.sql"];
for(const file of chain){
  try{await pg.exec(fs.readFileSync(file,"utf8"))}catch(error){throw new Error(`${file} failed on production-shaped schema: ${error.message}`)}
}
await pg.exec(fs.readFileSync(chain.at(-1),"utf8"));// re-runnable
const one=async(sql,params=[])=>(await pg.query(sql,params)).rows[0];
assert.equal((await one("select count(*)::int n from warboost_live_subscriptions")).n,1,"earlier ledger untouched");
assert.equal((await one("select count(*)::int n from warboost_live_billing_accounts")).n,1);
assert.equal((await one("select stripe_live_customer_id c from warboost_billing_accounts where user_id=$1",[paidUser])).c,"cus_live_fixture");
const copied=await one("select * from warboost_subscriptions where user_id=$1",[paidUser]);
assert.equal(copied.livemode,true);assert.equal(copied.stripe_subscription_id,"sub_live_fixture");assert.equal(copied.stripe_product_id,LIVE_PRODUCT);
const keptTest=await one("select * from warboost_subscriptions where user_id=$1",[testUser]);
assert.equal(keptTest.stripe_subscription_id,"sub_test_fixture");assert.equal(keptTest.livemode,null,"existing rows are never rewritten");
assert.equal((await one("select count(*)::int n from wb1_free_scan_usage")).n,1);
const audit=(await pg.query(fs.readFileSync("supabase/audit_billing_and_scan_capacity.sql","utf8"))).rows;
assert.deepEqual(audit.filter(r=>!r.present).map(r=>r.name),[]);
console.log(`PASS production-shaped schema: chain v2_5_28→v2_5_36 applies, ${audit.length} audited objects present, no row lost or rewritten`);

// Entitlement against a mocked PostgREST shaped like production before the migrations.
process.env.SUPABASE_URL="https://fixture.invalid";process.env.SUPABASE_SERVICE_ROLE_KEY="fixture-service-key";
process.env.STRIPE_LIVE_PRICE_PRO_MONTHLY=LIVE_PRICE;process.env.STRIPE_LIVE_PRODUCT_PRO=LIVE_PRODUCT;
process.env.WARBOOST_COMMERCIAL_MODE="off";
let ledgers={};const calls=[];
globalThis.fetch=async(url)=>{
  const path=String(url).replace("https://fixture.invalid/rest/v1/","");calls.push(path);
  const table=path.split("?")[0];
  if(table==="warboost_pro_grants")return new Response(JSON.stringify({code:"PGRST205"}),{status:404});
  if(table in ledgers)return new Response(JSON.stringify(ledgers[table]?[ledgers[table]]:[]),{status:200});
  if(table.startsWith("rpc/"))return new Response(JSON.stringify({code:"PGRST202"}),{status:404});
  return new Response("[]",{status:200});
};
const {entitlementForUser}=await import("../lib/pro-access.js");
const user={id:paidUser,email:"paid@example.test"};
const future=new Date(Date.now()+20*864e5).toISOString(),past=new Date(Date.now()-864e5).toISOString();
const live={user_id:paidUser,stripe_subscription_id:"sub_live_fixture",stripe_price_id:LIVE_PRICE,stripe_product_id:LIVE_PRODUCT,
  plan:"pro",status:"active",current_period_end:future,livemode:true,provider_event_created:100};
const cases=[
  ["verified paid LIVE row in the earlier ledger grants PRO even without warboost_pro_grants",{warboost_subscriptions:null,warboost_live_subscriptions:live},"PRO_PAID"],
  ["LIVE row with another price is not verified",{warboost_subscriptions:null,warboost_live_subscriptions:{...live,stripe_price_id:"price_other"}},"FREE"],
  ["expired LIVE period is not PRO",{warboost_subscriptions:null,warboost_live_subscriptions:{...live,current_period_end:past}},"FREE"],
  ["past_due LIVE subscription is not PRO",{warboost_subscriptions:null,warboost_live_subscriptions:{...live,status:"past_due"}},"FREE"],
  ["newer cancellation in the current ledger wins over an older active copy",{warboost_subscriptions:{...live,status:"canceled",provider_event_created:200},warboost_live_subscriptions:live},"FREE"],
  ["production row without livemode (unverified mode) never grants PRO",{warboost_subscriptions:{...live,livemode:undefined,stripe_product_id:undefined},warboost_live_subscriptions:null},"FREE"],
  ["verified paid LIVE row in the current ledger grants PRO",{warboost_subscriptions:{...live,provider_event_created:300},warboost_live_subscriptions:null},"PRO_PAID"]
];
for(const [name,state,tier] of cases){
  ledgers=state;const result=await entitlementForUser(user);
  assert.equal(result.tier,tier,name);
  if(tier==="PRO_PAID"){assert.equal(result.reason,"stripe_live_subscription");assert.equal(result.billing_test,false)}
  console.log(`PASS ${name}`);
}
assert.ok(calls.every(path=>!/stripe\.com/.test(path)));
delete process.env.STRIPE_LIVE_PRICE_PRO_MONTHLY;ledgers={warboost_subscriptions:null,warboost_live_subscriptions:live};
assert.equal((await entitlementForUser(user)).tier,"FREE","without configured LIVE price/product nothing is verified (fail closed)");
console.log("PASS missing LIVE price configuration fails closed");
console.log("Billing lineage reconciliation verified offline (PGlite + mocked PostgREST; no Stripe, no real database write).");
