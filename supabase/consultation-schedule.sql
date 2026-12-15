-- Before running: create these two entries using the Supabase Vault UI.
-- consultation_worker_url: the exact HTTPS /api/contact/outbox URL
-- consultation_worker_secret: the same value as CONTACT_WORKER_SECRET in Vercel
-- Do not put secret values into a SQL editor query or source control.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'digitalrajen-consultation-email',
  '* * * * *',
  $job$
    select net.http_post(
      url := endpoint.decrypted_secret,
      headers := jsonb_build_object('Authorization', 'Bearer ' || token.decrypted_secret),
      timeout_milliseconds := 45000
    )
    from vault.decrypted_secrets endpoint
    cross join vault.decrypted_secrets token
    where endpoint.name = 'consultation_worker_url'
      and token.name = 'consultation_worker_secret'
      and exists (
        select 1 from consultation_private.email_outbox
        where (state = 'pending' and next_attempt_at <= now())
           or (state = 'sending' and lease_until < now())
      );
  $job$
);
