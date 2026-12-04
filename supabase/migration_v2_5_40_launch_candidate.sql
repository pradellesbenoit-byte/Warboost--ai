-- PROPOSED ONLY. Separate additive commercial candidate schema.
-- Preconditions: auth.users and pgcrypto/gen_random_uuid(). No dependency on,
-- mutation of, or backfill from TEST contract/SMTP tables v34..39.
-- Run only after explicit approval + schema comparison; never auto-applied.
begin;
create table public.wb_launch_policy(
 singleton boolean primary key default true check(singleton),
 profile jsonb not null default '{"franchise_fr":true,"single_establishment_fr":null,"destination_option":null,"ledger_complete":false}',
 legal_approved boolean not null default false,
 provider_proven boolean not null default false
);
insert into public.wb_launch_policy(singleton) values(true);
create table public.wb_launch_versions(
 version text primary key,sha256 text not null,content text not null,created_at timestamptz not null default now()
);
create table public.wb_launch_location(
 user_id uuid primary key references auth.users(id),
 evidence jsonb not null,
 created_at timestamptz not null default now()
);
create table public.wb_launch_contracts(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),
 request_id uuid not null,user_email text not null,terms_version text not null,terms_sha256 text not null,
 terms_content text not null,locale text not null check(locale='fr'),country text not null,
 accepted_at timestamptz not null default clock_timestamp(),unique(user_id,request_id)
);
create table public.wb_launch_events(
 id uuid primary key default gen_random_uuid(),contract_id uuid not null references public.wb_launch_contracts(id),
 kind text not null check(kind in ('document','order','withdrawal','cancellation','refund')),
 payload jsonb not null default '{}',created_at timestamptz not null default clock_timestamp(),
 source_key text not null default 'single',unique(contract_id,kind,source_key)
);
create table public.wb_launch_outbox(
 id uuid primary key default gen_random_uuid(),event_id uuid unique not null references public.wb_launch_events(id),
 state text not null default 'queued' check(state in ('queued','processing','simulated','accepted','failed_certain','indeterminate')),
 token uuid,template_version text not null default 'launch-fr-v1',digest text,
 created_at timestamptz not null default now(),finished_at timestamptz,received_at timestamptz
);
create table public.wb_launch_periods(
 id uuid primary key default gen_random_uuid(),contract_id uuid not null references public.wb_launch_contracts(id),
 due_at timestamptz not null,period_key text not null,
 period_index integer not null default 0,reserved_at timestamptz,
 state text not null default 'due' check(state in ('due','reserved','simulated_paid','review_required','authentication_required','canceled')),
 decision jsonb,proof jsonb,created_at timestamptz not null default now(),
 unique(contract_id,period_key)
);
create table public.wb_launch_audit(
 id uuid primary key default gen_random_uuid(),contract_id uuid references public.wb_launch_contracts(id),
 kind text not null,created_at timestamptz not null default clock_timestamp()
);
create function public.wb_launch_immutable() returns trigger language plpgsql as $$
begin raise exception 'LAUNCH_IMMUTABLE';end $$;
create trigger launch_contract_immutable before update or delete on public.wb_launch_contracts
 for each row execute function public.wb_launch_immutable();
create trigger launch_version_immutable before update or delete on public.wb_launch_versions
 for each row execute function public.wb_launch_immutable();
create trigger launch_event_immutable before update or delete on public.wb_launch_events
 for each row execute function public.wb_launch_immutable();
create trigger launch_audit_immutable before update or delete on public.wb_launch_audit
 for each row execute function public.wb_launch_immutable();
create function public.wb_launch_enqueue() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into wb_launch_outbox(event_id) values(new.id) on conflict do nothing;
 return new;
end $$;
create trigger launch_event_outbox after insert on public.wb_launch_events
 for each row execute function public.wb_launch_enqueue();
