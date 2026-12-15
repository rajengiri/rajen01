begin;

create schema if not exists consultation_private;
revoke all on schema consultation_private from public, anon, authenticated;

create table consultation_private.enquiries (
  id uuid primary key,
  fingerprint text not null,
  source_hash text not null,
  email_hash text not null,
  details jsonb not null,
  created_at timestamptz not null default now()
);
alter table consultation_private.enquiries enable row level security;
create index enquiries_fingerprint_idx on consultation_private.enquiries (fingerprint, created_at desc);
create index enquiries_source_idx on consultation_private.enquiries (source_hash, created_at desc);
create index enquiries_email_idx on consultation_private.enquiries (email_hash, created_at desc);

create table consultation_private.email_outbox (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references consultation_private.enquiries(id),
  kind text not null check (kind in ('owner', 'customer')),
  state text not null default 'pending' check (state in ('pending', 'sending', 'sent', 'failed', 'review')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  lease_until timestamptz,
  sent_at timestamptz,
  unique (enquiry_id, kind)
);
alter table consultation_private.email_outbox enable row level security;
create index email_outbox_due_idx on consultation_private.email_outbox (next_attempt_at) where state = 'pending';

create function public.accept_consultation(
  p_id uuid, p_fingerprint text, p_source_hash text, p_email_hash text, p_details jsonb
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  existing_id uuid;
  existing_fingerprint text;
begin
  -- Acquire locks in a fixed namespace order. Concurrent retries and rate
  -- checks see the transaction that won the previous lock.
  perform pg_advisory_xact_lock(1, hashtext(p_id::text));
  perform pg_advisory_xact_lock(2, hashtext(p_source_hash));
  perform pg_advisory_xact_lock(3, hashtext(p_email_hash));
  perform pg_advisory_xact_lock(4, hashtext(p_fingerprint));

  select id, fingerprint into existing_id, existing_fingerprint
  from consultation_private.enquiries where id = p_id;
  if found then
    if existing_fingerprint <> p_fingerprint then
      return jsonb_build_object('state', 'conflict');
    end if;
    return jsonb_build_object('state', 'accepted', 'reference', existing_id);
  end if;

  select id into existing_id
  from consultation_private.enquiries
  where fingerprint = p_fingerprint and created_at >= now() - interval '10 minutes'
  order by created_at desc limit 1;
  if found then
    return jsonb_build_object('state', 'accepted', 'reference', existing_id);
  end if;

  if (select count(*) from consultation_private.enquiries
      where source_hash = p_source_hash and created_at >= now() - interval '10 minutes') >= 5
     or (select count(*) from consultation_private.enquiries
      where email_hash = p_email_hash and created_at >= now() - interval '1 hour') >= 3 then
    return jsonb_build_object('state', 'limited');
  end if;

  insert into consultation_private.enquiries (id, fingerprint, source_hash, email_hash, details)
    values (p_id, p_fingerprint, p_source_hash, p_email_hash, p_details);
  insert into consultation_private.email_outbox (enquiry_id, kind)
    values (p_id, 'owner'), (p_id, 'customer');
  return jsonb_build_object('state', 'accepted', 'reference', p_id);
end;
$$;

create function public.claim_consultation_emails()
returns table (id uuid, enquiry_id uuid, kind text, attempts integer, created_at timestamptz, details jsonb)
language plpgsql security definer set search_path = ''
as $$
begin
  -- A crashed worker might already have handed off a message to SMTP.
  -- Leave ambiguous outcomes for review rather than resending blindly.
  update consultation_private.email_outbox o
  set state = 'review', lease_until = null
  where o.state = 'sending' and o.lease_until < now();

  return query
  with due as (
    select o.id from consultation_private.email_outbox o
    where o.state = 'pending' and o.next_attempt_at <= now()
    order by o.next_attempt_at, o.id limit 4 for update skip locked
  ), claimed as (
    update consultation_private.email_outbox o
    set state = 'sending', attempts = o.attempts + 1, lease_until = now() + interval '5 minutes'
    from due where o.id = due.id
    returning o.id, o.enquiry_id, o.kind, o.attempts
  )
  select c.id, c.enquiry_id, c.kind, c.attempts, e.created_at, e.details
  from claimed c join consultation_private.enquiries e on e.id = c.enquiry_id;
end;
$$;

create function public.finish_consultation_email(p_id uuid, p_attempt integer, p_outcome text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_outcome not in ('sent', 'retry', 'failed', 'review') then
    raise exception 'Invalid email outcome';
  end if;

  update consultation_private.email_outbox
  set state = case when p_outcome = 'retry' then
        case when attempts < 8 then 'pending' else 'failed' end
      else p_outcome end,
      next_attempt_at = case when p_outcome = 'retry'
        then now() + make_interval(mins => (1 << least(attempts, 8))) else next_attempt_at end,
      sent_at = case when p_outcome = 'sent' then now() else sent_at end,
      lease_until = null
  where id = p_id and state = 'sending' and attempts = p_attempt;
  return found;
end;
$$;

revoke all on function public.accept_consultation(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.claim_consultation_emails() from public, anon, authenticated;
revoke all on function public.finish_consultation_email(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.accept_consultation(uuid, text, text, text, jsonb) to service_role;
grant execute on function public.claim_consultation_emails() to service_role;
grant execute on function public.finish_consultation_email(uuid, integer, text) to service_role;

commit;
