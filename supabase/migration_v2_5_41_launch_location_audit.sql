-- ADDITIVE PATCH after V40 (13 tables). No table, policy, fiscal baseline or
-- historical event is rewritten. Apply only after review on WarBoost TEST.
begin;
do $$
begin
 if to_regclass('public.wb_launch_audit') is null or
    to_regprocedure('public.wb_launch_store_evidence(uuid,jsonb)') is null then
  raise exception 'V40 is required; do not replay V39/V40';
 end if;
end $$;
create or replace function public.wb_launch_store_evidence(p_user uuid,p_evidence jsonb) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare observation uuid; saved jsonb;
begin
 if p_user is null or jsonb_typeof(p_evidence) is distinct from 'object' then
  raise exception 'LAUNCH_LOCATION_EVIDENCE_REQUIRED';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('launch-location:'||p_user::text,0));
 if exists(select 1 from wb_launch_location where user_id=p_user and
  evidence-'audit_id'=p_evidence-'audit_id' and evidence ? 'audit_id') then return;end if;
 observation:=gen_random_uuid();
 saved:=(p_evidence-'audit_id')||jsonb_build_object('audit_id',observation);
 insert into wb_launch_audit(id,kind,detail) values(observation,'location_observed',
  jsonb_build_object('user_id',p_user,'evidence',saved));
 insert into wb_launch_location(user_id,evidence) values(p_user,saved)
 on conflict(user_id) do update set evidence=excluded.evidence,created_at=now();
end $$;
revoke all on function public.wb_launch_store_evidence(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.wb_launch_store_evidence(uuid,jsonb) to service_role;
commit;
