-- TEST ledger only. Review and apply to an ISOLATED staging database manually.
-- Never applied at startup; no alteration of players, entitlements or LIVE.
begin;

-- These registries accept only server-administrated reviewed evidence, never
-- request body declarations. No issuer/adapter is configured or seeded here.
create table public.warboost_test_charge_policies (
  id uuid primary key default gen_random_uuid(),
  mode text not null check(mode='test'),
  status text not null check(status='reviewed_test'),
  country text not null check(country='FR'),
  tax_regime text not null check(tax_regime='FR_FRANCHISE_CONFIRMED'),
  price_id text not null,
  review_sha256 text not null check(review_sha256 ~ '^[a-f0-9]{64}$')
);
create table public.warboost_test_charge_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  policy_id uuid not null references public.warboost_test_charge_policies(id),
  mode text not null check(mode='test'),
  phase text not null check(phase in ('initial','renewal')),
  subject_reference text not null,
  country text not null,
  tax_regime text not null,
  total integer not null check(total=499),
  currency text not null check(currency='eur'),
  price_id text not null,
  sources jsonb not null check(jsonb_typeof(sources)='array'),
  verified_at timestamptz not null default now(),
  valid_until timestamptz not null,
  revoked boolean not null default false
);
create table public.warboost_test_terms (
  version text not null check(length(version) between 1 and 80),
  locale text not null,
  content text not null check(length(content) between 100 and 200000),
  sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'),
  approved_test boolean not null default false,
  created_at timestamptz not null default now(),
  primary key(version,locale)
);
-- No seed: current incomplete commercial drafts MUST NOT become an offer.
create table public.warboost_test_contracts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  terms_version text not null,
  locale text not null,
  terms_sha256 text not null,
  terms_content text not null,
  accepted_at timestamptz not null default now(),
  unique(user_id,request_id),
  foreign key(terms_version,locale) references public.warboost_test_terms(version,locale)
);
create table public.warboost_test_contract_events (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.warboost_test_contracts(id) on delete cascade,
  kind text not null check(kind in ('order','withdrawal','ack')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create unique index warboost_test_one_order on public.warboost_test_contract_events(contract_id) where kind='order';
create unique index warboost_test_one_withdrawal on public.warboost_test_contract_events(contract_id) where kind='withdrawal';
create unique index warboost_test_invoice_once on public.warboost_test_contract_events((payload->>'invoice_id')) where kind='order';
create unique index warboost_test_ack_once on public.warboost_test_contract_events(contract_id,(payload->>'event_id')) where kind='ack';
create table public.warboost_test_withdrawal_challenges (
  contract_id uuid primary key references public.warboost_test_contracts(id) on delete cascade,
  token uuid not null default gen_random_uuid(),
  expires_at timestamptz not null default now()+interval '15 minutes'
);

create function public.warboost_test_immutable()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  -- Do not block the existing explicit Auth account-deletion cascade.
  if tg_op='DELETE' and pg_trigger_depth()>1 then return old; end if;
  raise exception 'TEST_CONTRACT_IMMUTABLE';
end $$;
create trigger test_terms_immutable before update or delete on public.warboost_test_terms
  for each row execute function public.warboost_test_immutable();
create trigger test_contracts_immutable before update or delete on public.warboost_test_contracts
  for each row execute function public.warboost_test_immutable();
create trigger test_contract_events_immutable before update or delete on public.warboost_test_contract_events
  for each row execute function public.warboost_test_immutable();

-- A single transaction owns timestamps, nonce consumption, ownership and replay
-- handling. Server API alone may call it. Browser JWT cannot invoke this RPC.
create function public.warboost_test_contract_action(p_user_id uuid,p_action text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
  c public.warboost_test_contracts; t public.warboost_test_terms;
  e public.warboost_test_contract_events; o public.warboost_test_contract_events;
  ch public.warboost_test_withdrawal_challenges; result jsonb; deadline timestamptz;
begin
  if p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;
  -- Cross-instance serialization, including different idempotency keys.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,34));
  if p_action='list' then
    select coalesce(jsonb_agg(jsonb_build_object('id',id,'locale',locale,
      'terms_version',terms_version,'accepted_at',accepted_at) order by accepted_at desc),'[]'::jsonb)
      into result from warboost_test_contracts where user_id=p_user_id;
    return jsonb_build_object('contracts',result);
  end if;
  if p_action='accept' then
    select * into c from warboost_test_contracts where user_id=p_user_id and request_id=(p_input->>'request_id')::uuid;
    if found then
      if c.terms_version<>p_input->>'version' or c.locale<>p_input->>'locale' or c.terms_sha256<>p_input->>'sha256'
        then raise exception 'IDEMPOTENCY_CONTENT_CONFLICT'; end if;
      return jsonb_build_object('contract_id',c.id,'accepted_at',c.accepted_at,'duplicate',true);
    end if;
    select * into t from warboost_test_terms where version=p_input->>'version' and locale=p_input->>'locale' and approved_test;
    if not found or t.sha256<>p_input->>'sha256' then raise exception 'TEST_TERMS_NOT_REVIEWED'; end if;
    -- Hash is independently checked here, not merely trusted from HTTP/JS.
    if t.sha256<>encode(sha256(convert_to(t.content,'UTF8')),'hex') then raise exception 'TERMS_HASH_MISMATCH'; end if;
    insert into warboost_test_contracts(user_id,request_id,terms_version,locale,terms_sha256,terms_content)
      values(p_user_id,(p_input->>'request_id')::uuid,t.version,t.locale,t.sha256,t.content) returning * into c;
    return jsonb_build_object('contract_id',c.id,'accepted_at',c.accepted_at,
      'order_confirmed',false,'delivery_confirmed',false);
  end if;
  select * into c from warboost_test_contracts where id=(p_input->>'contract_id')::uuid and user_id=p_user_id;
  if not found then raise sqlstate 'PT404' using message='CONTRACT_NOT_FOUND'; end if;
  if p_action='document' then
    select coalesce(jsonb_agg(to_jsonb(x) order by created_at,id),'[]'::jsonb) into result
      from warboost_test_contract_events x where contract_id=c.id;
    return jsonb_build_object('contract',to_jsonb(c),'events',result,
      'medium','authenticated_download','email_sent',false);
  end if;
  if p_action='order' then
    -- Defense in depth against an accidentally misbound service call.
    if (p_input->>'livemode') is distinct from 'false' or (p_input->>'total')::integer is distinct from 499 or (p_input->>'currency') is distinct from 'eur' or
      (p_input->>'provider_created') is null or
      not exists(select 1 from warboost_billing_accounts where user_id=p_user_id and stripe_customer_id=p_input->>'customer_id') or
      not exists(select 1 from warboost_subscriptions where user_id=p_user_id and livemode=false
        and stripe_subscription_id=p_input->>'subscription_id') then raise exception 'TEST_ORDER_NOT_VERIFIED'; end if;
    if to_timestamp((p_input->>'provider_created')::bigint)<c.accepted_at then
      raise exception 'ORDER_PREDATES_ACCEPTANCE'; end if;
    select * into e from warboost_test_contract_events where contract_id=c.id and kind='order';
    if found then
      if e.payload->>'invoice_id'<>p_input->>'invoice_id' then raise exception 'ORDER_ALREADY_BOUND'; end if;
    else
      insert into warboost_test_contract_events(contract_id,kind,payload)
        values(c.id,'order',p_input-'contract_id') returning * into e;
    end if;
    return jsonb_build_object('order',to_jsonb(e),'delivery_confirmed',false);
  end if;
  if p_action='ack' then
    if not exists(select 1 from warboost_test_contract_events where id=(p_input->>'event_id')::uuid
      and contract_id=c.id and kind in ('order','withdrawal')) then raise exception 'RECEIPT_NOT_FOUND'; end if;
    insert into warboost_test_contract_events(contract_id,kind,payload)
      values(c.id,'ack',jsonb_build_object('event_id',p_input->>'event_id','method','explicit_user_acknowledgement'))
      on conflict do nothing;
    return jsonb_build_object('user_acknowledged',true,'email_sent',false,'legal_medium_qualification','not_certified');
  end if;
  select * into o from warboost_test_contract_events where contract_id=c.id and kind='order';
  if not found then raise exception 'ORDER_CONFIRMATION_REQUIRED'; end if;
  -- Beyond 14 days, accept and flag for legal review, never silently deny a
  -- possible extended right where initial notice/delivery was defective.
  deadline:=to_timestamp((o.payload->>'provider_created')::bigint)+interval '14 days';
  if p_action='withdraw_preview' then
    select * into e from warboost_test_contract_events where contract_id=c.id and kind='withdrawal';
    if found then return jsonb_build_object('recorded',true,'receipt',to_jsonb(e)); end if;
    select * into ch from warboost_test_withdrawal_challenges where contract_id=c.id;
    if not found or ch.expires_at<now() then
      insert into warboost_test_withdrawal_challenges(contract_id) values(c.id)
        on conflict(contract_id) do update set token=gen_random_uuid(),expires_at=now()+interval '15 minutes'
        returning * into ch;
    end if;
    return jsonb_build_object('contract_id',c.id,'terms_version',c.terms_version,'order',to_jsonb(o),
      'confirmation_token',ch.token,'expires_at',ch.expires_at,'indicative_14_day_marker',deadline,
      'requires_legal_review',now()>deadline,'free',true);
  end if;
  if p_action='withdraw' then
    select * into ch from warboost_test_withdrawal_challenges where contract_id=c.id and token=(p_input->>'confirmation_token')::uuid;
    if not found then raise exception 'WITHDRAWAL_CONFIRMATION_INVALID'; end if;
    -- A retry of a committed request returns its immutable receipt, even if
    -- the HTTP response was lost and the challenge has since expired.
    select * into e from warboost_test_contract_events where contract_id=c.id and kind='withdrawal';
    if not found then
      if ch.expires_at<now() then raise exception 'WITHDRAWAL_CONFIRMATION_EXPIRED'; end if;
      insert into warboost_test_contract_events(contract_id,kind,payload)
        values(c.id,'withdrawal',jsonb_build_object('indicative_14_day_marker',deadline,
          'requires_legal_review',now()>deadline,'refund_status','pending_manual_test_review',
          'cancellation_status','not_executed','email_sent',false,'free',true)) returning * into e;
    end if;
    return jsonb_build_object('receipt',to_jsonb(e),'recorded',true,'refunded',false,'email_sent',false);
  end if;
  raise exception 'CONTRACT_ACTION_UNKNOWN';
end $$;

do $$ declare t text;
begin
  foreach t in array array['warboost_test_terms','warboost_test_contracts','warboost_test_contract_events','warboost_test_withdrawal_challenges','warboost_test_charge_policies','warboost_test_charge_evidence'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select,insert on public.%I to service_role',t);
  end loop;
end $$;
-- Challenges alone are renewable. Terms/acceptance/events are append-only.
grant update on public.warboost_test_withdrawal_challenges to service_role;
-- Revocation is necessary if location evidence changes. No public policy.
grant update(revoked) on public.warboost_test_charge_evidence to service_role;
revoke all on function public.warboost_test_contract_action(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.warboost_test_contract_action(uuid,text,jsonb) to service_role;
revoke all on function public.warboost_test_immutable() from public,anon,authenticated;
commit;
