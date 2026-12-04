-- OPTIONAL REVIEW SCRIPT, NOT A MIGRATION AND NOT EXECUTED.
-- No cron created by v40. Requires existing pg_cron, pg_net, Supabase Vault.
-- Explicit operator configuration only, existing TEST project only:
-- Vault secret warboost_launch_worker_url:
--   https://checkout-test.warboost.fr/api/pro?action=launch_worker
-- Vault secret warboost_launch_worker_token: SAME value as the Preview-only
-- WARBOOST_LAUNCH_WORKER_TOKEN (>=32 chars). Never paste its value into chat/Git.
-- Verify Vercel deployment protection permits the caller; do not disable it.
-- Run after v40 + manual TEST deployment + explicit scheduler authorisation.
-- Capture remains the default. Operational TEST mail/renewals require their
-- separate explicit Preview flags, verified owner, reviewed policy and mandate.
-- Reuses this single job; do not install a second schedule.
do $$
begin
 if not exists(select 1 from pg_extension where extname='pg_cron')
   or not exists(select 1 from pg_extension where extname='pg_net')
   or to_regclass('vault.decrypted_secrets') is null then
   raise exception 'Existing pg_cron / pg_net / Vault required; no extension installed';
 end if;
 if (select count(*) from vault.decrypted_secrets where name='warboost_launch_worker_url'
   and decrypted_secret='https://checkout-test.warboost.fr/api/pro?action=launch_worker')<>1
   or (select count(*) from vault.decrypted_secrets where name='warboost_launch_worker_token'
   and length(decrypted_secret)>=32)<>1 then raise exception 'TEST worker configuration missing';end if;
 if exists(select 1 from cron.job where jobname='warboost-launch-capture-worker')
   then raise exception 'Job already exists: review it, do not create a duplicate';end if;
 perform cron.schedule('warboost-launch-capture-worker','* * * * *',
 $job$
 select net.http_post(
   url := (select decrypted_secret from vault.decrypted_secrets where name='warboost_launch_worker_url'),
   headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||
     (select decrypted_secret from vault.decrypted_secrets where name='warboost_launch_worker_token')),
   body := '{}'::jsonb,timeout_milliseconds := 60000
 );
 $job$);
end $$;
-- Monitor cron.job_run_details AND net._http_response (HTTP result matters).
-- Pause/rollback scheduler only:
-- select cron.unschedule('warboost-launch-capture-worker');
-- Keep outbox, claims and proof archives; never retry an ambiguous job blindly.
