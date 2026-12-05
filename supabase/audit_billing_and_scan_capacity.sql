-- WarBoost — READ-ONLY audit of billing (TEST/LIVE) and shared scan capacity.
-- Safe to run on any database: SELECT only, no write, no lock beyond reads.
-- Expected: every row reports present=true. A false row names the migration to
-- apply MANUALLY (TEST database first, production only after approval).
with expected(kind,name,migration) as (values
  ('table','warboost_subscriptions','migration_v2_5_28_hf8_commercial_readiness.sql'),
  ('table','warboost_billing_events','migration_v2_5_28_hf8_commercial_readiness.sql'),
  ('table','warboost_billing_accounts','migration_v2_5_32_stripe_test_01.sql'),
  ('table','warboost_pro_grants','migration_v2_5_32_stripe_test_01.sql'),
  ('table','warboost_billing_policy','migration_v2_5_32_stripe_test_01.sql'),
  ('table','warboost_checkout_attempts','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_apply_billing_snapshot','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_begin_billing_event','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_end_billing_event','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_claim_checkout','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_finish_checkout','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_link_customer','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_lock_billing_account','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_unlock_billing_account','migration_v2_5_32_stripe_test_01.sql'),
  ('function','warboost_claim_existing_beta_grant','migration_v2_5_32_stripe_test_02_beta_cohort.sql'),
  ('table','warboost_live_billing_events','migration_v2_5_33_live_billing_preparation.sql'),
  ('table','warboost_live_checkout_attempts','migration_v2_5_33_live_billing_preparation.sql'),
  ('table','warboost_live_commercial_consents','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_apply_billing_snapshot','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_begin_billing_event','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_end_billing_event','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_claim_checkout','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_finish_checkout','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_link_customer','migration_v2_5_33_live_billing_preparation.sql'),
  ('function','warboost_live_record_commercial_consent','migration_v2_5_33_live_billing_preparation.sql'),
  ('table','warboost_test_terms','migration_v2_5_34_test_contracts.sql'),
  ('table','warboost_test_contracts','migration_v2_5_34_test_contracts.sql'),
  ('function','warboost_test_contract_action','migration_v2_5_34_test_contracts.sql'),
  ('table','wb1_free_scan_usage','migration_v2_5_35_shared_scan_capacity.sql'),
  ('table','wb1_free_scan_daily','migration_v2_5_35_shared_scan_capacity.sql'),
  ('table','wb1_free_scan_ip_daily','migration_v2_5_35_shared_scan_capacity.sql'),
  ('table','wb1_free_budget_policy','migration_v2_5_35_shared_scan_capacity.sql'),
  ('table','wb1_scan_leases','migration_v2_5_35_shared_scan_capacity.sql'),
  ('function','wb1_reserve_free_scan_v2','migration_v2_5_35_shared_scan_capacity.sql'),
  ('function','wb1_begin_scan','migration_v2_5_35_shared_scan_capacity.sql'),
  ('function','wb1_finish_scan','migration_v2_5_35_shared_scan_capacity.sql'),
  ('table','wb1_scan_starts','migration_v2_5_37_free_unlimited_scans.sql'),
  ('column','wb1_free_budget_policy.max_starts_per_user_per_minute','migration_v2_5_37_free_unlimited_scans.sql'),
  ('column','warboost_subscriptions.livemode','migration_v2_5_32_stripe_test_01.sql'),
  ('column','warboost_subscriptions.stripe_product_id','migration_v2_5_32_stripe_test_01.sql'),
  ('column','warboost_billing_accounts.stripe_live_customer_id','migration_v2_5_33_live_billing_preparation.sql')
)
select e.kind,e.name,e.migration,
  case e.kind
    when 'table' then to_regclass('public.'||e.name) is not null
    when 'column' then exists(select 1 from information_schema.columns c where c.table_schema='public'
      and c.table_name=split_part(e.name,'.',1) and c.column_name=split_part(e.name,'.',2))
    else exists(select 1 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname=e.name)
  end as present,
  case when e.kind='table' and to_regclass('public.'||e.name) is not null
    then (select c.relrowsecurity from pg_class c where c.oid=to_regclass('public.'||e.name)) end as rls_enabled,
  case when e.kind='table' and to_regclass('public.'||e.name) is not null
    then has_table_privilege('anon','public.'||e.name,'select') or has_table_privilege('authenticated','public.'||e.name,'insert') end as client_access_warning
from expected e
order by present, e.migration, e.kind, e.name;

-- Earlier LIVE ledger (production, 5 Dec 2026): if these exist, apply
-- migration_v2_5_36_billing_lineage_reconciliation.sql after v2_5_32..v2_5_35.
-- select to_regclass('public.warboost_live_subscriptions'),to_regclass('public.warboost_live_billing_accounts');

-- Scans have no daily quota once v2_5_37 is applied (after v2_5_35): the
-- per_account / per_ip / global_daily columns are historical and not enforced.
-- Current capacity policy (only if the table exists; otherwise this errors harmlessly).
-- select * from public.wb1_free_budget_policy;
