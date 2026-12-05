-- Additive candidate lifecycle safeguards. Local TEST fixture only in this task.
-- Preconditions: V40 and V41 installed. Do not apply remotely without review.
begin;

alter table public.wb_launch_mandates
 add column if not exists consent_version text,
 add column if not exists consent_sha256 text,
 add column if not exists consented_at timestamptz,
 add column if not exists consent_terms_version text,
 add column if not exists location_digest text;

alter table public.wb_launch_outbox
 add column if not exists attempt_count integer not null default 0 check(attempt_count between 0 and 3),
 add column if not exists recipient_digest text,
 add column if not exists transport_mode text;

alter table public.wb_launch_events drop constraint if exists wb_launch_events_kind_check;
alter table public.wb_launch_events add constraint wb_launch_events_kind_check
 check(kind in ('document','order','withdrawal','cancellation','refund',
  'renewal_paid','renewal_payment_failed','renewal_authentication_required','renewal_review_required'));

create table public.wb_launch_card_updates(
 nonce uuid primary key default gen_random_uuid(),
 contract_id uuid not null references public.wb_launch_contracts(id),
 user_id uuid not null references auth.users(id),
 customer_id text not null,
 setup_intent_id text unique,
 consent_version text not null,
 consent_sha256 text not null check(consent_sha256 ~ '^[a-f0-9]{64}$'),
 state text not null check(state in ('creating','bound','evidence_pending','activated','failed')),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create table public.wb_launch_cards(
 contract_id uuid primary key references public.wb_launch_contracts(id),
 user_id uuid not null references auth.users(id),
 customer_id text not null,
 pm_id text not null,
 setup_intent_id text not null unique,
 country text not null check(country ~ '^[A-Z]{2}$'),
 billing_digest text not null check(billing_digest ~ '^[a-f0-9]{64}$'),
 territory_rule text not null,
 avs_line1 text not null check(avs_line1='pass'),
 avs_postal text not null check(avs_postal='pass'),
 consent_version text not null,
 consent_sha256 text not null check(consent_sha256 ~ '^[a-f0-9]{64}$'),
 consented_at timestamptz not null,
 updated_at timestamptz not null default clock_timestamp(),
 unique(contract_id,pm_id)
);
alter table public.wb_launch_card_updates enable row level security;
alter table public.wb_launch_cards enable row level security;
revoke all on public.wb_launch_card_updates,public.wb_launch_cards from public,anon,authenticated,service_role;
grant select on public.wb_launch_card_updates,public.wb_launch_cards to service_role;

create function public.wb_launch_card(p_user uuid,p_contract uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c wb_launch_contracts; a wb_launch_card_updates; card wb_launch_cards;
        cust text; consent_version constant text:='launch-recurring-card-fr-v1';
        consent_sha constant text:='40bebeb6288a57ddae5348ac172b0f56b69dcd27c43f1e54dde80e1e2f1675d7';
begin
 select * into c from wb_launch_contracts where id=p_contract and user_id=p_user for update;
 if not found then raise exception 'LAUNCH_CONTRACT_NOT_FOUND';end if;
 select * into card from wb_launch_cards where contract_id=c.id;
 if p_action='read' then
  select * into a from wb_launch_card_updates where contract_id=c.id
   and state in ('creating','bound','evidence_pending') order by created_at desc limit 1;
  return jsonb_build_object('card',case when card.contract_id is null then null else to_jsonb(card) end,
   'attempt',case when a.nonce is null then null else to_jsonb(a) end);
 end if;
 if p_action='begin' then
  if p_input->>'consent_version' is distinct from consent_version or
     p_input->>'consent_sha' is distinct from consent_sha or
     p_input->>'confirmed' is distinct from 'true' or p_input->>'customer_id' !~ '^cus_[A-Za-z0-9]+$'
   then raise exception 'LAUNCH_CARD_CONSENT_REQUIRED';end if;
  select stripe_customer_id into cust from warboost_billing_accounts where user_id=p_user;
  if cust is distinct from p_input->>'customer_id' then raise exception 'LAUNCH_CUSTOMER_OWNER_MISMATCH';end if;
  if not exists(select 1 from wb_launch_periods p join wb_launch_payment_ops o on o.period_id=p.id
   where p.contract_id=c.id and p.state='paid' and o.phase='paid' and p.proof->>'provider_verified'='true'
    and p.proof->>'source'='stripe_test' and p.proof->>'livemode'='false'
    and not exists(select 1 from wb_launch_events e where e.contract_id=c.id and e.kind='refund'))
   then raise exception 'LAUNCH_PAID_CONTRACT_REQUIRED';end if;
  if exists(select 1 from wb_launch_events e where e.contract_id=c.id and e.kind in ('withdrawal','cancellation','refund'))
   then raise exception 'LAUNCH_CONTRACT_STOPPED';end if;
  -- A rejected setup is closed (kept for audit); a new explicit attempt starts fresh.
  update wb_launch_card_updates set state='failed',updated_at=clock_timestamp()
   where contract_id=c.id and state='evidence_pending';
  select * into a from wb_launch_card_updates where contract_id=c.id
   and state in ('creating','bound') order by created_at desc limit 1 for update;
  if a.nonce is not null then
   if a.customer_id is distinct from cust or a.consent_sha256 is distinct from consent_sha
    then raise exception 'LAUNCH_CARD_SETUP_REVIEW_REQUIRED';end if;
   return jsonb_build_object('nonce',a.nonce,'customer_id',a.customer_id,'setup_id',a.setup_intent_id,
    'state',a.state,'create_allowed',false);
  end if;
  insert into wb_launch_card_updates(contract_id,user_id,customer_id,consent_version,consent_sha256,state)
   values(c.id,p_user,cust,consent_version,consent_sha,'creating') returning * into a;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'card_setup_started',
   jsonb_build_object('nonce',a.nonce,'consent_version',consent_version,'consent_sha256',consent_sha));
  return jsonb_build_object('nonce',a.nonce,'customer_id',cust,'state','creating','create_allowed',true);
 end if;
 if p_action in ('bind','activate','pending') then
  select * into a from wb_launch_card_updates where nonce=(p_input->>'nonce')::uuid
   and contract_id=c.id and user_id=p_user for update;
  if not found then raise exception 'LAUNCH_CARD_SETUP_NOT_FOUND';end if;
 end if;
 if p_action='bind' then
  if coalesce(p_input->>'setup_id','') !~ '^seti_[A-Za-z0-9]+$' or
   (a.setup_intent_id is not null and a.setup_intent_id is distinct from p_input->>'setup_id')
   then raise exception 'LAUNCH_SETUP_REBIND_FORBIDDEN';end if;
  update wb_launch_card_updates set setup_intent_id=p_input->>'setup_id',state='bound',
   updated_at=clock_timestamp() where nonce=a.nonce;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'card_setup_bound',
   jsonb_build_object('setup_intent_id',p_input->>'setup_id'));
  return jsonb_build_object('state','bound','setup_id',p_input->>'setup_id');
 end if;
 if p_action='pending' then
  update wb_launch_card_updates set state='evidence_pending',updated_at=clock_timestamp() where nonce=a.nonce;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'card_setup_evidence_pending',
   jsonb_build_object('nonce',a.nonce,'reasons',coalesce(p_input->'reasons','[]'::jsonb)));
  return jsonb_build_object('state','evidence_pending','card_changed',false);
 end if;
 if p_action='activate' then
  if a.setup_intent_id is distinct from p_input->>'setup_id' or
    p_input->>'provider_verified' is distinct from 'true' or p_input->>'livemode' is distinct from 'false' or
    p_input->>'setup_status' is distinct from 'succeeded' or
    p_input->>'customer_id' is distinct from a.customer_id or
    p_input->>'consent_sha' is distinct from consent_sha or
    p_input->>'territory_rule' is distinct from 'billing-vat-territory-2026-12-04-v1' or
    coalesce(p_input->>'country','') !~ '^[A-Z]{2}$' or
    coalesce(p_input->>'billing_digest','') !~ '^[a-f0-9]{64}$' or
    p_input->>'avs_line1' is distinct from 'pass' or p_input->>'avs_postal' is distinct from 'pass' or
    p_input->>'country' is distinct from c.country or coalesce(p_input->>'pm_id','') !~ '^pm_[A-Za-z0-9]+$' or
    not exists(select 1 from wb_launch_periods where contract_id=c.id and state='paid' and proof->>'source'='stripe_test')
   then raise exception 'LAUNCH_CARD_EVIDENCE_REQUIRED';end if;
  if exists(select 1 from wb_launch_events e where e.contract_id=c.id and e.kind in ('withdrawal','cancellation','refund'))
   then raise exception 'LAUNCH_CONTRACT_STOPPED';end if;
  -- Keep the replaced binding in the immutable audit before overwriting.
  insert into wb_launch_audit(contract_id,kind,detail)
   select c.id,'card_mandate_replaced',jsonb_build_object('customer_id',m.customer_id,'pm_id',m.pm_id,
    'consent_version',m.consent_version,'consent_sha256',m.consent_sha256,'active',m.active)
   from wb_launch_mandates m where m.contract_id=c.id;
  insert into wb_launch_cards(contract_id,user_id,customer_id,pm_id,setup_intent_id,country,billing_digest,
   territory_rule,avs_line1,avs_postal,consent_version,consent_sha256,consented_at)
   values(c.id,p_user,a.customer_id,p_input->>'pm_id',a.setup_intent_id,p_input->>'country',p_input->>'billing_digest',
    p_input->>'territory_rule','pass','pass',consent_version,consent_sha,clock_timestamp())
   on conflict(contract_id) do update set customer_id=excluded.customer_id,pm_id=excluded.pm_id,
    setup_intent_id=excluded.setup_intent_id,country=excluded.country,billing_digest=excluded.billing_digest,
    territory_rule=excluded.territory_rule,avs_line1='pass',avs_postal='pass',
    consent_version=excluded.consent_version,consent_sha256=excluded.consent_sha256,
    consented_at=excluded.consented_at,updated_at=clock_timestamp();
  insert into wb_launch_mandates(contract_id,customer_id,pm_id,consent_version,consent_sha256,consented_at,
   consent_terms_version,location_digest,active)
   values(c.id,a.customer_id,p_input->>'pm_id',consent_version,consent_sha,clock_timestamp(),c.terms_version,
    p_input->>'billing_digest',true)
   on conflict(contract_id) do update set customer_id=excluded.customer_id,pm_id=excluded.pm_id,
    consent_version=excluded.consent_version,consent_sha256=excluded.consent_sha256,
    consented_at=excluded.consented_at,consent_terms_version=excluded.consent_terms_version,
    location_digest=excluded.location_digest,active=true;
  update wb_launch_card_updates set state='activated',updated_at=clock_timestamp() where nonce=a.nonce;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'card_updated',
   jsonb_build_object('setup_intent_id',a.setup_intent_id,'pm_id',p_input->>'pm_id',
    'billing_digest',p_input->>'billing_digest','country',p_input->>'country',
    'consent_sha256',consent_sha,'avs_line1','pass','avs_postal','pass'));
  return jsonb_build_object('state','active','card_changed',true);
 end if;
 raise exception 'LAUNCH_CARD_ACTION_UNKNOWN';
