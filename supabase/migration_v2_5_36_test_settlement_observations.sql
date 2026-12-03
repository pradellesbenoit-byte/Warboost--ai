-- ADDITIVE. Apply manually to WarBoost-Test ONLY after review. No provider calls.
-- Requires v2_5_34 and v2_5_35; do not reapply them or run this in production.
begin;
create table public.warboost_test_settlement_observations (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.warboost_test_contracts(id),
  proof jsonb not null,
  source text not null check(source in ('none','external','warboost')),
  observed_at timestamptz not null default now(),
  unique(contract_id,proof)
);
create trigger test_settlement_observations_immutable before update or delete
  on public.warboost_test_settlement_observations
  for each row execute function public.warboost_test_immutable();
alter table public.warboost_test_settlement_observations enable row level security;
revoke all on public.warboost_test_settlement_observations from public,anon,authenticated,service_role;
grant select on public.warboost_test_settlement_observations to service_role;

create function public.warboost_test_reconcile_settlement(p_user_id uuid,p_contract_id uuid,p_proof jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c public.warboost_test_contracts; o public.warboost_test_contract_operations;
  w public.warboost_test_contract_events; e public.warboost_test_contract_events;
  source text; observation public.warboost_test_settlement_observations;
begin
  -- Same lock as the financial processor: never overwrite an active worker.
  perform pg_advisory_xact_lock(hashtextextended(p_contract_id::text,35));
  select * into c from warboost_test_contracts where id=p_contract_id and user_id=p_user_id;
  if not found then raise exception 'CONTRACT_NOT_FOUND'; end if;
  select * into e from warboost_test_contract_events where contract_id=c.id and kind='order';
  if not found or (select count(*) from warboost_test_contract_events where contract_id=c.id and kind='order')<>1
    or e.payload->>'invoice_id' is distinct from p_proof->>'invoice_id'
    or e.payload->>'customer_id' is distinct from p_proof->>'customer_id'
    or e.payload->>'subscription_id' is distinct from p_proof->>'subscription_id'
    or p_proof->>'livemode' is distinct from 'false'
    or p_proof->>'amount' is distinct from '499' or p_proof->>'currency' is distinct from 'eur'
    or coalesce(p_proof->>'subscription_status','') not in
      ('active','trialing','past_due','unpaid','paused','canceled','incomplete','incomplete_expired')
    or p_proof->>'cancellation_verified' is distinct from ((p_proof->>'subscription_status'='canceled')::text)
    or coalesce(p_proof->>'payment_id','')!~'^pi_[A-Za-z0-9]+$'
    or coalesce(p_proof->>'charge_id','')!~'^ch_[A-Za-z0-9]+$'
    or coalesce(p_proof->>'refunded','') not in ('true','false')
    then raise exception 'TEST_SETTLEMENT_PROOF_INVALID'; end if;
  if p_proof->>'refunded'='true' then
    if coalesce(p_proof->>'refund_id','')!~'^re_[A-Za-z0-9]+$'
      or p_proof->>'refund_status' is distinct from 'succeeded'
      then raise exception 'TEST_SETTLEMENT_PROOF_INVALID'; end if;
  elsif p_proof->>'refund_id' is not null or p_proof->>'refund_status' is not null then
    raise exception 'TEST_SETTLEMENT_PROOF_INVALID';
  end if;
  if not exists(select 1 from warboost_subscriptions where user_id=p_user_id
    and stripe_subscription_id=p_proof->>'subscription_id' and livemode=false)
    or not exists(select 1 from warboost_billing_accounts where user_id=p_user_id
    and stripe_customer_id=p_proof->>'customer_id') then raise exception 'TEST_SETTLEMENT_ACCOUNT_MISMATCH'; end if;
  select * into o from warboost_test_contract_operations where contract_id=c.id for update;
  if o.lease_until>now() then raise exception 'TEST_SETTLEMENT_WORKER_BUSY'; end if;
  if o.refund_id is not null and o.refund_id is distinct from p_proof->>'refund_id'
    or o.cancellation_verified and p_proof->>'cancellation_verified'<>'true'
    or o.refund_status='succeeded' and p_proof->>'refunded'<>'true'
    then raise exception 'TEST_SETTLEMENT_PROOF_CONFLICT'; end if;
  source:=case when p_proof->>'refunded'='false' then 'none'
    when o.id is not null and p_proof->>'operation_marker'=o.id::text then 'warboost' else 'external' end;
  insert into warboost_test_settlement_observations(contract_id,proof,source)
    values(c.id,p_proof,source) on conflict do nothing;
  select * into observation from warboost_test_settlement_observations
    where contract_id=c.id and proof=p_proof;
  select * into w from warboost_test_contract_events where contract_id=c.id and kind='withdrawal';
  if w.id is not null then
    insert into warboost_test_contract_operations(contract_id,withdrawal_id)
      values(c.id,w.id) on conflict do nothing;
    update warboost_test_contract_operations set
      cancellation_verified=(p_proof->>'cancellation_verified')::boolean,
      refund_id=p_proof->>'refund_id',refund_status=p_proof->>'refund_status',
      state=case when p_proof->>'refunded'='true' and p_proof->>'cancellation_verified'='true' then 'completed'
        when state='review_required' then state else 'pending' end,
      lease_token=null,lease_until=null
      where contract_id=c.id;
  end if;
  -- Synchronize only this verified canceled TEST subscription. Never revoke beta grants.
  if p_proof->>'cancellation_verified'='true' then
    update warboost_subscriptions set status='canceled',cancel_at_period_end=false,updated_at=now()
      where user_id=p_user_id and stripe_subscription_id=p_proof->>'subscription_id' and livemode=false;
  end if;
  return jsonb_build_object('state',case when p_proof->>'refunded'='true' and p_proof->>'cancellation_verified'='true'
      then 'completed' else 'pending' end,
    'refunded',(p_proof->>'refunded')::boolean,
    'cancellation_verified',(p_proof->>'cancellation_verified')::boolean,
    'refund_status',p_proof->>'refund_status','refund_source',source,
    'observed_at',observation.observed_at);
end $$;
revoke all on function public.warboost_test_reconcile_settlement(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.warboost_test_reconcile_settlement(uuid,uuid,jsonb) to service_role;
commit;
