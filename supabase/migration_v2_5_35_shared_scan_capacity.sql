-- WarBoost V2.5.35 — shared scan capacity across every Vercel instance.
-- PREPARATION ONLY: apply MANUALLY, first to an isolated TEST database, then to
-- production only after separate approval. Idempotent and additive:
--   * no table drop, no row deletion of player/alliance/billing data;
--   * compatible with the FREE budget tables/function already prepared in the
--     free-access lineage (wb1_free_scan_usage, wb1_free_scan_daily,
--     wb1_free_budget_policy, wb1_free_scan_ip_daily, wb1_reserve_free_scan_v2);
--   * no canonical alliance, rank, PRO grant, Stripe or auth.users change.
-- Every adjustable limit lives in wb1_free_budget_policy (one row), so an
-- administrator can raise/lower it with one UPDATE and no redeploy.
begin;
set local lock_timeout='5s';
set local statement_timeout='15s';

create table if not exists public.wb1_free_scan_usage (
  user_id text not null,
  request_id uuid primary key,
  usage_day date not null default (now() at time zone 'UTC')::date,
  created_at timestamptz not null default now()
);
-- New players may scan before their first profile save. A profile foreign key
-- would refuse their first FREE scan; dropping the constraint keeps every row.
alter table public.wb1_free_scan_usage drop constraint if exists wb1_free_scan_usage_user_id_fkey;
create index if not exists wb1_free_scan_usage_day on public.wb1_free_scan_usage(usage_day,user_id);

create table if not exists public.wb1_free_scan_daily (
  usage_day date primary key,
  reserved integer not null
);
-- An earlier preparation hard-coded "between 0 and 30"; the cap now lives in the policy row.
alter table public.wb1_free_scan_daily drop constraint if exists wb1_free_scan_daily_reserved_check;
alter table public.wb1_free_scan_daily add constraint wb1_free_scan_daily_reserved_check check(reserved>=0);

create table if not exists public.wb1_free_budget_policy(
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default true,
  per_account integer not null default 3 check(per_account between 0 and 100),
  global_daily integer not null default 30 check(global_daily between 0 and 100000),
  per_ip integer not null default 10 check(per_ip between 0 and 1000),
  updated_at timestamptz not null default now()
);
alter table public.wb1_free_budget_policy add column if not exists max_active_scans integer not null default 40;
alter table public.wb1_free_budget_policy add column if not exists max_active_per_user integer not null default 3;
alter table public.wb1_free_budget_policy drop constraint if exists wb1_free_budget_policy_active_check;
alter table public.wb1_free_budget_policy add constraint wb1_free_budget_policy_active_check
  check(max_active_scans between 1 and 5000 and max_active_per_user between 1 and 10);
insert into public.wb1_free_budget_policy(singleton) values(true) on conflict do nothing;

create table if not exists public.wb1_free_scan_ip_daily(
  usage_day date not null,
  ip_digest text not null check(ip_digest ~ '^[a-f0-9]{64}$'),
  reserved integer not null check(reserved>=0),
  primary key(usage_day,ip_digest)
);

-- Short-lived leases: one row per analysis currently running on any instance.
create table if not exists public.wb1_scan_leases(
  request_id uuid primary key,
  user_id text not null,
  fingerprint text not null check(fingerprint ~ '^[a-f0-9]{64}$'),
  ip_digest text,
  free_counted boolean not null default false,
  started_at timestamptz not null default now(),
  lease_until timestamptz not null
);
create index if not exists wb1_scan_leases_user on public.wb1_scan_leases(user_id,lease_until);

