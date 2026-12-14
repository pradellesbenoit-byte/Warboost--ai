-- Dedicated withdrawal ledger. No automatic charge, refund or entitlement update.
create table if not exists public.warboost_live_withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  stripe_subscription_id text not null unique check (stripe_subscription_id ~ '^sub_[a-zA-Z0-9]+$'),
  customer_name text not null check (char_length(customer_name) between 2 and 160),
  customer_email text not null check (char_length(customer_email) between 3 and 254),
  received_at timestamptz not null default now(),
  declaration text not null default 'Je me rétracte du contrat WarBoost PRO.',
  receipt_email_id text,
  support_email_id text,
  status text not null default 'received' check (status in ('received','processing','resolved'))
);
alter table public.warboost_live_withdrawals enable row level security;
revoke all on public.warboost_live_withdrawals from public, anon, authenticated;
grant select,insert,update on public.warboost_live_withdrawals to service_role;