create function public.wb_launch_action(p_user uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c wb_launch_contracts; e wb_launch_events; j wb_launch_outbox; p wb_launch_periods;
 result jsonb; requested uuid; current_state text;
begin
 if p_action='status' then
  return jsonb_build_object('contracts',(select coalesce(jsonb_agg(to_jsonb(t)-'terms_content'-'user_email'),'[]')
   from wb_launch_contracts t where user_id=p_user),'policy',(select to_jsonb(t) from wb_launch_policy t where singleton),
   'evidence',(select evidence from wb_launch_location where user_id=p_user));
 end if;
 if p_action='accept' then
  perform 1 from wb_launch_policy where singleton for update;
  insert into wb_launch_versions(version,sha256,content)
   values(p_input->>'version',p_input->>'sha256',p_input->>'content') on conflict do nothing;
  if (select sha256 from wb_launch_versions where version=p_input->>'version') is distinct from p_input->>'sha256'
   then raise exception 'LAUNCH_VERSION_CHANGED';end if;
  select * into c from wb_launch_contracts where user_id=p_user and request_id=(p_input->>'request_id')::uuid;
  if found then
   if c.terms_sha256 is distinct from p_input->>'sha256' or c.country is distinct from p_input->>'country'
    then raise exception 'LAUNCH_IDEMPOTENCY_CONFLICT';end if;
   return to_jsonb(c);
  end if;
  insert into wb_launch_contracts(user_id,request_id,user_email,terms_version,terms_sha256,terms_content,locale,country)
   values(p_user,(p_input->>'request_id')::uuid,p_input->>'email',p_input->>'version',p_input->>'sha256',
     p_input->>'content','fr',p_input->>'country') returning * into c;
  insert into wb_launch_events(contract_id,kind) values(c.id,'document');
  insert into wb_launch_periods(contract_id,due_at,period_key) values(c.id,c.accepted_at,'initial');
  return to_jsonb(c);
 end if;
 requested:=(p_input->>'contract_id')::uuid;
 select * into c from wb_launch_contracts where id=requested and user_id=p_user for update;
 if not found then raise exception 'LAUNCH_CONTRACT_NOT_FOUND';end if;
 if p_action='document' then return to_jsonb(c);end if;
 if p_action='events' then
  select coalesce(jsonb_agg(jsonb_build_object('kind',x.kind,'created_at',x.created_at,'payload',x.payload,
    'mail_state',case when o.state='processing' then 'indeterminate' else o.state end,'received_at',o.received_at)),'[]') into result from wb_launch_events x
    left join wb_launch_outbox o on o.event_id=x.id where x.contract_id=c.id;
  return result;
 end if;
 if p_action in ('withdrawal','cancellation') then
  if p_input->>'confirmed' is distinct from 'true' then raise exception 'LAUNCH_CONFIRMATION_REQUIRED';end if;
  if p_action='withdrawal' and clock_timestamp()>c.accepted_at+interval '14 days'
    then raise exception 'LAUNCH_WITHDRAWAL_WINDOW_CLOSED';end if;
  insert into wb_launch_events(contract_id,kind,payload) values(c.id,p_action,
   jsonb_build_object('simulation',true,'financial_execution',false,'refund','not_executed'))
   on conflict(contract_id,kind,source_key) do nothing;
  -- Candidate period cancellation only. No actual Stripe subscription mutation.
  update wb_launch_periods set state='canceled' where contract_id=c.id and state='due';
  insert into wb_launch_audit(contract_id,kind) values(c.id,p_action||'_requested');
  select * into e from wb_launch_events where contract_id=c.id and kind=p_action;
  return to_jsonb(e);
 end if;
 if p_action='reserve' then
  perform 1 from wb_launch_policy where singleton for update; -- global turnover serialisation
  select * into p from wb_launch_periods where id=(p_input->>'period_id')::uuid and contract_id=c.id for update;
  if not found then raise exception 'LAUNCH_PERIOD_NOT_FOUND';end if;
  if p.state<>'due' then return jsonb_build_object('state',p.state,'acquired',false);end if;
  -- Bound to one profile revision/complete set of concurrent reservations.
  if (select md5(profile::text) from wb_launch_policy where singleton) is distinct from p_input->>'profile_token'
    then raise exception 'LAUNCH_PROFILE_CHANGED';end if;
  if (select count(*) from wb_launch_periods where state in ('reserved','authentication_required','review_required','simulated_paid'))
    <> (p_input->>'reservation_count')::integer then raise exception 'LAUNCH_RESERVATIONS_CHANGED';end if;
  if p.due_at>now() then raise exception 'LAUNCH_PERIOD_NOT_DUE';end if;
  if exists(select 1 from wb_launch_events where contract_id=c.id and kind in ('withdrawal','cancellation'))
    then raise exception 'LAUNCH_CONTRACT_STOPPED';end if;
  update wb_launch_periods set state='reserved',decision=p_input->'decision',reserved_at=clock_timestamp() where id=p.id;
  return jsonb_build_object('state','reserved','acquired',true);
 end if;
 if p_action='period_result' then
  select * into p from wb_launch_periods where id=(p_input->>'period_id')::uuid and contract_id=c.id for update;
  if not found or p.state<>'reserved' then raise exception 'LAUNCH_PERIOD_RESERVATION_LOST';end if;
  current_state:=p_input->>'state';
  if current_state not in ('simulated_paid','review_required','authentication_required')
    then raise exception 'LAUNCH_RESULT_INVALID';end if;
  update wb_launch_periods set state=current_state,proof=p_input->'proof' where id=p.id;
  if current_state='simulated_paid' then
   insert into wb_launch_events(contract_id,kind,payload,source_key) values(c.id,'order',
    (p_input->'proof')||'{"simulation":true}'::jsonb,p.id::text) on conflict do nothing;
   insert into wb_launch_periods(contract_id,due_at,period_key,period_index)
    values(c.id,c.accepted_at+(p.period_index+1)*interval '1 month','monthly-'||(p.period_index+1)::text,p.period_index+1)
    on conflict do nothing;
  end if;
  insert into wb_launch_audit(contract_id,kind) values(c.id,'period_'||current_state);
  return jsonb_build_object('state',current_state,'simulation',true);
 end if;
 if p_action='claim_mail' then
  select o.* into j from wb_launch_outbox o join wb_launch_events x on x.id=o.event_id
   where x.contract_id=c.id and o.state='queued' order by o.created_at limit 1 for update of o skip locked;
  if not found then return jsonb_build_object('state','empty');end if;
  update wb_launch_outbox set state='processing',token=gen_random_uuid() where id=j.id returning * into j;
  select * into e from wb_launch_events where id=j.event_id;
  return jsonb_build_object('state','claimed','job',to_jsonb(j),'event',to_jsonb(e),'contract',to_jsonb(c));
 end if;
 if p_action='finish_mail' then
  select o.* into j from wb_launch_outbox o join wb_launch_events x on x.id=o.event_id
    where x.contract_id=c.id and o.id=(p_input->>'job_id')::uuid for update of o;
  if not found or j.state<>'processing' or j.token is distinct from (p_input->>'token')::uuid
    then raise exception 'LAUNCH_MAIL_CLAIM_LOST';end if;
  -- Candidate transport cannot write sent/received/accepted.
  if p_input->>'state' not in ('simulated','indeterminate') or p_input->>'state' is null
    then raise exception 'LAUNCH_CAPTURE_ONLY';end if;
  if coalesce(p_input->>'digest','')!~'^[a-f0-9]{64}$' then raise exception 'LAUNCH_DIGEST_REQUIRED';end if;
  update wb_launch_outbox set state=p_input->>'state',digest=p_input->>'digest',token=null,finished_at=now()
    where id=j.id;
  return jsonb_build_object('state',p_input->>'state','email_sent',false,'email_received',false);
 end if;
 raise exception 'LAUNCH_ACTION_UNKNOWN';
end $$;
-- Worker data are service-role-only; no caller can choose another recipient.
create function public.wb_launch_work(p_limit integer default 10) returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
 select distinct c.id,c.user_id from wb_launch_contracts c join wb_launch_events e on e.contract_id=c.id
 join wb_launch_outbox o on o.event_id=e.id where o.state='queued'
 order by c.id limit least(greatest(p_limit,1),20)) x