do $$
declare t text;
begin
  foreach t in array array['wb1_free_scan_usage','wb1_free_scan_daily','wb1_free_budget_policy','wb1_free_scan_ip_daily','wb1_scan_leases'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
  end loop;
end $$;
-- Read-only operational dashboard access (already used by admin analytics).
grant select on public.wb1_free_scan_daily to service_role;

-- Same signature and semantics as the free-access lineage (compatible replacement).
create or replace function public.wb1_reserve_free_scan_v2(p_user_id text,p_request_id uuid,p_ip_digest text)
returns jsonb language plpgsql security definer set search_path=pg_catalog
as $$
declare d date:=(now() at time zone 'UTC')::date; policy public.wb1_free_budget_policy;
begin
 if p_user_id is null or p_request_id is null then raise exception 'AUTH_REQUIRED'; end if;
 if p_ip_digest is null or p_ip_digest !~ '^[a-f0-9]{64}$' then raise exception 'TRUSTED_IP_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended('warboost-free-scan:'||d::text,0));
 select * into policy from public.wb1_free_budget_policy where singleton for share;
 if not found or not policy.enabled then return jsonb_build_object('reserved',false,'reason','FREE_BUDGET_DISABLED'); end if;
 if exists(select 1 from public.wb1_free_scan_usage where request_id=p_request_id)
   then raise exception 'SCAN_REQUEST_ALREADY_USED'; end if;
 if coalesce((select reserved from public.wb1_free_scan_daily where usage_day=d),0)>=policy.global_daily
 then return jsonb_build_object('reserved',false,'reason','FREE_GLOBAL_BUDGET_REACHED'); end if;
 if (select count(*) from public.wb1_free_scan_usage where usage_day=d and user_id=p_user_id)>=policy.per_account
 then return jsonb_build_object('reserved',false,'reason','FREE_ACCOUNT_LIMIT_REACHED'); end if;
 if coalesce((select reserved from public.wb1_free_scan_ip_daily where usage_day=d and ip_digest=p_ip_digest),0)>=policy.per_ip
 then return jsonb_build_object('reserved',false,'reason','FREE_NETWORK_LIMIT_REACHED'); end if;
 insert into public.wb1_free_scan_usage(user_id,request_id,usage_day) values(p_user_id,p_request_id,d);
 insert into public.wb1_free_scan_daily values(d,1) on conflict(usage_day) do update set reserved=public.wb1_free_scan_daily.reserved+1;
 insert into public.wb1_free_scan_ip_daily values(d,p_ip_digest,1) on conflict(usage_day,ip_digest)
   do update set reserved=public.wb1_free_scan_ip_daily.reserved+1;
 return jsonb_build_object('reserved',true);
end $$;

-- Atomic admission for one analysis. Serialised by one advisory lock so the
-- shared limits hold across all serverless instances.
create or replace function public.wb1_begin_scan(p_user_id text,p_request_id uuid,p_ip_digest text,p_fingerprint text,p_free boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog
as $$
declare policy public.wb1_free_budget_policy; quota jsonb;
begin
 if p_user_id is null or btrim(p_user_id)='' or p_request_id is null then raise exception 'AUTH_REQUIRED'; end if;
 if p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$' then raise exception 'SCAN_FINGERPRINT_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended('warboost-scan-capacity',0));
 select * into policy from public.wb1_free_budget_policy where singleton;
 if not found then return jsonb_build_object('reserved',false,'reason','SCAN_CAPACITY_NOT_CONFIGURED'); end if;
 delete from public.wb1_scan_leases where lease_until<=now();
 if exists(select 1 from public.wb1_scan_leases where request_id=p_request_id)
   or exists(select 1 from public.wb1_free_scan_usage where request_id=p_request_id)
 then return jsonb_build_object('reserved',false,'reason','SCAN_REQUEST_ALREADY_USED'); end if;
 if exists(select 1 from public.wb1_scan_leases where user_id=p_user_id and fingerprint=p_fingerprint)
 then return jsonb_build_object('reserved',false,'reason','SCAN_ALREADY_RUNNING'); end if;
 if (select count(*) from public.wb1_scan_leases where user_id=p_user_id)>=policy.max_active_per_user
 then return jsonb_build_object('reserved',false,'reason','SCAN_USER_BUSY'); end if;
 if (select count(*) from public.wb1_scan_leases)>=policy.max_active_scans
 then return jsonb_build_object('reserved',false,'reason','SCAN_SERVICE_BUSY'); end if;
 if p_free then
   quota:=public.wb1_reserve_free_scan_v2(p_user_id,p_request_id,p_ip_digest);
   if coalesce((quota->>'reserved')::boolean,false) is not true then return quota; end if;
 end if;
 insert into public.wb1_scan_leases(request_id,user_id,fingerprint,ip_digest,free_counted,lease_until)
   values(p_request_id,p_user_id,p_fingerprint,case when p_free then p_ip_digest end,p_free,now()+interval '90 seconds');
 return jsonb_build_object('reserved',true,'free_counted',p_free);
end $$;

-- Ends the lease. p_refund returns the FREE unit only when no provider result
-- was obtained (provider unavailable/timeout), never after a usable analysis.
create or replace function public.wb1_finish_scan(p_request_id uuid,p_refund boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog
as $$
declare l public.wb1_scan_leases; d date;
begin
 perform pg_advisory_xact_lock(hashtextextended('warboost-scan-capacity',0));
 delete from public.wb1_scan_leases where request_id=p_request_id returning * into l;
 if not found then return false; end if;
 if p_refund and l.free_counted then
   select usage_day into d from public.wb1_free_scan_usage where request_id=p_request_id;
   if found then
     perform pg_advisory_xact_lock(hashtextextended('warboost-free-scan:'||d::text,0));
     delete from public.wb1_free_scan_usage where request_id=p_request_id;
     update public.wb1_free_scan_daily set reserved=greatest(0,reserved-1) where usage_day=d;
     if l.ip_digest is not null then
       update public.wb1_free_scan_ip_daily set reserved=greatest(0,reserved-1) where usage_day=d and ip_digest=l.ip_digest;
     end if;
   end if;
 end if;
 return true;
end $$;

-- The old single-argument reservation must not spend FREE without the network guard.
do $$
begin
  if exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname='wb1_reserve_free_scan'
    and pg_get_function_identity_arguments(oid)='p_user_id text, p_request_id uuid') then
    execute 'revoke all on function public.wb1_reserve_free_scan(text,uuid) from public,anon,authenticated';
  end if;
end $$;
revoke all on function public.wb1_reserve_free_scan_v2(text,uuid,text),
  public.wb1_begin_scan(text,uuid,text,text,boolean),public.wb1_finish_scan(uuid,boolean) from public,anon,authenticated;
grant execute on function public.wb1_reserve_free_scan_v2(text,uuid,text),
  public.wb1_begin_scan(text,uuid,text,text,boolean),public.wb1_finish_scan(uuid,boolean) to service_role;
notify pgrst,'reload schema';
commit;
