-- Milestone 7: email behind a flag, secondary Stanford email, account deletion.
--  1. A durable email outbox in the private schema (never exposed to the Data
--     API), filled by triggers for people who opted in to email, and drained
--     by the app's cron worker through two RPCs that check a worker secret
--     (only its SHA-256 is stored). Weekly digests, one-click unsubscribe
--     tokens (hashed), and a digest preview for the signed-in user.
--  2. A secondary Stanford email, verified by a one-time link, earns the
--     Stanford-verified badge (user_verifications method secondary_stanford_email).
--  3. Account deletion: an owner whose startup has other members must transfer
--     ownership (transfer_startup_ownership) or delete the startup first.
-- Sending is switched on in the app (EMAIL_FEATURES_ENABLED + RESEND_API_KEY).
-- Nothing is queued until the worker secret is registered
-- (private.set_email_worker_secret); `delete from private.email_worker;` turns
-- queuing off again. Queued rows expire (7 days unsent, 30 days after sending).
--  4. Teammates leaving: their updates, their startup's event applications and
--     the contacts they answered stay with the startup.

-- ---------------------------------------------------------------------------
-- 1. Email outbox, worker secret, unsubscribe tokens
-- ---------------------------------------------------------------------------

-- The worker's secret (the app's CRON_SECRET), stored only as a hash. Set it
-- in the SQL editor: select private.set_email_worker_secret('<CRON_SECRET>');
create table private.email_worker (
  id boolean primary key default true constraint email_worker_single check (id),
  secret_hash text not null constraint email_worker_hash_format check (secret_hash ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default now()
);
alter table private.email_worker enable row level security;
revoke all on table private.email_worker from public, anon, authenticated;

create or replace function private.set_email_worker_secret(secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if secret is null or char_length(secret) < 32 then
    raise exception 'Use a random secret of at least 32 characters' using errcode = 'P0001';
  end if;
  insert into private.email_worker (id, secret_hash)
  values (true, encode(sha256(convert_to(secret, 'UTF8')), 'hex'))
  on conflict (id) do update set secret_hash = excluded.secret_hash, updated_at = now();
end;
$$;
revoke all on function private.set_email_worker_secret(text) from public, anon, authenticated;

create or replace function private.email_worker_ok(secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select secret is not null and char_length(secret) >= 32 and exists (
    select 1 from private.email_worker w
    where w.secret_hash = encode(sha256(convert_to(secret, 'UTF8')), 'hex')
  );
$$;
revoke all on function private.email_worker_ok(text) from public, anon, authenticated;

create table private.email_outbox (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete cascade,
  to_email text not null constraint email_outbox_to_len check (char_length(to_email) between 3 and 320),
  kind text not null constraint email_outbox_kind_valid check (kind in ('notification', 'digest', 'verify_secondary')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  attempts integer not null default 0,
  sent_at timestamptz,
  last_error text constraint email_outbox_error_len check (last_error is null or char_length(last_error) <= 500)
);
create index email_outbox_pending_idx on private.email_outbox (created_at) where sent_at is null;
create index email_outbox_user_idx on private.email_outbox (user_id);
alter table private.email_outbox enable row level security;
revoke all on table private.email_outbox from public, anon, authenticated;

create table private.email_unsubscribe_tokens (
  token_hash text primary key constraint email_unsubscribe_hash_format check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null constraint email_unsubscribe_scope_valid check (scope in ('digest', 'notifications')),
  created_at timestamptz not null default now()
);
create index email_unsubscribe_tokens_user_idx on private.email_unsubscribe_tokens (user_id);
alter table private.email_unsubscribe_tokens enable row level security;
revoke all on table private.email_unsubscribe_tokens from public, anon, authenticated;

-- Whether email queuing is set up (the worker secret is registered).
create or replace function private.email_queuing_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.email_worker);
$$;
revoke all on function private.email_queuing_on() from public, anon, authenticated;

-- Drop expired outbox rows and old tokens, so retention stays bounded.
create or replace function private.email_purge()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  delete from private.email_outbox o
  where (o.sent_at is not null and o.sent_at < now() - interval '30 days')
     or (o.sent_at is null and o.created_at < now() - interval '7 days')
     or (o.sent_at is null and o.kind = 'verify_secondary' and o.created_at < now() - interval '24 hours');
  delete from private.email_unsubscribe_tokens t where t.created_at < now() - interval '180 days';
  delete from private.secondary_email_tokens t where t.expires_at < now() - interval '2 days';
  delete from private.secondary_email_attempts a where a.created_at < now() - interval '2 days';
end;
$$;
revoke all on function private.email_purge() from public, anon, authenticated;

-- A random URL-safe token (43 characters).
create or replace function private.random_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
$$;
revoke all on function private.random_token() from public, anon, authenticated;

-- A fresh unsubscribe token for one email (only its hash is kept).
create or replace function private.new_unsubscribe_token(uid uuid, token_scope text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  token text := private.random_token();
begin
  insert into private.email_unsubscribe_tokens (token_hash, user_id, scope)
  values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), uid, token_scope);
  return token;
end;
$$;
revoke all on function private.new_unsubscribe_token(uuid, text) from public, anon, authenticated;

-- Notifications can be email-only: producers create the row when someone
-- wants it in the app OR by email (private.wants_in_app below); in_app says
-- whether the bell shows it, and only those rows are readable in the app.
alter table public.notifications add column in_app boolean not null default true;
grant select (in_app) on public.notifications to authenticated;

create or replace function private.notifications_set_in_app()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select case
    when new.kind = 'startup_updates' then np.updates_in_app
    when new.kind = 'team_joined' then np.team_in_app
    else np.intros_in_app end
    into new.in_app
  from public.notification_preferences np where np.user_id = new.user_id;
  new.in_app := coalesce(new.in_app, true);
  return new;
end;
$$;
revoke all on function private.notifications_set_in_app() from public, anon, authenticated;
create trigger notifications_set_in_app
  before insert on public.notifications
  for each row execute function private.notifications_set_in_app();

drop policy "People read their own notifications" on public.notifications;
create policy "People read their own notifications"
  on public.notifications for select to authenticated
  using ((select auth.uid()) = user_id and in_app);

create or replace function private.wants_in_app(target_user_id uuid, pref text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  -- In the app or by email (email only once queuing is set up); team news is in-app only.
  select coalesce((
    select case pref
      when 'intros' then np.intros_in_app or (np.intros_email and private.email_queuing_on())
      when 'updates' then np.updates_in_app or (np.updates_email and private.email_queuing_on())
      when 'team' then np.team_in_app
    end
    from public.notification_preferences np where np.user_id = target_user_id
  ), true);
$$;

-- Notification emails, for people who opted in (intros_email for intros,
-- applications, matches and events; updates_email for the first update of the
-- day from a followed startup) and whose address is confirmed.
create or replace function private.enqueue_notification_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pref_group text := case
    when new.kind in ('intro_request', 'interest', 'intro_accepted', 'intro_declined', 'role_interest',
                      'application_status', 'cofounder_match', 'event_status') then 'intros'
    when new.kind = 'startup_updates' then 'updates'
  end;
  wants boolean;
  addr text;
  details jsonb := '{}'::jsonb;
begin
  if pref_group is null or not private.email_queuing_on() then
    return null;
  end if;
  select case pref_group when 'intros' then np.intros_email else np.updates_email end
    into wants
  from public.notification_preferences np where np.user_id = new.user_id;
  if not coalesce(wants, false) then
    return null;
  end if;
  select u.email into addr from auth.users u where u.id = new.user_id and u.email_confirmed_at is not null;
  if addr is null then
    return null;
  end if;

  if new.startup_id is not null then
    select details || jsonb_build_object('startup_name', s.name, 'startup_slug', case when s.listed then s.slug end)
      into details
    from public.startups s where s.id = new.startup_id;
  end if;
  if new.role_application_id is not null then
    select details || jsonb_build_object('role_title', a.role_title, 'application_status', a.status, 'startup_name', a.startup_name)
      into details
    from public.role_applications a where a.id = new.role_application_id;
  end if;
  if new.event_application_id is not null then
    select details || jsonb_build_object('event_title', a.event_title, 'event_id', a.event_id, 'event_status', a.status)
      into details
    from public.event_applications a where a.id = new.event_application_id;
  end if;

  insert into private.email_outbox (user_id, to_email, kind, payload)
  values (new.user_id, addr, 'notification', jsonb_build_object(
    'kind', new.kind,
    'details', coalesce(details, '{}'::jsonb),
    'unsubscribe_token', private.new_unsubscribe_token(new.user_id, 'notifications')
  ));
  return null;
end;
$$;
revoke all on function private.enqueue_notification_email() from public, anon, authenticated;
create trigger notifications_enqueue_email
  after insert on public.notifications
  for each row execute function private.enqueue_notification_email();

-- What someone's weekly digest holds: updates from startups they follow in the
-- last 7 days, and for investors, listed startups added in the last 7 days
-- that match their sector and stage focus and they don't follow yet.
create or replace function private.digest_payload(uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  updates jsonb;
  startups jsonb := '[]'::jsonb;
  inv public.investor_profiles%rowtype;
  stage_list text[] := '{}';
begin
  select coalesce(jsonb_agg(x order by x ->> 'created_at' desc), '[]'::jsonb) into updates
  from (
    select jsonb_build_object('startup_name', s.name, 'startup_slug', s.slug, 'update_id', u.id,
                              'title', u.title, 'created_at', u.created_at) as x
    from public.follows f
    join public.startups s on s.id = f.startup_id and s.listed
    join public.startup_updates u on u.startup_id = s.id and not u.moderation_hidden
    where f.follower_id = uid and u.created_at > now() - interval '7 days'
    order by u.created_at desc
    limit 20
  ) t;

  if exists (select 1 from public.profiles p where p.id = uid and 'investor' = any (p.roles)) then
    select * into inv from public.investor_profiles where user_id = uid;
    if found then
      select coalesce(array_agg(distinct st), '{}') into stage_list
      from unnest(inv.stage_focus) f(v)
      cross join lateral unnest(case f.v
        when 'pre_seed' then array['idea', 'pre_seed']
        when 'seed' then array['seed']
        when 'series_a' then array['series_a_plus']
        when 'series_b_plus' then array['series_a_plus']
        else array[]::text[] end) st;
      if cardinality(inv.industry_focus) > 0 or cardinality(stage_list) > 0 then
        select coalesce(jsonb_agg(x), '[]'::jsonb) into startups
        from (
          select jsonb_build_object('name', s.name, 'slug', s.slug, 'one_liner', s.one_liner, 'stage', s.stage,
                   'sectors', to_jsonb(array(select unnest(s.sectors) intersect select unnest(inv.industry_focus)))) as x
          from public.startups s
          where s.listed
            and s.created_at > now() - interval '7 days'
            and (cardinality(inv.industry_focus) = 0 or s.sectors && inv.industry_focus)
            and (cardinality(inv.industry_focus) > 0 or s.stage = any (stage_list))
            and not exists (select 1 from public.follows f where f.follower_id = uid and f.startup_id = s.id)
            and not exists (select 1 from public.startup_members m where m.user_id = uid and m.startup_id = s.id)
          order by coalesce(s.stage = any (stage_list), false) desc, s.created_at desc
          limit 10
        ) t;
      end if;
    end if;
  end if;

  return jsonb_build_object('updates', updates, 'startups', startups);
end;
$$;
revoke all on function private.digest_payload(uuid) from public, anon, authenticated;

-- The signed-in person's digest as it would be sent now (the preview page).
create or replace function public.my_digest_preview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  return private.digest_payload(auth.uid());
end;
$$;
revoke all on function public.my_digest_preview() from public, anon, authenticated;
grant execute on function public.my_digest_preview() to authenticated;

-- Weekly: queue a digest for everyone who opted in, has a confirmed address,
-- something to read, and no digest in the last 6 days. Worker only.
create or replace function public.email_enqueue_digests(worker_secret text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
  body jsonb;
  queued integer := 0;
begin
  if not private.email_worker_ok(worker_secret) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform private.email_purge();
  for r in
    select np.user_id, u.email
    from public.notification_preferences np
    join auth.users u on u.id = np.user_id and u.email_confirmed_at is not null
    where np.digest_email
      and not exists (
        select 1 from private.email_outbox o
        where o.user_id = np.user_id and o.kind = 'digest' and o.created_at > now() - interval '6 days'
      )
  loop
    body := private.digest_payload(r.user_id);
    if jsonb_array_length(body -> 'updates') > 0 or jsonb_array_length(body -> 'startups') > 0 then
      insert into private.email_outbox (user_id, to_email, kind, payload)
      values (r.user_id, r.email, 'digest',
              body || jsonb_build_object('unsubscribe_token', private.new_unsubscribe_token(r.user_id, 'digest')));
      queued := queued + 1;
    end if;
  end loop;
  return queued;
end;
$$;
revoke all on function public.email_enqueue_digests(text) from public, anon, authenticated;
grant execute on function public.email_enqueue_digests(text) to anon, authenticated;

-- Hand the worker a batch of emails to send (claimed for 10 minutes, at most
-- 5 attempts, nothing older than 3 days). Expired rows are purged here too.
create or replace function public.email_outbox_take(worker_secret text, max_rows integer default 50)
returns table (id bigint, kind text, to_email text, payload jsonb)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.email_worker_ok(worker_secret) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform private.email_purge();

  return query
  with batch as (
    select o.id from private.email_outbox o
    where o.sent_at is null
      and o.attempts < 5
      and o.created_at > now() - interval '3 days'
      -- A verification link lives 24 hours: don't send one that's about to expire.
      and (o.kind <> 'verify_secondary' or o.created_at > now() - interval '23 hours')
      and (o.claimed_at is null or o.claimed_at < now() - interval '10 minutes')
    order by o.created_at
    limit greatest(1, least(coalesce(max_rows, 50), 200))
    for update skip locked
  )
  update private.email_outbox o
  set claimed_at = now(), attempts = o.attempts + 1
  from batch
  where o.id = batch.id
  returning o.id, o.kind, o.to_email, o.payload;
end;
$$;
revoke all on function public.email_outbox_take(text, integer) from public, anon, authenticated;
grant execute on function public.email_outbox_take(text, integer) to anon, authenticated;

-- Report a send: success strips the payload (it holds tokens); failure frees
-- the row for another attempt.
create or replace function public.email_outbox_done(worker_secret text, outbox_id bigint, send_error text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.email_worker_ok(worker_secret) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if send_error is null then
    update private.email_outbox
    set sent_at = now(), payload = '{}'::jsonb, last_error = null
    where id = outbox_id;
  else
    update private.email_outbox
    set claimed_at = null, last_error = left(send_error, 500)
    where id = outbox_id;
  end if;
end;
$$;
revoke all on function public.email_outbox_done(text, bigint, text) from public, anon, authenticated;
grant execute on function public.email_outbox_done(text, bigint, text) to anon, authenticated;

-- Purge expired rows (the cron route calls this even while sending is off).
create or replace function public.email_outbox_purge(worker_secret text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.email_worker_ok(worker_secret) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform private.email_purge();
end;
$$;
revoke all on function public.email_outbox_purge(text) from public, anon, authenticated;
grant execute on function public.email_outbox_purge(text) to anon, authenticated;

-- One-click unsubscribe from an email link: turns off that kind of email.
-- Returns the scope, or null when the token is unknown.
create or replace function public.email_unsubscribe(unsubscribe_token text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  t private.email_unsubscribe_tokens%rowtype;
begin
  if unsubscribe_token is null or unsubscribe_token !~ '^[A-Za-z0-9_-]{32,128}$' then
    return null;
  end if;
  select * into t from private.email_unsubscribe_tokens
  where token_hash = encode(sha256(convert_to(unsubscribe_token, 'UTF8')), 'hex');
  if not found then
    return null;
  end if;
  insert into public.notification_preferences (user_id) values (t.user_id) on conflict (user_id) do nothing;
  if t.scope = 'digest' then
    update public.notification_preferences set digest_email = false where user_id = t.user_id;
  else
    update public.notification_preferences set intros_email = false, updates_email = false where user_id = t.user_id;
  end if;
  return t.scope;
end;
$$;
revoke all on function public.email_unsubscribe(text) from public, anon, authenticated;
grant execute on function public.email_unsubscribe(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Secondary Stanford email
-- ---------------------------------------------------------------------------

create table public.secondary_emails (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null constraint secondary_emails_email_format check (email = lower(email) and char_length(email) between 6 and 320),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
-- An address is verified on one account at most; pending requests don't hold it.
create unique index secondary_emails_verified_email_unique on public.secondary_emails (email) where verified_at is not null;
create index secondary_emails_email_idx on public.secondary_emails (email);

alter table public.secondary_emails enable row level security;
create policy "People see their own secondary email"
  on public.secondary_emails for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.secondary_emails from public, anon, authenticated;
grant select (user_id, email, verified_at, created_at) on public.secondary_emails to authenticated;

create table private.secondary_email_tokens (
  token_hash text primary key constraint secondary_email_tokens_hash_format check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  email text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index secondary_email_tokens_user_idx on private.secondary_email_tokens (user_id, created_at desc);
alter table private.secondary_email_tokens enable row level security;
revoke all on table private.secondary_email_tokens from public, anon, authenticated;

-- Every request counts toward the daily limit, whatever happens to its token.
create table private.secondary_email_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index secondary_email_attempts_user_idx on private.secondary_email_attempts (user_id, created_at desc);
alter table private.secondary_email_attempts enable row level security;
revoke all on table private.secondary_email_attempts from public, anon, authenticated;

-- Ask to verify a Stanford address: queues the verification email. 3 requests
-- a day. Addresses that belong to an account (or are verified elsewhere) look
-- exactly like success, so the request can't reveal who has an account.
create or replace function public.request_secondary_email(address text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  addr text := lower(btrim(coalesce(address, '')));
  token text;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not private.email_queuing_on() then
    raise exception 'Email is not switched on' using errcode = 'P0001', hint = 'email_disabled';
  end if;
  if char_length(addr) > 320 or addr !~ '^[^@\s]+@[^@\s]+$' or not private.is_stanford_email(addr) then
    raise exception 'Use a stanford.edu address' using errcode = 'P0001', hint = 'not_stanford';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('secondary_email:' || me::text, 0));
  if (select count(*) from private.secondary_email_attempts t where t.user_id = me and t.created_at > now() - interval '24 hours') >= 3 then
    raise exception 'Too many requests' using errcode = 'P0001', hint = 'rate_limit';
  end if;
  insert into private.secondary_email_attempts (user_id) values (me);

  if exists (select 1 from auth.users u where lower(u.email) = addr)
     or exists (select 1 from public.secondary_emails s where s.email = addr and s.user_id <> me and s.verified_at is not null) then
    return;
  end if;

  -- A new address replaces the old one: its badge and links stop counting.
  if exists (select 1 from public.secondary_emails s where s.user_id = me and s.email <> addr) then
    delete from private.secondary_email_tokens where user_id = me and email <> addr;
    delete from public.user_verifications where user_id = me and method = 'secondary_stanford_email';
  end if;

  token := private.random_token();
  insert into private.secondary_email_tokens (token_hash, user_id, email, expires_at)
  values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), me, addr, now() + interval '24 hours');

  insert into public.secondary_emails (user_id, email, verified_at)
  values (me, addr, null)
  on conflict (user_id) do update set email = excluded.email, verified_at = null, created_at = now()
  where public.secondary_emails.email is distinct from excluded.email;
  perform private.sync_user_stanford_verification(me);

  insert into private.email_outbox (user_id, to_email, kind, payload)
  values (me, addr, 'verify_secondary', jsonb_build_object('token', token));
end;
$$;
revoke all on function public.request_secondary_email(text) from public, anon, authenticated;
grant execute on function public.request_secondary_email(text) to authenticated;

-- Confirm a secondary address from its link. Works signed out (the token is
-- the proof). Earns the badge when the account has none.
create or replace function public.verify_secondary_email(verify_token text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  t private.secondary_email_tokens%rowtype;
begin
  if verify_token is null or verify_token !~ '^[A-Za-z0-9_-]{32,128}$' then
    return false;
  end if;
  select * into t from private.secondary_email_tokens
  where token_hash = encode(sha256(convert_to(verify_token, 'UTF8')), 'hex')
  for update;
  if not found or t.expires_at <= now() then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('secondary_email_addr:' || t.email, 0));
  if exists (select 1 from public.secondary_emails s where s.email = t.email and s.user_id <> t.user_id and s.verified_at is not null)
     or exists (select 1 from auth.users u where lower(u.email) = t.email) then
    delete from private.secondary_email_tokens where token_hash = t.token_hash;
    return false;
  end if;

  -- Other accounts' pending requests for this address give way.
  delete from public.secondary_emails where email = t.email and user_id <> t.user_id and verified_at is null;
  begin
    insert into public.secondary_emails (user_id, email, verified_at)
    values (t.user_id, t.email, now())
    on conflict (user_id) do update set email = excluded.email, verified_at = now();
  exception when unique_violation then
    return false;
  end;
  insert into public.user_verifications (user_id, method, verified_at)
  values (t.user_id, 'secondary_stanford_email', now())
  on conflict (user_id) do nothing;
  delete from private.secondary_email_tokens where user_id = t.user_id;
  return true;
end;
$$;
revoke all on function public.verify_secondary_email(text) from public, anon, authenticated;
grant execute on function public.verify_secondary_email(text) to anon, authenticated;

-- Remove the secondary address (and the badge it earned).
create or replace function public.remove_secondary_email()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from public.secondary_emails where user_id = me;
  delete from private.secondary_email_tokens where user_id = me;
  delete from public.user_verifications where user_id = me and method = 'secondary_stanford_email';
  -- A confirmed Stanford sign-in email still verifies the account.
  perform private.sync_user_stanford_verification(me);
end;
$$;
revoke all on function public.remove_secondary_email() from public, anon, authenticated;
grant execute on function public.remove_secondary_email() to authenticated;

-- Keep a verified secondary address counting when the sign-in email stops
-- being a confirmed Stanford one.
create or replace function private.sync_user_stanford_verification(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u_email text;
  u_confirmed timestamptz;
  secondary timestamptz;
begin
  if not exists (select 1 from public.profiles where id = target_user_id) then
    return;
  end if;

  select email, email_confirmed_at
    into u_email, u_confirmed
    from auth.users
   where id = target_user_id;

  if u_confirmed is not null and private.is_stanford_email(u_email) then
    insert into public.user_verifications (user_id, method, verified_at)
    values (target_user_id, 'stanford_email', u_confirmed)
    on conflict (user_id) do nothing;
  else
    delete from public.user_verifications
     where user_id = target_user_id
       and method = 'stanford_email';
    select s.verified_at into secondary from public.secondary_emails s
    where s.user_id = target_user_id and s.verified_at is not null;
    if secondary is not null then
      insert into public.user_verifications (user_id, method, verified_at)
      values (target_user_id, 'secondary_stanford_email', secondary)
      on conflict (user_id) do nothing;
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Ownership transfer and account deletion
-- ---------------------------------------------------------------------------

-- The owner hands the startup to one of its editors and becomes an editor.
create or replace function public.transfer_startup_ownership(new_owner uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  sid uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  select m.startup_id into sid from public.startup_members m where m.user_id = me and m.role = 'owner';
  if sid is null then
    raise exception 'Only the owner can transfer the startup' using errcode = '42501', hint = 'not_owner';
  end if;
  if new_owner is null or new_owner = me
     or not exists (select 1 from public.startup_members m where m.startup_id = sid and m.user_id = new_owner and m.role = 'editor') then
    raise exception 'Choose an editor on your team' using errcode = 'P0001', hint = 'not_editor';
  end if;
  perform 1 from public.startups s where s.id = sid for update;
  update public.startup_members set role = 'editor' where startup_id = sid and user_id = me;
  update public.startup_members set role = 'owner' where startup_id = sid and user_id = new_owner;
  update public.startups set created_by = new_owner where id = sid;
  -- The new owner holds the founder role (joining as an editor already added it).
  update public.profiles
  set roles = case when 'founder' = any (coalesce(roles, '{}')) then roles else array_append(coalesce(roles, '{}'), 'founder') end
  where id = new_owner;
end;
$$;
revoke all on function public.transfer_startup_ownership(uuid) from public, anon, authenticated;
grant execute on function public.transfer_startup_ownership(uuid) to authenticated;

-- Whether this account can be deleted right now: 'transfer_required' when it
-- owns a startup that has other members, else null. The app checks this
-- before removing any files.
create or replace function public.account_deletion_blocker()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (
    select 1 from public.startup_members own
    join public.startup_members other on other.startup_id = own.startup_id and other.user_id <> own.user_id
    where own.user_id = (select auth.uid()) and own.role = 'owner'
  ) then 'transfer_required' end;
$$;
revoke all on function public.account_deletion_blocker() from public, anon, authenticated;
grant execute on function public.account_deletion_blocker() to authenticated;

-- Deleting an account: an owner whose startup has other members transfers it
-- or deletes it first (otherwise the cascade would delete their teammates'
-- startup). Everything else cascades.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- Hold the owned startup so nobody joins between the check and the delete.
  perform 1 from public.startups s
  where s.id in (select m.startup_id from public.startup_members m where m.user_id = me and m.role = 'owner')
  for update;
  if exists (
    select 1 from public.startup_members own
    join public.startup_members other on other.startup_id = own.startup_id and other.user_id <> own.user_id
    where own.user_id = me and own.role = 'owner'
  ) then
    raise exception 'Transfer your startup to a teammate or delete it first' using errcode = 'P0001', hint = 'transfer_required';
  end if;
  -- A startup's event applications stay with the startup: hand the ones this
  -- person sent to a teammate (the owner first) who hasn't applied themselves.
  update public.event_applications a
  set applicant_id = (
        select m.user_id from public.startup_members m
        where m.startup_id = a.startup_id and m.user_id <> me
          and not exists (select 1 from public.event_applications b where b.event_id = a.event_id and b.applicant_id = m.user_id)
        order by (m.role = 'owner') desc, m.created_at
        limit 1),
      applicant_snapshot = a.applicant_snapshot - 'name'
  where a.applicant_id = me and a.as_role = 'founder' and a.startup_id is not null
    and exists (
      select 1 from public.startup_members m
      where m.startup_id = a.startup_id and m.user_id <> me
        and not exists (select 1 from public.event_applications b where b.event_id = a.event_id and b.applicant_id = m.user_id)
    );
  delete from auth.users where id = me;
end;
$$;
revoke all on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. What stays with the startup when a teammate leaves
-- ---------------------------------------------------------------------------

-- Updates outlive their author's account (author_id is never shown).
alter table public.startup_updates alter column author_id drop not null;
alter table public.startup_updates drop constraint startup_updates_author_id_fkey;
alter table public.startup_updates add constraint startup_updates_author_id_fkey
  foreign key (author_id) references auth.users (id) on delete set null;

-- "Edited" means the words changed: not a moderation flag or an author leaving.
drop trigger startup_updates_touch_updated_at on public.startup_updates;
create trigger startup_updates_touch_updated_at
  before update of title, body on public.startup_updates
  for each row execute function private.touch_updated_at();

create or replace function private.notify_followers_of_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, startup_id, day)
  select f.follower_id, 'startup_updates', new.startup_id, current_date
  from public.follows f
  join public.startups s on s.id = f.startup_id and s.listed
  where f.startup_id = new.startup_id
    and f.follower_id is distinct from new.author_id
    and private.wants_in_app(f.follower_id, 'updates')
  on conflict (user_id, startup_id, day) where kind = 'startup_updates'
  do update set count = public.notifications.count + 1, updated_at = now(), read_at = null;
  return null;
end;
$$;

-- A contact address survives the teammate who answered leaving: the owner's.
create or replace function public.intro_contacts(target_request_id uuid)
returns table (requester_email text, responder_email text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r public.intro_requests%rowtype;
begin
  select * into r from public.intro_requests where id = target_request_id;
  if not found or r.status <> 'accepted' then
    return;
  end if;
  if (select auth.uid()) is distinct from r.requester_id and not private.is_startup_member(r.startup_id) then
    return;
  end if;
  return query
    select
      (select u.email::text from auth.users u where u.id = r.requester_id),
      (select u.email::text from auth.users u where u.id = coalesce(
        (select m.user_id from public.startup_members m where m.startup_id = r.startup_id and m.user_id = r.responded_by),
        (select m.user_id from public.startup_members m where m.startup_id = r.startup_id and m.role = 'owner')));
end;
$$;

create or replace function public.application_contacts(target_application_id uuid)
returns table (applicant_email text, responder_email text)
language sql
stable
security definer
set search_path = ''
as $$
  select a_user.email::text, r_user.email::text
  from public.role_applications a
  join auth.users a_user on a_user.id = a.applicant_id
  left join auth.users r_user on r_user.id = coalesce(
    (select m.user_id from public.startup_members m where m.startup_id = a.startup_id and m.user_id = a.status_changed_by),
    (select m.user_id from public.startup_members m where m.startup_id = a.startup_id and m.role = 'owner'))
  where a.id = target_application_id
    and a.status = 'contacted'
    and ((select auth.uid()) = a.applicant_id or private.is_startup_member(a.startup_id));
$$;