$$;
create function public.wb_launch_context(p_user uuid,p_period uuid default null) returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('profile',p.profile,'profile_token',md5(p.profile::text),
 'legal_approved',p.legal_approved,'provider_proven',p.provider_proven,
 'evidence',(select evidence from wb_launch_location where user_id=p_user),
 'stopped',exists(select 1 from wb_launch_events e join wb_launch_periods t on t.contract_id=e.contract_id
  where t.id=p_period and e.kind in ('withdrawal','cancellation')),
 'reservation_count',(select count(*) from wb_launch_periods where state in
   ('reserved','authentication_required','review_required','simulated_paid')),
 'reserved',jsonb_build_object('fr',coalesce((select sum((decision->>'fr_delta')::integer) from wb_launch_periods
  where state in ('reserved','authentication_required','review_required','simulated_paid')
   and id is distinct from p_period and extract(year from reserved_at)=extract(year from now())),0),
 'eu',coalesce((select sum((decision->>'eu_delta')::integer) from wb_launch_periods
  where state in ('reserved','authentication_required','review_required','simulated_paid')
   and id is distinct from p_period and extract(year from reserved_at)=extract(year from now())),0)))
 from wb_launch_policy p where singleton
$$;
create function public.wb_launch_recipient(p_user uuid) returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('email',email,'confirmed',email_confirmed_at is not null)
 from auth.users where id=p_user
