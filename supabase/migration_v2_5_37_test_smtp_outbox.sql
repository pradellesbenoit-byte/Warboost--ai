-- ADDITIVE TEST ONLY. Review/apply manually on WarBoost-Test, never production.
-- No sends, credentials or existing contract changes during migration.
begin;
do $$ declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid='public.warboost_test_contract_outbox'::regclass and contype='c'
  loop execute format('alter table public.warboost_test_contract_outbox drop constraint %I',c.conname); end loop;
end $$;
alter table public.warboost_test_contract_outbox
  add column observation_id uuid references public.warboost_test_settlement_observations(id),
  add column attempt_token uuid,
  add column attempt_count integer not null default 0,
  add column reserved_at timestamptz,
  add column accepted_at timestamptz,
  add column destination_hash text,
  add column message_sha256 text,
  add constraint test_mail_kind check(kind in ('document','order','withdrawal','cancellation','refund')),
  add constraint test_mail_state check(state in ('blocked_configuration','sending','accepted','failed_certain','indeterminate')),
  add constraint test_mail_no_receipt check(received_at is null and sent_at is null),
  add constraint test_mail_acceptance check((state='accepted')=(accepted_at is not null)),
  add constraint test_mail_attempts check(attempt_count between 0 and 3);
create table public.warboost_test_mail_events(
  id uuid primary key default gen_random_uuid(),
  outbox_id uuid not null references public.warboost_test_contract_outbox(id),
  kind text not null check(kind in ('reserved','accepted','failed_certain','indeterminate')),
  attempt integer not null,
  message_sha256 text not null,
  destination_hash text not null,
  message_id text not null,
  created_at timestamptz not null default now(),
  unique(outbox_id,attempt,kind)
);
create trigger test_mail_events_immutable before update or delete on public.warboost_test_mail_events
  for each row execute function public.warboost_test_immutable();
alter table public.warboost_test_mail_events enable row level security;
revoke all on public.warboost_test_mail_events from public,anon,authenticated,service_role;
grant select on public.warboost_test_mail_events to service_role;
create function public.warboost_test_mail_action(p_user_id uuid,p_contract_id uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c public.warboost_test_contracts; e public.warboost_test_contract_events;
  o public.warboost_test_contract_outbox; s public.warboost_test_settlement_observations;
  k text; result jsonb; src uuid; obs uuid; status text;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_contract_id::text,37));
  select * into c from warboost_test_contracts where id=p_contract_id and user_id=p_user_id;
  if not found then raise exception 'CONTRACT_NOT_FOUND'; end if;
  if p_action='status' then
    select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'state',
      case when state='sending' then 'indeterminate' else state end,
      'accepted_at',accepted_at,'received_at',null,'reserved_at',reserved_at,
      'retry_available',state='failed_certain' and attempt_count<3)),'[]')
      into result from warboost_test_contract_outbox where contract_id=c.id;
    return jsonb_build_object('mail',result);
  end if;
  k:=p_input->>'kind';
  if coalesce(k,'') not in ('document','order','withdrawal','cancellation','refund') then
    raise exception 'TEST_MAIL_KIND_INVALID'; end if;
  if p_action='reserve' then
    if k in ('order','withdrawal') then
      select * into e from warboost_test_contract_events where contract_id=c.id and kind=k;
      if not found then raise exception 'TEST_MAIL_SOURCE_REQUIRED'; end if;
      src:=e.id;
    elsif k in ('cancellation','refund') then
      select * into s from warboost_test_settlement_observations where contract_id=c.id
        order by observed_at desc,id desc limit 1;
      if not found or s.proof->>'livemode' is distinct from 'false'
        or s.proof->>'currency' is distinct from 'eur' or s.proof->>'amount' is distinct from '499'
        or (k='cancellation' and s.proof->>'cancellation_verified' is distinct from 'true')
        or (k='refund' and (s.proof->>'refunded' is distinct from 'true' or
          s.proof->>'refund_status' is distinct from 'succeeded')) then
        raise exception 'TEST_MAIL_PROVIDER_PROOF_REQUIRED';
      end if;
      obs:=s.id;
    end if;
    if coalesce(p_input->>'destination_hash','')!~'^[a-f0-9]{64}$'
      or coalesce(p_input->>'message_sha256','')!~'^[a-f0-9]{64}$' then
      raise exception 'TEST_MAIL_DIGEST_REQUIRED'; end if;
    insert into warboost_test_contract_outbox(contract_id,source_event_id,observation_id,kind,idempotency_key)
      values(c.id,src,obs,k,'wb-test-mail-'||k||'-'||coalesce(src::text,obs::text,c.id::text))
      on conflict(contract_id,kind) do nothing;
    select * into o from warboost_test_contract_outbox where contract_id=c.id and kind=k for update;
    if o.state<>'blocked_configuration' and not
      (o.state='failed_certain' and p_input->>'retry'='true' and o.attempt_count<3) then
      return jsonb_build_object('dispatch',false,'state',case when o.state='sending' then 'indeterminate' else o.state end);
    end if;
    if o.destination_hash is not null and o.destination_hash<>p_input->>'destination_hash' then
      raise exception 'TEST_MAIL_DESTINATION_CHANGED'; end if;
    update warboost_test_contract_outbox set state='sending',attempt_token=gen_random_uuid(),
      attempt_count=attempt_count+1,reserved_at=now(),source_event_id=src,observation_id=obs,
      destination_hash=p_input->>'destination_hash',message_sha256=p_input->>'message_sha256',
      provider_message_id=coalesce(provider_message_id,'<wb-test-'||id::text||'@warboost.fr>')
      where id=o.id returning * into o;
    insert into warboost_test_mail_events(outbox_id,kind,attempt,message_sha256,destination_hash,message_id)
      values(o.id,'reserved',o.attempt_count,o.message_sha256,o.destination_hash,o.provider_message_id);
    return jsonb_build_object('dispatch',true,'state','sending','token',o.attempt_token,'message_id',o.provider_message_id);
  elsif p_action='finish' then
    status:=p_input->>'state';
    if coalesce(status,'') not in ('accepted','failed_certain','indeterminate') then raise exception 'TEST_MAIL_STATE_INVALID'; end if;
    select * into o from warboost_test_contract_outbox where contract_id=c.id and kind=k for update;
    if o.state<>'sending' or o.attempt_token is distinct from (p_input->>'token')::uuid then
      raise exception 'TEST_MAIL_RESERVATION_LOST'; end if;
    update warboost_test_contract_outbox set state=status,
      accepted_at=case when status='accepted' then now() else null end,attempt_token=null
      where id=o.id;
    insert into warboost_test_mail_events(outbox_id,kind,attempt,message_sha256,destination_hash,message_id)
      values(o.id,status,o.attempt_count,o.message_sha256,o.destination_hash,o.provider_message_id);
    return jsonb_build_object('state',status,'received',false);
  else raise exception 'TEST_MAIL_ACTION_INVALID';
  end if;
end $$;
revoke all on function public.warboost_test_mail_action(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.warboost_test_mail_action(uuid,uuid,text,jsonb) to service_role;
commit;
