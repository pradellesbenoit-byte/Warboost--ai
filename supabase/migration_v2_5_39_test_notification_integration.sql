-- ADDITIVE / TEST ONLY. No backfill, SMTP, transaction or remote configuration.
-- Requires existing contract v34, operations v35, observations v36, SMTP v37.
-- Apply manually ONLY to WarBoost-Test after schema review. Never production.
begin;
create table public.warboost_test_notification_policy(
  singleton boolean primary key default true check(singleton),
  activated_at timestamptz not null default clock_timestamp(),
  transport text not null default 'simulation' check(transport='simulation')
);
insert into public.warboost_test_notification_policy(singleton) values(true);
create table public.warboost_test_notification_jobs(
  outbox_id uuid primary key references public.warboost_test_contract_outbox(id),
  contract_id uuid not null references public.warboost_test_contracts(id),
  kind text not null check(kind in ('document','order','withdrawal','cancellation','refund')),
  source_reference uuid not null,
  source_payload jsonb not null,
  template_version text not null default 'isolated-notification-capture-v1',
  state text not null default 'queued' check(state in ('queued','processing','simulated','indeterminate','suppressed')),
  claim_token uuid,
  content_sha256 text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique(contract_id,kind)
);
create table public.warboost_test_notification_events(
  id uuid primary key default gen_random_uuid(),
  outbox_id uuid not null references public.warboost_test_notification_jobs(outbox_id),
  kind text not null check(kind in ('queued','claimed','simulated','indeterminate','suppressed')),
  content_sha256 text,
  created_at timestamptz not null default now(),
  unique(outbox_id,kind)
);
create trigger test_notification_events_immutable before update or delete on public.warboost_test_notification_events
  for each row execute function public.warboost_test_immutable();
create function public.warboost_test_notification_enqueue()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare cid uuid; c public.warboost_test_contracts; k text; keys text[];
  src uuid; payload jsonb; o public.warboost_test_contract_outbox; cutoff timestamptz;
begin
  if tg_table_name='warboost_test_contracts' then cid:=new.id;else cid:=new.contract_id;end if;
  select * into c from warboost_test_contracts where id=cid;
  select activated_at into cutoff from warboost_test_notification_policy where singleton;
  -- No historical acceptance, event replay or observation can enqueue old contracts.
  if cutoff is null or c.accepted_at<cutoff then return new; end if;
  if tg_table_name='warboost_test_contracts' then
    keys:=array['document'];src:=new.id;payload:=jsonb_build_object('accepted_at',c.accepted_at);
  elsif tg_table_name='warboost_test_contract_events' then
    if new.kind not in ('order','withdrawal') then return new; end if;
    keys:=array[new.kind];src:=new.id;payload:=to_jsonb(new);
  else
    keys:=array[]::text[];src:=new.id;payload:=new.proof||jsonb_build_object('observed_at',new.observed_at);
    if new.proof->>'livemode' is distinct from 'false' or new.proof->>'currency' is distinct from 'eur'
      or new.proof->>'amount' is distinct from '499' then raise exception 'TEST_NOTIFICATION_PROOF_INVALID'; end if;
    if new.proof->>'cancellation_verified'='true' then keys:=array_append(keys,'cancellation');end if;
    if new.proof->>'refunded'='true' and new.proof->>'refund_status'='succeeded'
      then keys:=array_append(keys,'refund');end if;
  end if;
  foreach k in array keys loop
    insert into warboost_test_contract_outbox(contract_id,source_event_id,observation_id,kind,idempotency_key)
      values(c.id,case when tg_table_name='warboost_test_contract_events' then src end,
        case when tg_table_name='warboost_test_settlement_observations' then src end,k,
        'wb-test-mail-'||k||'-'||src::text) on conflict(contract_id,kind) do nothing;
    select * into o from warboost_test_contract_outbox where contract_id=c.id and kind=k;
    -- Preserve the established SMTP journal, including accepted/ambiguous messages.
    if o.state<>'blocked_configuration' or o.attempt_count<>0 then continue;end if;
    insert into warboost_test_notification_jobs(outbox_id,contract_id,kind,source_reference,source_payload)
      values(o.id,c.id,k,src,payload) on conflict do nothing;
    if found then insert into warboost_test_notification_events(outbox_id,kind) values(o.id,'queued');end if;
  end loop;
  return new;
end $$;
create function public.warboost_test_notification_source_immutable()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  if tg_op='DELETE' then raise exception 'IMMUTABLE_NOTIFICATION_SOURCE';end if;
  if (new.outbox_id,new.contract_id,new.kind,new.source_reference,new.source_payload,new.created_at,new.template_version)
    is distinct from (old.outbox_id,old.contract_id,old.kind,old.source_reference,old.source_payload,old.created_at,old.template_version)
    then raise exception 'IMMUTABLE_NOTIFICATION_SOURCE';end if;
  return new;