$$;
create function public.wb_launch_store_evidence(p_user uuid,p_evidence jsonb) returns void
language sql security definer set search_path=public,pg_temp as $$
 insert into wb_launch_location(user_id,evidence) values(p_user,p_evidence)
 on conflict(user_id) do update set evidence=excluded.evidence,created_at=now()
$$;
-- Only a server-verified settlement for the already bound payment may emit a
-- refund confirmation. This is an observation, never an instruction to refund.
create function public.wb_launch_refund_observed(p_user uuid,p_contract uuid,p_proof jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare p wb_launch_periods; c wb_launch_contracts;
begin
 select * into c from wb_launch_contracts where id=p_contract and user_id=p_user for update;
 if not found then raise exception 'LAUNCH_CONTRACT_NOT_FOUND';end if;
 select * into p from wb_launch_periods where contract_id=c.id and
  proof->>'intent_id'=p_proof->>'intent_id' and proof->>'invoice_id'=p_proof->>'invoice_id';
 if not found or p_proof->>'status' is distinct from 'succeeded' or
  p_proof->>'amount' is distinct from '499' or p_proof->>'currency' is distinct from 'eur'
  or p_proof->>'livemode' is distinct from 'false'
  or p_proof->>'source' is distinct from 'stripe_test'
  or p_proof->>'provider_verified' is distinct from 'true' then raise exception 'LAUNCH_REFUND_UNVERIFIED';end if;
 insert into wb_launch_events(contract_id,kind,payload,source_key) values(c.id,'refund',p_proof,p.id::text) on conflict do nothing;
 return jsonb_build_object('state','stripe_test_refund_observed','financial_execution',false);
end $$;
do $$ declare t text;begin
 foreach t in array array['wb_launch_policy','wb_launch_versions','wb_launch_location','wb_launch_contracts','wb_launch_events',
   'wb_launch_outbox','wb_launch_periods','wb_launch_audit'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
  execute format('grant select on public.%I to service_role',t);
 end loop;
end $$;
revoke all on function public.wb_launch_action(uuid,text,jsonb),public.wb_launch_work(integer),
 public.wb_launch_context(uuid,uuid),public.wb_launch_store_evidence(uuid,jsonb),public.wb_launch_refund_observed(uuid,uuid,jsonb),
 public.wb_launch_recipient(uuid),
 public.wb_launch_enqueue(),public.wb_launch_immutable() from public,anon,authenticated;
grant execute on function public.wb_launch_action(uuid,text,jsonb),public.wb_launch_work(integer),
 public.wb_launch_context(uuid,uuid),public.wb_launch_store_evidence(uuid,jsonb),
 public.wb_launch_refund_observed(uuid,uuid,jsonb),public.wb_launch_recipient(uuid) to service_role;
commit;
