// LOCAL interface fixture for the externally applied contract v34.
// Not a claim to reproduce or audit the remote migration.
export const contractInterfaceSchema=`
create role anon;create role authenticated;create role service_role;
create table warboost_test_terms(version text,locale text,content text,sha256 text,
 approved_test boolean,created_at timestamptz default clock_timestamp(),primary key(version,locale));
create table warboost_test_contracts(id uuid primary key default gen_random_uuid(),user_id uuid not null,
 request_id uuid unique,terms_version text,locale text,terms_content text,terms_sha256 text,
 accepted_at timestamptz not null default clock_timestamp());
create table warboost_test_contract_events(id uuid primary key default gen_random_uuid(),
 contract_id uuid references warboost_test_contracts(id),kind text,payload jsonb,
 created_at timestamptz default now(),unique(contract_id,kind));
create function warboost_test_immutable() returns trigger language plpgsql as $$
 begin raise exception 'IMMUTABLE';end $$;
create trigger contract_immutable before update or delete on warboost_test_contracts
 for each row execute function warboost_test_immutable();
create trigger terms_immutable before update or delete on warboost_test_terms
 for each row execute function warboost_test_immutable();
create table warboost_billing_accounts(user_id uuid primary key,stripe_customer_id text unique);
create table warboost_subscriptions(user_id uuid,stripe_subscription_id text,livemode boolean,status text,
 cancel_at_period_end boolean default false,updated_at timestamptz);
create function warboost_test_contract_action(p_user_id uuid,p_action text,p_input jsonb)
returns jsonb language plpgsql as $$
declare c warboost_test_contracts;t warboost_test_terms;e warboost_test_contract_events;rows jsonb;
begin
 if p_action='list' then
  select coalesce(jsonb_agg(to_jsonb(a)),'[]') into rows from warboost_test_contracts a where user_id=p_user_id;
  return jsonb_build_object('contracts',rows);
 elsif p_action='accept' then
  select * into c from warboost_test_contracts where request_id=(p_input->>'request_id')::uuid;
  if found and c.user_id<>p_user_id then raise exception 'CONTRACT_OWNER_MISMATCH';end if;
  if c.id is null then
   select * into t from warboost_test_terms where version=p_input->>'version'
    and locale=p_input->>'locale' and sha256=p_input->>'sha256' and approved_test;
   if not found then raise exception 'TERMS_MISMATCH';end if;
   insert into warboost_test_contracts(user_id,request_id,terms_version,locale,terms_content,terms_sha256)
    values(p_user_id,(p_input->>'request_id')::uuid,t.version,t.locale,t.content,t.sha256) returning * into c;
  end if;
  return jsonb_build_object('contract_id',c.id,'accepted_at',c.accepted_at,'email_sent',false);
 end if;
 select * into c from warboost_test_contracts where id=(p_input->>'contract_id')::uuid and user_id=p_user_id;
 if not found then raise exception 'CONTRACT_NOT_FOUND';end if;
 if p_action='document' then
  select coalesce(jsonb_agg(to_jsonb(a)),'[]') into rows from warboost_test_contract_events a where contract_id=c.id;
  return jsonb_build_object('contract',to_jsonb(c),'events',rows,'email_sent',false);
 elsif p_action in ('order','withdraw') then
  insert into warboost_test_contract_events(contract_id,kind,payload)
   values(c.id,case when p_action='withdraw' then 'withdrawal' else 'order' end,
    p_input-'contract_id') on conflict do nothing returning * into e;
  return jsonb_build_object('order',to_jsonb(e),'recorded',true,'email_sent',false);
 end if;
 raise exception 'FIXTURE_ACTION_UNSUPPORTED';
end $$;
`;