end $$;

create or replace function public.wb_launch_due() returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (
 select c.id contract_id,c.user_id,p.id period_id from wb_launch_periods p
 join wb_launch_contracts c on c.id=p.contract_id
 join wb_launch_mandates m on m.contract_id=c.id and m.active
 join wb_launch_cards card on card.contract_id=c.id and card.user_id=c.user_id
  and card.customer_id=m.customer_id and card.pm_id=m.pm_id
 where p.state='due' and p.period_index>0 and p.due_at<=clock_timestamp()
 and m.consent_version='launch-recurring-card-fr-v1'
 and m.consent_sha256='40bebeb6288a57ddae5348ac172b0f56b69dcd27c43f1e54dde80e1e2f1675d7'
 and not exists(select 1 from wb_launch_events e where e.contract_id=c.id and e.kind in ('withdrawal','cancellation','refund'))
 order by p.due_at limit 1)t
$$;

create or replace function public.wb_launch_delivery(p_user uuid,p_contract uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c wb_launch_contracts;j wb_launch_outbox;e wb_launch_events;s text;
begin
 select * into c from wb_launch_contracts where id=p_contract and user_id=p_user for update;
 if not found then raise exception 'LAUNCH_CONTRACT_NOT_FOUND';end if;
 if p_action='claim' then
  if p_input->>'not_before' is null then raise exception 'LAUNCH_DISPATCH_EPOCH_REQUIRED';end if;
  select o.* into j from wb_launch_outbox o join wb_launch_events x on x.id=o.event_id
   where x.contract_id=c.id and o.created_at>=(p_input->>'not_before')::timestamptz
    and (o.state='queued' or o.state='failed_certain' and p_input->>'retry'='true' and o.attempt_count<3)
    and (p_input->>'job_id' is null or o.id=(p_input->>'job_id')::uuid)
   order by o.created_at limit 1 for update of o skip locked;
  if not found then return jsonb_build_object('state','empty');end if;
  update wb_launch_outbox set state='processing',token=gen_random_uuid(),attempt_count=attempt_count+1
   where id=j.id returning * into j;
  select * into e from wb_launch_events where id=j.event_id;
  return jsonb_build_object('state','claimed','job',to_jsonb(j),'event',to_jsonb(e));
 end if;
 select o.* into j from wb_launch_outbox o join wb_launch_events x on x.id=o.event_id
  where x.contract_id=c.id and o.id=(p_input->>'job_id')::uuid for update of o;
 if not found or j.state<>'processing' or j.token is distinct from (p_input->>'token')::uuid
  then raise exception 'LAUNCH_MAIL_LEASE_LOST';end if;
 if p_action='prepare' then
  if coalesce(p_input->>'digest','')!~'^[a-f0-9]{64}$' or
   coalesce(p_input->>'recipient_digest','')!~'^[a-f0-9]{64}$' or
   p_input->>'mode' not in ('ovh_capture','ovh_owner') or j.digest is not null
   then raise exception 'LAUNCH_MAIL_DIGEST_REQUIRED';end if;
  update wb_launch_outbox set digest=p_input->>'digest',recipient_digest=p_input->>'recipient_digest',
   transport_mode=p_input->>'mode' where id=j.id;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'mail_prepared',
   jsonb_build_object('job_id',j.id,'recipient_digest',p_input->>'recipient_digest',
    'transport_mode',p_input->>'mode','digest',p_input->>'digest'));
  return jsonb_build_object('state','prepared');
 end if;
 if p_action='finish' then
  s:=p_input->>'state';
  if s not in ('accepted','failed_certain','indeterminate') then raise exception 'LAUNCH_MAIL_RESULT_INVALID';end if;
  if j.digest is null and s='accepted' then raise exception 'LAUNCH_MAIL_PREPARE_REQUIRED';end if;
  update wb_launch_outbox set state=s,token=null,finished_at=clock_timestamp() where id=j.id;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'mail_'||s,
   jsonb_build_object('job_id',j.id,'received',false,'attempt_count',j.attempt_count));
  return jsonb_build_object('state',s,'received',false,'attempt_count',j.attempt_count);
 end if;
 raise exception 'LAUNCH_DELIVERY_ACTION_UNKNOWN';
