-- Personas and permissions, part 1: Stanford verification.
-- The allowed domains live in one setting, a verified Google email on an
-- allowed domain counts, and one mailbox verifies only one account on every
-- path (sign-in email, Google, secondary email). docs/permissions.md.

-- One row of server-side settings, never exposed to the Data API.
create table private.app_config (
  id boolean primary key default true
    constraint app_config_one_row check (id),
  -- Each domain also covers its subdomains.
  stanford_domains text[] not null default array['stanford.edu', 'alumni.stanford.edu']
    constraint app_config_domains_valid check (
      cardinality(stanford_domains) > 0
      and array_position(stanford_domains, null) is null
      and array_to_string(stanford_domains, ',') ~ '^[a-z0-9.,-]+$'
    )
);
alter table private.app_config enable row level security;
revoke all on table private.app_config from public, anon, authenticated;
insert into private.app_config default values;

comment on table private.app_config is
  'Server-side settings (one row). stanford_domains: email domains, with their subdomains, that count as Stanford. After changing it, run private.sync_user_stanford_verification(id) for every profile.';

create or replace function private.is_stanford_email(email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(lower(btrim(email)) ~ '^[^@\s]+@[a-z0-9.-]+$', false)
    and exists (
      select 1
      from private.app_config c, unnest(c.stanford_domains) as d
      where split_part(lower(btrim(email)), '@', 2) = d
         or right(split_part(lower(btrim(email)), '@', 2), char_length(d) + 1) = '.' || d
    );
$$;

-- The mailbox behind an address: lower case, without a +tag, because
-- name+anything@ delivers to name@.
create or replace function private.mailbox(email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(split_part(lower(btrim(email)), '@', 1), '(.)\+.*$', '\1')
    || '@' || split_part(lower(btrim(email)), '@', 2);
$$;
revoke all on function private.mailbox(text) from public, anon, authenticated;

alter table public.user_verifications
  drop constraint user_verifications_method_valid,
  add constraint user_verifications_method_valid
    check (method in ('stanford_email', 'stanford_google', 'secondary_stanford_email')),
  add column mailbox text;

update public.user_verifications v
set mailbox = private.mailbox(case
  when v.method = 'secondary_stanford_email' then (select s.email from public.secondary_emails s where s.user_id = v.user_id)
  else (select u.email from auth.users u where u.id = v.user_id) end);

alter table public.user_verifications
  alter column mailbox set not null,
  add constraint user_verifications_mailbox_unique unique (mailbox);

comment on column public.user_verifications.mailbox is
  'The Stanford mailbox that verifies this account (lower case, no +tag). Unique: one mailbox verifies one account.';

-- Every confirmed Stanford address an account holds, best first.
create or replace function private.stanford_candidates(target_user_id uuid)
returns table (mailbox text, method text, verified_at timestamptz, rank integer)
language sql
stable
security definer
set search_path = ''
as $$
  select private.mailbox(u.email), 'stanford_email', u.email_confirmed_at, 1
  from auth.users u
  where u.id = target_user_id and u.email_confirmed_at is not null and private.is_stanford_email(u.email)
  union all
  select private.mailbox(i.identity_data ->> 'email'), 'stanford_google', coalesce(i.created_at, now()), 2
  from auth.identities i
  where i.user_id = target_user_id and i.provider = 'google'
    and i.identity_data ->> 'email_verified' = 'true'
    and private.is_stanford_email(i.identity_data ->> 'email')
  union all
  select private.mailbox(s.email), 'secondary_stanford_email', s.verified_at, 3
  from public.secondary_emails s
  where s.user_id = target_user_id and s.verified_at is not null and private.is_stanford_email(s.email);
$$;
revoke all on function private.stanford_candidates(uuid) from public, anon, authenticated;

create or replace function private.sync_user_stanford_verification(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  held text;
  pick record;
begin
  if not exists (select 1 from public.profiles where id = target_user_id) then
    return;
  end if;
  -- One claim at a time, so two accounts can't take the same mailbox together.
  perform pg_advisory_xact_lock(hashtextextended('stanford_verification', 0));

  select v.mailbox into held from public.user_verifications v where v.user_id = target_user_id;

  -- Keep the mailbox already held while it's still confirmed; otherwise the
  -- best one that no other account holds.
  select c.* into pick
  from private.stanford_candidates(target_user_id) c
  where not exists (
    select 1 from public.user_verifications o where o.mailbox = c.mailbox and o.user_id <> target_user_id
  )
  order by (c.mailbox is not distinct from held) desc, c.rank
  limit 1;

  if not found then
    delete from public.user_verifications where user_id = target_user_id;
    return;
  end if;

  insert into public.user_verifications as v (user_id, method, verified_at, mailbox)
  values (target_user_id, pick.method, pick.verified_at, pick.mailbox)
  on conflict (user_id) do update
    set method = excluded.method, verified_at = excluded.verified_at, mailbox = excluded.mailbox
    where (v.method, v.mailbox) is distinct from (excluded.method, excluded.mailbox);
end;
$$;

-- A mailbox that is given up goes to another account that has confirmed it too.
create or replace function private.on_stanford_mailbox_released()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  other uuid;
begin
  for other in
    select u.id from auth.users u
    where u.email_confirmed_at is not null and private.mailbox(u.email) = old.mailbox and u.id <> old.user_id
    union
    select i.user_id from auth.identities i
    where i.provider = 'google' and private.mailbox(i.identity_data ->> 'email') = old.mailbox and i.user_id <> old.user_id
    union
    select s.user_id from public.secondary_emails s
    where s.verified_at is not null and private.mailbox(s.email) = old.mailbox and s.user_id <> old.user_id
  loop
    perform private.sync_user_stanford_verification(other);
  end loop;
  return null;
end;
$$;
revoke all on function private.on_stanford_mailbox_released() from public, anon, authenticated;

create trigger user_verifications_mailbox_deleted
  after delete on public.user_verifications
  for each row execute function private.on_stanford_mailbox_released();
create trigger user_verifications_mailbox_changed
  after update of mailbox on public.user_verifications
  for each row when (old.mailbox is distinct from new.mailbox)
  execute function private.on_stanford_mailbox_released();

-- Linking, refreshing or unlinking a Google account.
create or replace function private.on_auth_identity_sync_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.sync_user_stanford_verification(coalesce(new.user_id, old.user_id));
  return null;
end;
$$;
revoke all on function private.on_auth_identity_sync_verification() from public, anon, authenticated;

create trigger auth_identities_sync_stanford_verification
  after insert or delete or update of identity_data, user_id on auth.identities
  for each row execute function private.on_auth_identity_sync_verification();

-- Secondary emails follow the same rule.
create or replace function public.request_secondary_email(address text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  addr text := lower(btrim(coalesce(address, '')));
  box text := private.mailbox(addr);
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
        or exists (select 1 from public.user_verifications v where v.mailbox = box and v.user_id <> me)
        or exists (select 1 from public.secondary_emails s where private.mailbox(s.email) = box and s.user_id <> me and s.verified_at is not null);

  delete from private.secondary_email_tokens where user_id = me and email <> addr;
  -- The pending row looks the same whether or not the address is taken, so
  -- the request can't reveal who has an account; a taken address just never
  -- gets a link (and verify_secondary_email refuses it anyway).
  insert into public.secondary_emails (user_id, email, verified_at)
  values (me, addr, null)
  on conflict (user_id) do update set email = excluded.email, verified_at = null, created_at = now()
  where public.secondary_emails.email is distinct from excluded.email;
  -- A new address replaces the old one: its badge stops counting.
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

  perform pg_advisory_xact_lock(hashtextextended('stanford_verification', 0));
  if exists (select 1 from public.user_verifications v where v.mailbox = private.mailbox(t.email) and v.user_id <> t.user_id)
     or exists (select 1 from public.secondary_emails s where private.mailbox(s.email) = private.mailbox(t.email) and s.user_id <> t.user_id and s.verified_at is not null)
     or exists (select 1 from auth.users u where lower(u.email) = t.email and u.id <> t.user_id) then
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
  delete from private.secondary_email_tokens where user_id = t.user_id;
  perform private.sync_user_stanford_verification(t.user_id);
  return exists (select 1 from public.user_verifications v where v.user_id = t.user_id);
end;
$$;

create or replace function public.remove_secondary_email()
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
  delete from public.secondary_emails where user_id = me;
  delete from private.secondary_email_tokens where user_id = me;
  -- A confirmed Stanford sign-in or Google email still verifies the account.
  perform private.sync_user_stanford_verification(me);
end;
$$;

-- The helper every policy and function asks.
create or replace function private.is_stanford_verified(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select uid is not null and exists (select 1 from public.user_verifications v where v.user_id = uid);
$$;
revoke all on function private.is_stanford_verified(uuid) from public, anon, authenticated;
grant execute on function private.is_stanford_verified(uuid) to authenticated;

-- Only verified students are visible to founders.
CREATE OR REPLACE FUNCTION private.refresh_discoverable_student_profile(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  rec record;
begin
  select
    p.display_name,
    p.roles,
    (v.user_id is not null) as stanford_verified,
    sp.stanford_affiliation,
    sp.major,
    sp.headline,
    sp.graduation_year,
    sp.linkedin_url,
    sp.github_url,
    sp.portfolio_url,
    sp.opportunities,
    sp.preferred_industries,
    sp.expertise,
    sp.skills,
    sp.availability_when,
    sp.availability_commitment,
    sp.work_location,
    sp.open_to_cofounding,
    sp.cofounder_status,
    sp.cofounder_bring,
    sp.cofounder_looking_for,
    sp.visibility,
    sp.updated_at
  into rec
  from public.profiles p
  join public.student_profiles sp on sp.user_id = p.id
  left join public.user_verifications v on v.user_id = p.id
  where p.id = target_user_id;

  if not found or not rec.stanford_verified or rec.visibility <> 'verified_founders' or not ('student' = any(rec.roles)) then
    delete from public.discoverable_student_profiles where user_id = target_user_id;
    return;
  end if;

  insert into public.discoverable_student_profiles (
    user_id, display_name, stanford_verified, stanford_affiliation, major,
    headline, graduation_year, linkedin_url, github_url, portfolio_url,
    opportunities, preferred_industries, expertise, skills,
    availability_when, availability_commitment, work_location,
    open_to_cofounding, cofounder_status, cofounder_bring, cofounder_looking_for,
    updated_at
  )
  values (
    target_user_id, rec.display_name, rec.stanford_verified, rec.stanford_affiliation, rec.major,
    rec.headline, rec.graduation_year, rec.linkedin_url, rec.github_url, rec.portfolio_url,
    rec.opportunities, rec.preferred_industries, rec.expertise, rec.skills,
    rec.availability_when, rec.availability_commitment, rec.work_location,
    rec.open_to_cofounding, rec.cofounder_status, rec.cofounder_bring, rec.cofounder_looking_for,
    rec.updated_at
  )
  on conflict (user_id) do update set
    display_name = excluded.display_name,
    stanford_verified = excluded.stanford_verified,
    stanford_affiliation = excluded.stanford_affiliation,
    major = excluded.major,
    headline = excluded.headline,
    graduation_year = excluded.graduation_year,
    linkedin_url = excluded.linkedin_url,
    github_url = excluded.github_url,
    portfolio_url = excluded.portfolio_url,
    opportunities = excluded.opportunities,
    preferred_industries = excluded.preferred_industries,
    expertise = excluded.expertise,
    skills = excluded.skills,
    availability_when = excluded.availability_when,
    availability_commitment = excluded.availability_commitment,
    work_location = excluded.work_location,
    open_to_cofounding = excluded.open_to_cofounding,
    cofounder_status = excluded.cofounder_status,
    cofounder_bring = excluded.cofounder_bring,
    cofounder_looking_for = excluded.cofounder_looking_for,
    updated_at = excluded.updated_at;
end;
$function$;

-- The projection is rebuilt from student_profiles whenever a student verifies.
delete from public.discoverable_student_profiles where not stanford_verified;
