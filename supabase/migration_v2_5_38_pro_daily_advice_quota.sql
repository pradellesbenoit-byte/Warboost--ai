-- Server-only, account-wide daily quota. UTC date, one row per account.
-- A request is counted when admitted to the paid advice engine; scan endpoints are not involved.
create table public.warboost_pro_daily_advice_quota (
  user_id uuid primary key references auth.users(id) on delete cascade,
  usage_day date not null,
  used integer not null check (used between 1 and 50)
);
alter table public.warboost_pro_daily_advice_quota enable row level security;
revoke all on table public.warboost_pro_daily_advice_quota from public, anon, authenticated;
grant select, insert, update on table public.warboost_pro_daily_advice_quota to service_role;
create function public.warboost_reserve_pro_advice(p_user_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  today date := (statement_timestamp() at time zone 'UTC')::date;
  next_reset timestamptz := ((today + 1)::timestamp at time zone 'UTC');
  count_used integer;
begin
  insert into public.warboost_pro_daily_advice_quota as q (user_id, usage_day, used)
  values (p_user_id, today, 1)
  on conflict (user_id) do update
     set usage_day = excluded.usage_day,
         used = case when q.usage_day = excluded.usage_day then q.used + 1 else 1 end
   where q.usage_day < excluded.usage_day
      or (q.usage_day = excluded.usage_day and q.used < 50)
  returning used into count_used;
  return jsonb_build_object('allowed', count_used is not null,
    'remaining', case when count_used is null then 0 else 50 - count_used end,
    'reset_at', next_reset, 'limit', 50);
end;
$$;
revoke all on function public.warboost_reserve_pro_advice(uuid) from public, anon, authenticated;
grant execute on function public.warboost_reserve_pro_advice(uuid) to service_role;