end $$;
create trigger test_notification_source_immutable before update or delete on public.warboost_test_notification_jobs
  for each row execute function public.warboost_test_notification_source_immutable();
create trigger test_contract_notification after insert on public.warboost_test_contracts
  for each row execute function public.warboost_test_notification_enqueue();
create trigger test_event_notification after insert on public.warboost_test_contract_events
  for each row execute function public.warboost_test_notification_enqueue();
create trigger test_observation_notification after insert on public.warboost_test_settlement_observations
  for each row execute function public.warboost_test_notification_enqueue();

create function public.warboost_test_notification_action(p_user_id uuid,p_contract_id uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c public.warboost_test_contracts; j public.warboost_test_notification_jobs;
  o public.warboost_test_contract_outbox; result jsonb; s text;
begin
  select * into c from warboost_test_contracts where id=p_contract_id and user_id=p_user_id;
  if not found then raise exception 'CONTRACT_NOT_FOUND';end if;
  if p_action='status' then
    select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'state',
      case when state='processing' then 'indeterminate' else state end,
      'created_at',created_at,'finished_at',finished_at)),'[]')
      into result from warboost_test_notification_jobs where contract_id=c.id;
    return jsonb_build_object('schema_ready',true,'simulation',true,'email_sent',false,'email_received',false,'jobs',result);
  elsif p_action='claim' then
    select * into j from warboost_test_notification_jobs where contract_id=c.id and state='queued'
      order by created_at,kind limit 1 for update skip locked;
    if not found then return jsonb_build_object('state','empty','simulation',true);end if;
    select * into o from warboost_test_contract_outbox where id=j.outbox_id for update;
    if o.state<>'blocked_configuration' or o.attempt_count<>0 then
      update warboost_test_notification_jobs set state='suppressed',finished_at=now() where outbox_id=j.outbox_id;
      insert into warboost_test_notification_events(outbox_id,kind) values(j.outbox_id,'suppressed');
      return jsonb_build_object('state','suppressed','simulation',true);
    end if;
    update warboost_test_notification_jobs set state='processing',claim_token=gen_random_uuid()
      where outbox_id=j.outbox_id returning * into j;
    insert into warboost_test_notification_events(outbox_id,kind) values(j.outbox_id,'claimed');
    return jsonb_build_object('state','claimed','simulation',true,'job',to_jsonb(j));
  elsif p_action='finish' then
    s:=p_input->>'state';
    if s not in ('simulated','indeterminate') or s is null then raise exception 'SIMULATION_ONLY';end if;
    select * into j from warboost_test_notification_jobs where contract_id=c.id
      and outbox_id=(p_input->>'outbox_id')::uuid for update;
    if j.state is distinct from 'processing' or j.claim_token is distinct from (p_input->>'token')::uuid
      then raise exception 'NOTIFICATION_CLAIM_LOST';end if;
    if coalesce(p_input->>'sha256','')!~'^[a-f0-9]{64}$' then raise exception 'NOTIFICATION_DIGEST_REQUIRED';end if;
    update warboost_test_notification_jobs set state=s,content_sha256=p_input->>'sha256',
      claim_token=null,finished_at=now() where outbox_id=j.outbox_id;
    insert into warboost_test_notification_events(outbox_id,kind,content_sha256)
      values(j.outbox_id,s,p_input->>'sha256');
    return jsonb_build_object('state',s,'simulation',true,'email_sent',false,'email_received',false);
  end if;
  raise exception 'NOTIFICATION_ACTION_INVALID';
end $$;
create function public.warboost_test_notification_targets(p_user_id uuid,p_subscription text)
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'bound',exists(
    select 1 from warboost_test_contract_events e where e.contract_id=c.id and e.kind='order'))),'[]')
  from warboost_test_contracts c,warboost_test_notification_policy p
  where c.user_id=p_user_id and c.accepted_at>=p.activated_at and (
    exists(select 1 from warboost_test_contract_events e where e.contract_id=c.id and e.kind='order'
      and e.payload->>'subscription_id'=p_subscription)
    or not exists(select 1 from warboost_test_contract_events e where e.contract_id=c.id and e.kind='order'))
$$;
do $$ declare t text;begin
  foreach t in array array['warboost_test_notification_policy','warboost_test_notification_jobs','warboost_test_notification_events'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to service_role',t);
  end loop;
end $$;
revoke all on function public.warboost_test_notification_enqueue() from public,anon,authenticated;
revoke all on function public.warboost_test_notification_source_immutable() from public,anon,authenticated;
revoke all on function public.warboost_test_notification_action(uuid,uuid,text,jsonb) from public,anon,authenticated;
revoke all on function public.warboost_test_notification_targets(uuid,text) from public,anon,authenticated;
grant execute on function public.warboost_test_notification_action(uuid,uuid,text,jsonb) to service_role;
grant execute on function public.warboost_test_notification_targets(uuid,text) to service_role;
commit;
