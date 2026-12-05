-- WarBoost V2.5.36 — reconcile the earlier LIVE billing ledger with the current
-- TEST/LIVE schema. PREPARATION ONLY: apply MANUALLY, after
--   migration_v2_5_32_stripe_test_01.sql, migration_v2_5_32_stripe_test_02_beta_cohort.sql,
--   migration_v2_5_33_live_billing_preparation.sql and migration_v2_5_34_test_contracts.sql,
-- first on an isolated copy of the production schema, never directly in production
-- without separate approval.
--
-- Read-only production audit (5 Dec 2026, schema metadata only, no rows read):
--   present: warboost_subscriptions (without livemode/stripe_product_id),
--            warboost_live_subscriptions, warboost_live_billing_accounts, warboost_live_* RPCs;
--   absent:  warboost_pro_grants, warboost_billing_accounts.
--
-- Strictly additive: no DROP, no DELETE, no UPDATE of an existing linked value.
-- The earlier ledger tables are kept untouched (the server keeps reading
-- warboost_live_subscriptions). Rows are only COPIED where the current ledger has
-- nothing for that user, so a webhook replay later updates the same subscription.
-- No Stripe call, no LIVE activation, no auth/alliance/rank change.
begin;
set local lock_timeout='5s';
set local statement_timeout='30s';

do $$
begin
  if to_regclass('public.warboost_billing_accounts') is null
     or to_regclass('public.warboost_pro_grants') is null then
    raise exception 'Apply migration_v2_5_32_stripe_test_01.sql and _02 first';
  end if;
  if not exists(select 1 from information_schema.columns where table_schema='public'
       and table_name='warboost_billing_accounts' and column_name='stripe_live_customer_id')
     or not exists(select 1 from information_schema.columns where table_schema='public'
       and table_name='warboost_subscriptions' and column_name='livemode') then
    raise exception 'Apply migration_v2_5_33_live_billing_preparation.sql first';
  end if;

  if to_regclass('public.warboost_live_billing_accounts') is not null then
    -- Link existing LIVE Stripe customers without overwriting any existing link
    -- and without stealing a customer already linked to another account.
    insert into public.warboost_billing_accounts(user_id,stripe_live_customer_id)
    select l.user_id,l.stripe_customer_id
    from public.warboost_live_billing_accounts l
    join auth.users u on u.id=l.user_id
    where l.stripe_customer_id is not null
      and not exists(select 1 from public.warboost_billing_accounts b where b.stripe_live_customer_id=l.stripe_customer_id)
    on conflict(user_id) do update set stripe_live_customer_id=excluded.stripe_live_customer_id
      where public.warboost_billing_accounts.stripe_live_customer_id is null;
  end if;

  if to_regclass('public.warboost_live_subscriptions') is not null then
    -- Copy LIVE subscriptions only for users with no row in the current ledger.
    -- An existing TEST row is never replaced; the server reads both ledgers and
    -- verifies each row (exact LIVE price/product, status active, period end).
    insert into public.warboost_subscriptions(user_id,stripe_customer_id,stripe_subscription_id,
      stripe_price_id,stripe_product_id,plan,status,cancel_at_period_end,current_period_end,
      livemode,provider_event_created,provider_event_id,updated_at)
    select s.user_id,s.stripe_customer_id,s.stripe_subscription_id,s.stripe_price_id,s.stripe_product_id,
      s.plan,s.status,s.cancel_at_period_end,s.current_period_end,true,s.provider_event_created,
      s.provider_event_id,s.updated_at
    from public.warboost_live_subscriptions s
    join auth.users u on u.id=s.user_id
    where s.livemode is true
      and not exists(select 1 from public.warboost_subscriptions c where c.user_id=s.user_id)
      and not exists(select 1 from public.warboost_subscriptions c where c.stripe_subscription_id=s.stripe_subscription_id)
    on conflict do nothing;
  end if;
end $$;

-- Earlier ledgers stay server-only.
do $$
declare t text;
begin
  foreach t in array array['warboost_live_subscriptions','warboost_live_billing_accounts'] loop
    if to_regclass('public.'||t) is not null then
      execute format('alter table public.%I enable row level security',t);
      execute format('revoke insert,update,delete on public.%I from public,anon,authenticated',t);
      execute format('grant select on public.%I to service_role',t);
    end if;
  end loop;
end $$;

notify pgrst,'reload schema';
commit;
