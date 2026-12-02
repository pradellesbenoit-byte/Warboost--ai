-- Additive TEST ONLY. Manual review/application on WarBoost-Test after approval.
-- Never apply to production, reapply v2_5_34, or run during build/startup.
begin;
create table public.warboost_test_contract_operations (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.warboost_test_contracts(id),
  withdrawal_id uuid not null unique references public.warboost_test_contract_events(id),
  state text not null default 'reserved' check(state in ('reserved','pending','completed','review_required')),
  lease_token uuid,
  lease_until timestamptz,
  refund_started_at timestamptz,
  cancellation_verified boolean not null default false,
  refund_id text,
  refund_status text,
  unique(contract_id)
);
create table public.warboost_test_operation_events (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.warboost_test_contract_operations(id),
  kind text not null check(kind in ('reserved','cancellation_verified','refund_dispatched','refund_observed','ambiguous','review_required','completed')),
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create trigger test_operation_events_immutable before update or delete on public.warboost_test_operation_events
  for each row execute function public.warboost_test_immutable();
create table public.warboost_test_contract_outbox (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.warboost_test_contracts(id),
  source_event_id uuid references public.warboost_test_contract_events(id),
  kind text not null check(kind in ('document','order','withdrawal')),
  state text not null default 'blocked_configuration' check(state='blocked_configuration'),
  idempotency_key text not null unique,
  provider_message_id text,
  sent_at timestamptz,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  check(provider_message_id is null and sent_at is null and received_at is null),
  unique(contract_id,kind)
);
-- No transport is configured. Do not label queued/accepted as sent/delivered.
create function public.warboost_test_contract_operation(p_user_id uuid,p_contract_id uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c public.warboost_test_contracts; o public.warboost_test_contract_operations;
  w public.warboost_test_contract_events; e public.warboost_test_contract_events; result jsonb; k text;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_contract_id::text,35));
  select * into c from warboost_test_contracts where id=p_contract_id and user_id=p_user_id;
  if not found then raise exception 'CONTRACT_NOT_FOUND'; end if;
  if p_action='mail_prepare' then
    insert into warboost_test_contract_outbox(contract_id,kind,idempotency_key)
      values(c.id,'document','wb-test-mail-document-'||c.id) on conflict do nothing;
    for e in select * from warboost_test_contract_events where contract_id=c.id and kind in ('order','withdrawal') loop
      insert into warboost_test_contract_outbox(contract_id,source_event_id,kind,idempotency_key)
        values(c.id,e.id,e.kind,'wb-test-mail-'||e.kind||'-'||e.id) on conflict do nothing;
    end loop;
  end if;
  if p_action in ('status','mail_prepare') then
    select * into o from warboost_test_contract_operations where contract_id=c.id;
    select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'state',state,'sent_at',sent_at,'received_at',received_at)),'[]')
      into result from warboost_test_contract_outbox where contract_id=c.id;
    return jsonb_build_object('operation',case when o.id is null then null else
      jsonb_build_object('state',o.state,'cancellation_verified',o.cancellation_verified,
        'refund_status',o.refund_status,'refunded',o.refund_status='succeeded') end,'mail',result);
  end if;
  select * into w from warboost_test_contract_events
    where id=(p_input->>'withdrawal_id')::uuid and contract_id=c.id and kind='withdrawal';
  if not found then raise exception 'WITHDRAWAL_NOT_FOUND'; end if;
  if p_action='reserve' then
    insert into warboost_test_contract_operations(contract_id,withdrawal_id)
      values(c.id,w.id) on conflict do nothing;
    select * into o from warboost_test_contract_operations where contract_id=c.id for update;
    if o.withdrawal_id<>w.id then raise exception 'WITHDRAWAL_MISMATCH'; end if;
    if o.state in ('completed','review_required') then return to_jsonb(o); end if;
    if o.lease_until>now() then return jsonb_build_object('state','busy'); end if;
    update warboost_test_contract_operations set lease_token=gen_random_uuid(),lease_until=now()+interval '2 minutes'
      where id=o.id returning * into o;
    insert into warboost_test_operation_events(operation_id,kind) values(o.id,'reserved');
    return to_jsonb(o);
  end if;
  select * into o from warboost_test_contract_operations where contract_id=c.id for update;
  if not found or o.withdrawal_id<>w.id or o.lease_token is distinct from (p_input->>'lease_token')::uuid
    or o.lease_until<=now() then raise exception 'OPERATION_LEASE_LOST'; end if;
  k:=p_action;
  if p_action='refund_dispatched' then
    update warboost_test_contract_operations set refund_started_at=coalesce(refund_started_at,now()),state='pending'
      where id=o.id returning * into o;
  elsif p_action='cancellation_verified' then
    update warboost_test_contract_operations set cancellation_verified=true where id=o.id returning * into o;
  elsif p_action='refund_observed' then
    if coalesce(p_input->>'refund_status','') not in ('succeeded','pending','requires_action','failed','canceled') or
      coalesce(p_input->>'refund_id','')!~'^re_[A-Za-z0-9]+$' then raise exception 'REFUND_PROOF_INVALID'; end if;
    if o.refund_id is not null and o.refund_id<>p_input->>'refund_id' then raise exception 'REFUND_PROOF_CONFLICT'; end if;
    update warboost_test_contract_operations set refund_id=p_input->>'refund_id',refund_status=p_input->>'refund_status'
      where id=o.id returning * into o;
  elsif p_action='completed' then
    if not o.cancellation_verified or o.refund_status is distinct from 'succeeded' then raise exception 'PROVIDER_PROOF_REQUIRED'; end if;
    update warboost_test_contract_operations set state='completed',lease_until=null,lease_token=null where id=o.id returning * into o;
  elsif p_action='review_required' then
    update warboost_test_contract_operations set state='review_required',lease_until=null,lease_token=null where id=o.id returning * into o;
  elsif p_action='ambiguous' then
    update warboost_test_contract_operations set state='pending',lease_until=null,lease_token=null where id=o.id returning * into o;
  else raise exception 'OPERATION_ACTION_UNKNOWN';
  end if;
  insert into warboost_test_operation_events(operation_id,kind,payload)
    values(o.id,k,p_input-'lease_token'-'withdrawal_id');
  return to_jsonb(o);
end $$;
do $$ declare t text;
begin
  foreach t in array array['warboost_test_contract_operations','warboost_test_operation_events','warboost_test_contract_outbox'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to service_role',t);
  end loop;
end $$;
revoke all on function public.warboost_test_contract_operation(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.warboost_test_contract_operation(uuid,uuid,text,jsonb) to service_role;
commit;
