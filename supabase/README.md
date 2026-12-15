# Consultation form deployment

This setup is independent of Flodesk and uses no marketing opt-in. The website
can confirm receipt after Supabase commits the enquiry and both email jobs.
SMTP delivery does not block acknowledgement. The worker never reports SMTP
acceptance as proof of inbox delivery.

## Preview configuration

1. Sign in at [Supabase Dashboard](https://supabase.com/dashboard) and authorize
   the CLI with `npx --yes supabase login`. Create or select a **private Free**
   project dedicated to consultation enquiries. In **SQL Editor → New query**,
   run [the migration](migrations/202612150001_consultation_outbox.sql) once.
2. In cPanel, open **Email Accounts → Connect Devices** beside the existing
   mailbox. Use its secure outgoing hostname and full mailbox address. Port
   **465** must use TLS. Use the mailbox password only in Vercel.
3. In the [Vercel project’s Environment Variables settings](https://vercel.com/rajendigitalmkt-2291/rajen01-cj81/settings/environment-variables),
   add these server-only variables under **Preview** for the fix branch. Mark
   secrets as sensitive. Redeploy only the preview to load them.

| Variable | Value |
|---|---|
| `SUPABASE_URL` | The project URL from **Supabase → Connect** |
| `SUPABASE_SECRET_KEY` | A server secret key (`sb_secret_…`) from **Supabase → Settings → API Keys** |
| `CONTACT_HASH_SECRET` | A random secret with at least 32 characters. Keep it stable across retries. |
| `CONTACT_WORKER_SECRET` | A separate random secret with at least 32 characters |
| `CONTACT_SMTP_HOST` | The secure outgoing hostname from cPanel, expected to be `mail.digitalrajen.com` |
| `CONTACT_SMTP_USER` | The existing full mailbox address used as the authenticated sender |
| `CONTACT_SMTP_PASSWORD` | The existing mailbox password |

Use the environment manager or a password manager to generate and store the two
random secrets, never a Git file or chat transcript.

## Scheduler and verification

1. In **Supabase → Integrations → Vault**, add `consultation_worker_url` with the
   exact preview HTTPS URL ending in `/api/contact/outbox`, and
   `consultation_worker_secret` with the same value as Vercel’s
   `CONTACT_WORKER_SECRET`. Avoid putting either secret in SQL history.
2. In **SQL Editor → New query**, run [the scheduler setup](consultation-schedule.sql).
   The scheduler checks once per minute and contacts the worker only when a job
   is due. If Vercel preview protection blocks the scheduler, keep production
   unchanged until the scheduled preview test can be authenticated.
3. Use synthetic test enquiries and a mailbox controlled by the site owner.
   Verify that the page confirms only after storage, repeat the request with the
   same ID, and confirm a single enquiry with one owner job and one customer job.
   Verify SMTP acceptance and separately verify both inbox arrivals.
4. Only after preview tests pass, add the required values to **Production** and
   publish the tested commit. Change the Vault worker URL to
   `https://www.digitalrajen.com/api/contact/outbox`, then re-run the live test.
   If production must be rolled back, promote the prior Vercel deployment and
   pause the scheduler until the worker URL is restored. Keep the database and
   any stored enquiries.

## Inspect email status without exposing message data

```sql
select state, count(*) from consultation_private.email_outbox group by state;
```

`sent` means the SMTP server accepted the message. A definite temporary
rejection is retried with backoff. A `review` entry means acceptance may have
occurred, so the system does not automatically resend it. Check the mail host’s
delivery trace for the job’s Message-ID before choosing whether to requeue.
`failed` means a permanent rejection or that retries were exhausted. In all
cases the enquiry stays in the database.