end $$;

create or replace function public.wb_launch_runtime(p_user uuid,p_contract uuid,p_action text,p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare c wb_launch_contracts; p wb_launch_periods; o wb_launch_payment_ops; m wb_launch_mandates;
 inv wb_launch_invoices; n bigint; result jsonb; newstate text; card wb_launch_cards;
begin
 select * into c from wb_launch_contracts where id=p_contract and user_id=p_user for update;
 if not found then raise exception 'LAUNCH_CONTRACT_NOT_FOUND';end if;
 select * into p from wb_launch_periods where contract_id=c.id and id=(p_input->>'period_id')::uuid for update;
 if not found then raise exception 'LAUNCH_PERIOD_NOT_FOUND';end if;
 select * into o from wb_launch_payment_ops where period_id=p.id for update;
 if p_action='view' then return jsonb_build_object('op',case when o.period_id is null then null else to_jsonb(o) end,
  'period_end',c.accepted_at+(p.period_index+1)*interval '1 month','period_start',p.due_at,
  'invoice',(select to_jsonb(i) from wb_launch_invoices i where i.period_id=p.id),
  'credit',(select to_jsonb(i) from wb_launch_credit_notes i where i.period_id=p.id));end if;
 if p_action='refund' then
  if p.state='refunded' then return jsonb_build_object('state','refunded','duplicate',true);end if;
  select * into inv from wb_launch_invoices where period_id=p.id;
  if p.state<>'paid' or p_input->'proof'->>'intent_id' is distinct from o.intent_id
   or p_input->'proof'->>'invoice_number' is distinct from inv.number
   or p_input->'proof'->>'provider_verified' is distinct from 'true'
   or p_input->'proof'->>'livemode' is distinct from 'false'
   or p_input->'proof'->>'status' is distinct from 'succeeded'
   or p_input->'proof'->>'amount' is distinct from '499'
   or p_input->'proof'->>'currency' is distinct from 'eur'
   or coalesce(p_input->'proof'->>'refund_id','')!~'^re_[A-Za-z0-9]+$'
   then raise exception 'LAUNCH_REFUND_PROOF_REQUIRED';end if;
  select next_number into n from wb_launch_invoice_counter where singleton for update;
  update wb_launch_invoice_counter set next_number=n+1 where singleton;
  insert into wb_launch_credit_notes(period_id,number,document,sha256)
   values(p.id,'WB-TEST-'||extract(year from clock_timestamp() at time zone 'Europe/Paris')::text||'-'||lpad(n::text,8,'0'),p_input->'document',p_input->>'sha256');
  update wb_launch_periods set state='refunded' where id=p.id;
  update wb_launch_mandates set active=false where contract_id=c.id;
  update wb_launch_periods set state='canceled' where contract_id=c.id and state='due';
  insert into wb_launch_events(contract_id,kind,payload,source_key) values(c.id,'refund',p_input->'proof',p.id::text) on conflict do nothing;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'external_refund_verified',p_input->'proof');
  return jsonb_build_object('state','refunded','provider_verified',true,'credit_note_available',true);
 end if;
 if p_action='observe_bind' then
  if not o.create_started or o.intent_id is not null and o.intent_id<>p_input->>'intent_id'
   or coalesce(p_input->>'intent_id','')!~'^pi_[A-Za-z0-9]+$' then raise exception 'LAUNCH_REBIND_FORBIDDEN';end if;
  update wb_launch_payment_ops set intent_id=p_input->>'intent_id' where period_id=p.id;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'signed_event_intent_bound',
   jsonb_build_object('intent_id',p_input->>'intent_id'));
  return jsonb_build_object('bound',true);
 end if;
 if p_action='block' then
  -- Renewal refused BEFORE any provider call: park it for authenticated user
  -- action so the worker never loops on it. No op, no PI, no debit.
  if p.period_index=0 or p.state<>'due' or (o.period_id is not null and (o.leased or o.intent_id is not null))
   then return jsonb_build_object('state',p.state,'blocked',false);end if;
  if coalesce(p_input->>'reason','') !~ '^LAUNCH_[A-Z0-9_]{1,80}$' then raise exception 'LAUNCH_BLOCK_REASON_REQUIRED';end if;
  update wb_launch_periods set state='review_required' where id=p.id;
  insert into wb_launch_events(contract_id,kind,payload,source_key) values(c.id,'renewal_review_required',
   jsonb_build_object('period_id',p.id,'state','review_required','reason',p_input->>'reason','amount',499,'currency','eur',
    'executed',false),p.id::text) on conflict do nothing;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'renewal_blocked_before_provider',
   jsonb_build_object('period_id',p.id,'reason',p_input->>'reason'));
  return jsonb_build_object('state','review_required','blocked',true,'executed',false);
 end if;
 if p_action='claim' then
  if o.phase='paid' then return jsonb_build_object('acquired',false,'state','paid');end if;
  if exists(select 1 from wb_launch_events where contract_id=c.id and kind in ('withdrawal','cancellation','refund'))
   then raise exception 'LAUNCH_CONTRACT_STOPPED';end if;
  -- Never before the server due date. Resumable states keep the same op/PI.
  if p.state in ('paid','refunded','canceled','simulated_paid') or p.due_at>clock_timestamp()
   then raise exception 'LAUNCH_PERIOD_NOT_DUE';end if;
  if p.period_index>0 then
   select * into m from wb_launch_mandates where contract_id=c.id and active for update;
   select * into card from wb_launch_cards where contract_id=c.id for update;
   if not found or m.contract_id is null or m.customer_id is distinct from p_input->>'customer_id' or
    m.pm_id is distinct from p_input->>'pm_id' or m.consent_version is distinct from 'launch-recurring-card-fr-v1' or
    m.consent_sha256 is distinct from '40bebeb6288a57ddae5348ac172b0f56b69dcd27c43f1e54dde80e1e2f1675d7' or
    card.pm_id is distinct from m.pm_id or card.customer_id is distinct from m.customer_id or
    card.billing_digest is distinct from p_input->>'billing_digest' then
     raise exception 'LAUNCH_ACTIVE_MANDATE_AND_CONTRACT_CARD_REQUIRED';end if;
  end if;
  if o.leased then
   if p_input->>'recover' is distinct from 'true' or o.updated_at>clock_timestamp()-interval '5 minutes'
    then return jsonb_build_object('acquired',false,'state','processing');end if;
   insert into wb_launch_audit(contract_id,kind) values(c.id,'operator_recovery');
  end if;
  if o.period_id is null then
   if p.period_index=0 and
    (p_input->>'recurring_consent' is distinct from 'true' or
     p_input->>'recurring_consent_version' is distinct from 'launch-recurring-card-fr-v1' or
     p_input->>'recurring_consent_sha' is distinct from '40bebeb6288a57ddae5348ac172b0f56b69dcd27c43f1e54dde80e1e2f1675d7')
    then raise exception 'LAUNCH_RECURRING_CONSENT_REQUIRED';end if;
   result:=wb_launch_action(p_user,'reserve',p_input||jsonb_build_object('contract_id',c.id));
   if result->>'acquired' is distinct from 'true' then raise exception 'LAUNCH_PERIOD_ALREADY_RESERVED';end if;
   if p.period_index=0 then
    insert into wb_launch_mandates(contract_id,customer_id,pm_id,consent_version,consent_sha256,consented_at,consent_terms_version)
    values(c.id,p_input->>'customer_id',p_input->>'pm_id','launch-recurring-card-fr-v1',
     '40bebeb6288a57ddae5348ac172b0f56b69dcd27c43f1e54dde80e1e2f1675d7',clock_timestamp(),c.terms_version)
     on conflict(contract_id) do nothing;
   end if;
   insert into wb_launch_payment_ops(period_id,contract_id,user_id,customer_id,pm_id,decision,snapshot)
    values(p.id,c.id,p_user,p_input->>'customer_id',p_input->>'pm_id',p_input->'decision',p_input->'snapshot');
  end if;
  update wb_launch_payment_ops set leased=true,token=gen_random_uuid(),updated_at=clock_timestamp()
   where period_id=p.id returning * into o;
  return jsonb_build_object('acquired',true,'op',to_jsonb(o));
 end if;
 if o.period_id is null then raise exception 'LAUNCH_OPERATION_REQUIRED';end if;
 if p_action='settle' then
  if o.phase='paid' then return (select to_jsonb(i) from wb_launch_invoices i where i.period_id=p.id);end if;
  if not o.capture_started or p_input->'proof'->>'intent_id' is distinct from o.intent_id
   or p_input->'proof'->>'provider_verified' is distinct from 'true'
   or p_input->'proof'->>'source' is distinct from 'stripe_test'
   or p_input->'proof'->>'livemode' is distinct from 'false'
   or p_input->'proof'->>'amount' is distinct from '499'
   or p_input->'proof'->>'currency' is distinct from 'eur'
   or p_input->'proof'->>'status' is distinct from 'succeeded'
   or coalesce(p_input->>'sha256','')!~'^[a-f0-9]{64}$' then raise exception 'LAUNCH_SETTLEMENT_REQUIRED';end if;
  select next_number into n from wb_launch_invoice_counter where singleton for update;
  update wb_launch_invoice_counter set next_number=n+1 where singleton;
  insert into wb_launch_invoices(period_id,number,document,sha256)
   values(p.id,'WB-TEST-'||extract(year from clock_timestamp() at time zone 'Europe/Paris')::text||'-'||lpad(n::text,8,'0'),p_input->'document',p_input->>'sha256')
   returning * into inv;
  update wb_launch_payment_ops set phase='paid',leased=false,token=null,updated_at=clock_timestamp() where period_id=p.id;
  update wb_launch_periods set state='paid',proof=(p_input->'proof')||jsonb_build_object('invoice_number',inv.number) where id=p.id;
  insert into wb_launch_events(contract_id,kind,payload,source_key)
   values(c.id,case when p.period_index=0 then 'order' else 'renewal_paid' end,
    (p_input->'proof')||jsonb_build_object('invoice_number',inv.number),p.id::text) on conflict do nothing;
  insert into wb_launch_periods(contract_id,due_at,period_key,period_index)
   values(c.id,c.accepted_at+(p.period_index+1)*interval '1 month','monthly-'||(p.period_index+1)::text,p.period_index+1)
   on conflict do nothing;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'supplier_payment_verified',p_input->'proof');
  return to_jsonb(inv);
 end if;
 if o.phase='paid' then return jsonb_build_object('state','paid');end if;
 if not o.leased or o.token is distinct from (p_input->>'token')::uuid then raise exception 'LAUNCH_PAYMENT_LEASE_LOST';end if;
 if p_action='checkpoint' then
  if o.intent_id is not null and p_input ? 'intent_id' and o.intent_id is distinct from p_input->>'intent_id' then raise exception 'LAUNCH_REBIND_FORBIDDEN';end if;
  update wb_launch_payment_ops set intent_id=coalesce(intent_id,p_input->>'intent_id'),
   create_started=create_started or coalesce((p_input->>'create_started')::boolean,false),
   capture_started=capture_started or coalesce((p_input->>'capture_started')::boolean,false),
   confirm_round=coalesce((p_input->>'confirm_round')::integer,confirm_round),phase=coalesce(p_input->>'phase',phase),
   updated_at=clock_timestamp() where period_id=p.id returning * into o;
  return to_jsonb(o);
 end if;
 if p_action='release' then
  newstate:=p_input->>'state';
  if newstate not in ('authentication_required','payment_failed','review_required') then raise exception 'LAUNCH_STATE_INVALID';end if;
  update wb_launch_payment_ops set phase=newstate,leased=false,token=null,updated_at=clock_timestamp() where period_id=p.id;
  update wb_launch_periods set state=newstate where id=p.id;
  if p.period_index>0 then
   insert into wb_launch_events(contract_id,kind,payload,source_key) values(c.id,
    case newstate when 'authentication_required' then 'renewal_authentication_required'
     when 'payment_failed' then 'renewal_payment_failed' else 'renewal_review_required' end,
    jsonb_build_object('period_id',p.id,'state',newstate,'amount',499,'currency','eur'),p.id::text)
    on conflict do nothing;
  end if;
  insert into wb_launch_audit(contract_id,kind,detail) values(c.id,'payment_'||newstate,p_input->'proof');
  return jsonb_build_object('state',newstate,'executed',false);
 end if;
 raise exception 'LAUNCH_RUNTIME_ACTION_UNKNOWN';
end $$;

revoke all on function public.wb_launch_card(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.wb_launch_card(uuid,uuid,text,jsonb) to service_role;
commit;
