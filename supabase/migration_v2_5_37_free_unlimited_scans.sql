-- WarBoost V2.5.37 — scans free and WITHOUT daily quota for every authorised user.
-- Owner decision (Dec 2026): data extraction scans (squads, heroes, drone,
-- exclusive weapons, technology, profile, roster, ...) are free and unlimited
-- for FREE, PRO and beta alike. Only personalised PRO AI diagnostics are paid.
--
-- PREPARATION ONLY: apply MANUALLY after migration_v2_5_35_shared_scan_capacity.sql,
-- first on an isolated TEST database; production only after separate approval.
-- Additive and idempotent:
--   * no table/counter dropped, no historical row deleted (wb1_free_scan_usage,
--     wb1_free_scan_daily, wb1_free_scan_ip_daily and wb1_free_budget_policy stay);
--   * wb1_reserve_free_scan_v2 is kept but no longer called by the scan path;
--   * per-account, per-network and global daily quotas are no longer enforced.
-- Remaining protection is technical and identical for everyone, shared across
-- every Vercel instance: simultaneous analyses (global / per user), identical
-- captures in flight, replayed request ids, and a short per-minute burst guard.
-- wb1_free_scan_daily keeps counting admitted scans as an OCR cost measure only.
begin;
set local lock_timeout='5s';
set local statement_timeout='15s';

alter table public.wb1_free_budget_policy add column if not exists max_starts_per_user_per_minute integer not null default 12;
alter table public.wb1_free_budget_policy drop constraint if exists wb1_free_budget_policy_burst_check;
alter table public.wb1_free_budget_policy add constraint wb1_free_budget_policy_burst_check
  check(max_starts_per_user_per_minute between 1 and 600);

-- Short-lived technical rows (not usage history): pruned after 10 minutes.
create table if not exists public.wb1_scan_starts(
  request_id uuid primary key,
  user_id text not null,
  started_at timestamptz not null default now()
);
create index if not exists wb1_scan_starts_user on public.wb1_scan_starts(user_id,started_at);
alter table public.wb1_scan_starts enable row level security;
revoke all on public.wb1_scan_starts from public,anon,authenticated;

-- Same signature as v2_5_35 (server compatibility). p_ip_digest and p_free are
-- accepted but ignored: no daily quota is reserved for anyone.
create or replace function public.wb1_begin_scan(p_user_id text,p_request_id uuid,p_ip_digest text,p_fingerprint text,p_free boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog
as $$
declare policy public.wb1_free_budget_policy; d date:=(now() at time zone 'UTC')::date;
begin
 if p_user_id is null or btrim(p_user_id)='' or p_request_id is null then raise exception 'AUTH_REQUIRED'; end if;
 if p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$' then raise exception 'SCAN_FINGERPRINT_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended('warboost-scan-capacity',0));
 select * into policy from public.wb1_free_budget_policy where singleton;
 if not found then return jsonb_build_object('reserved',false,'reason','SCAN_CAPACITY_NOT_CONFIGURED'); end if;
 delete from public.wb1_scan_leases where lease_until<=now();
 delete from public.wb1_scan_starts where started_at<now()-interval '10 minutes';
 if exists(select 1 from public.wb1_scan_leases where request_id=p_request_id)
   or exists(select 1 from public.wb1_scan_starts where request_id=p_request_id)
   or exists(select 1 from public.wb1_free_scan_usage where request_id=p_request_id)
 then return jsonb_build_object('reserved',false,'reason','SCAN_REQUEST_ALREADY_USED'); end if;
 if exists(select 1 from public.wb1_scan_leases where user_id=p_user_id and fingerprint=p_fingerprint)
 then return jsonb_build_object('reserved',false,'reason','SCAN_ALREADY_RUNNING'); end if;
 if (select count(*) from public.wb1_scan_leases where user_id=p_user_id)>=policy.max_active_per_user
 then return jsonb_build_object('reserved',false,'reason','SCAN_USER_BUSY'); end if;
 if (select count(*) from public.wb1_scan_starts where user_id=p_user_id and started_at>now()-interval '1 minute')>=policy.max_starts_per_user_per_minute
 then return jsonb_build_object('reserved',false,'reason','SCAN_BURST_LIMIT'); end if;
 if (select count(*) from public.wb1_scan_leases)>=policy.max_active_scans
 then return jsonb_build_object('reserved',false,'reason','SCAN_SERVICE_BUSY'); end if;
 insert into public.wb1_scan_starts(request_id,user_id) values(p_request_id,p_user_id);
 insert into public.wb1_scan_leases(request_id,user_id,fingerprint,ip_digest,free_counted,lease_until)
   values(p_request_id,p_user_id,p_fingerprint,null,false,now()+interval '90 seconds');
 -- Cost measure only (owner statistics): never compared with any limit.
 insert into public.wb1_free_scan_daily values(d,1) on conflict(usage_day) do update set reserved=public.wb1_free_scan_daily.reserved+1;
 return jsonb_build_object('reserved',true,'free_counted',false);
end $$;

revoke all on function public.wb1_begin_scan(text,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.wb1_begin_scan(text,uuid,text,text,boolean) to service_role;
notify pgrst,'reload schema';
commit;
