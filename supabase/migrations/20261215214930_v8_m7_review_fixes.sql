-- Milestone 7 follow-ups from the code review.
--  - request_secondary_email leaves the same visible state whether or not the
--    address is taken (a pending row either way; only the link isn't sent).
--  - verify_secondary_email refuses a link opened while signed in as another account.
--  - email_sending_ready() tells the app whether queuing is set up.
--  - Digests say a startup matches a stage only when it really does.
--  - The worker gets transactional mail first, can hand back rows it didn't
--    try, and overlapping digest runs can't queue a digest twice.
--  - Ownership transfer can't race with the editor leaving.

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
  taken boolean;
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

  taken := exists (select 1 from auth.users u where lower(u.email) = addr)
        or exists (select 1 from public.secondary_emails s where s.email = addr and s.user_id <> me and s.verified_at is not null);

  -- A new address replaces the old one: its badge and links stop counting.
  if exists (select 1 from public.secondary_emails s where s.user_id = me and s.email <> addr) then
    delete from private.secondary_email_tokens where user_id = me and email <> addr;
    delete from public.user_verifications where user_id = me and method = 'secondary_stanford_email';
  end if;

  -- The pending row looks the same whether or not the address is taken, so
  -- the request can't reveal who has an account; a taken address just never
  -- gets a link (and verify_secondary_email refuses it anyway).
  insert into public.secondary_emails (user_id, email, verified_at)
  values (me, addr, null)
  on conflict (user_id) do update set email = excluded.email, verified_at = null, created_at = now()
  where public.secondary_emails.email is distinct from excluded.email;
  perform private.sync_user_stanford_verification(me);

  if not taken then
    token := private.random_token();
    insert into private.secondary_email_tokens (token_hash, user_id, email, expires_at)
    values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), me, addr, now() + interval '24 hours');
    insert into private.email_outbox (user_id, to_email, kind, payload)
    values (me, addr, 'verify_secondary', jsonb_build_object('token', token));
  end if;
end;
$$;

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
  -- Signed in as someone else: this link belongs to another account.
  if auth.uid() is not null and auth.uid() <> t.user_id then
    raise exception 'This link is for a different account' using errcode = 'P0001', hint = 'wrong_account';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('secondary_email_addr:' || t.email, 0));
  if exists (select 1 from public.secondary_emails s where s.email = t.email and s.user_id <> t.user_id and s.verified_at is not null)
     or exists (select 1 from auth.users u where lower(u.email) = t.email) then
    delete from private.secondary_email_tokens where token_hash = t.token_hash;
    return false;
  end if;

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

-- Whether email queuing is set up (the worker secret is registered), so
-- Settings only offers email once it can really be sent.
create or replace function public.email_sending_ready()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.email_queuing_on();
$$;
revoke all on function public.email_sending_ready() from public, anon, authenticated;
grant execute on function public.email_sending_ready() to authenticated;

-- Digest: say which part of a startup matches (stage only when it is in focus).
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
                   'stage_match', coalesce(s.stage = any (stage_list), false),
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

-- Overlapping digest runs (a cron delivered twice) queue one digest each.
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
  perform pg_advisory_xact_lock(hashtextextended('email_enqueue_digests', 0));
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

-- Transactional mail (verification, then notifications) goes before digests.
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
      and (o.kind <> 'verify_secondary' or o.created_at > now() - interval '23 hours')
      and (o.claimed_at is null or o.claimed_at < now() - interval '10 minutes')
    order by case o.kind when 'verify_secondary' then 0 when 'notification' then 1 else 2 end, o.created_at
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

-- Hand back rows the worker claimed but didn't try (it stopped early), so
-- they don't use up an attempt or wait for the claim to expire.
create or replace function public.email_outbox_release(worker_secret text, outbox_ids bigint[])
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
  update private.email_outbox
  set claimed_at = null, attempts = greatest(attempts - 1, 0)
  where id = any (coalesce(outbox_ids, '{}')) and sent_at is null;
end;
$$;
revoke all on function public.email_outbox_release(text, bigint[]) from public, anon, authenticated;
grant execute on function public.email_outbox_release(text, bigint[]) to anon, authenticated;

-- Transfer: lock and re-check the editor, and make sure every step touched one row.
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
  n integer;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  select m.startup_id into sid from public.startup_members m where m.user_id = me and m.role = 'owner';
  if sid is null then
    raise exception 'Only the owner can transfer the startup' using errcode = '42501', hint = 'not_owner';
  end if;
  if new_owner is null or new_owner = me then
    raise exception 'Choose an editor on your team' using errcode = 'P0001', hint = 'not_editor';
  end if;
  perform 1 from public.startups s where s.id = sid for update;
  perform 1 from public.startup_members m where m.startup_id = sid and m.user_id = new_owner and m.role = 'editor' for update;
  if not found then
    raise exception 'Choose an editor on your team' using errcode = 'P0001', hint = 'not_editor';
  end if;
  update public.startup_members set role = 'editor' where startup_id = sid and user_id = me and role = 'owner';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Transfer failed' using errcode = 'P0001', hint = 'not_owner';
  end if;
  update public.startup_members set role = 'owner' where startup_id = sid and user_id = new_owner and role = 'editor';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Choose an editor on your team' using errcode = 'P0001', hint = 'not_editor';
  end if;
  update public.startups set created_by = new_owner where id = sid;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Transfer failed' using errcode = 'P0001';
  end if;
  update public.profiles
  set roles = case when 'founder' = any (coalesce(roles, '{}')) then roles else array_append(coalesce(roles, '{}'), 'founder') end
  where id = new_owner;
end;
$$;
