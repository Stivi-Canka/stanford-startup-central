-- Milestone 3: Multi-role profiles, matching fields, Stanford-verified badges,
-- and RLS-enforced student profile visibility.
--
-- Additive only. RLS, policies and explicit grants included for every new table
-- and column. Existing user accounts and profile rows are migrated with zero data loss.

-- ---------------------------------------------------------------------------
-- 1. Helper functions in schema `private` (not exposed via PostgREST)
-- ---------------------------------------------------------------------------

create or replace function private.valid_short_tags(tags text[], max_count integer, max_len integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    tags is not null
    and array_position(tags, null) is null
    and coalesce(array_length(tags, 1), 0) <= max_count
    and not exists (
      select 1
      from unnest(tags) as t
      where btrim(t) = ''
         or char_length(t) > max_len
         or t ~ '[[:cntrl:]]'
    );
$$;

create or replace function private.is_stanford_email(email text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    email is not null
    and lower(btrim(email)) ~ '^[^@\s]+@([a-z0-9-]+\.)*stanford\.edu$';
$$;

revoke all on function private.valid_short_tags(text[], integer, integer) from public, anon, authenticated;
revoke all on function private.is_stanford_email(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Multi-role support on public.profiles
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column roles text[] not null default '{}'
    constraint profiles_roles_valid
      check (
        array_position(roles, null) is null
        and roles <@ array['student', 'founder', 'investor']::text[]
      );

comment on column public.profiles.roles is
  'Active roles held simultaneously by this account (student, founder, investor). Removing a role hides its profile without deleting saved data. Active dashboard preference remains in profiles.role.';

-- Backfill roles from active role, saved role profiles, and owned startups.
update public.profiles p
set roles = coalesce(
  (
    select array_agg(r order by array_position(array['student', 'founder', 'investor']::text[], r))
    from (
      select distinct r
      from unnest(
        array_remove(array[
          p.role,
          case when exists (select 1 from public.student_profiles sp where sp.user_id = p.id) then 'student' end,
          case when exists (select 1 from public.founder_profiles fp where fp.user_id = p.id)
                 or exists (select 1 from public.startups s where s.created_by = p.id) then 'founder' end,
          case when exists (select 1 from public.investor_profiles ip where ip.user_id = p.id) then 'investor' end
        ], null)
      ) as r
      where r in ('student', 'founder', 'investor')
    ) dedup
  ),
  '{}'::text[]
);

-- Keep profiles.roles deduplicated in canonical order and profiles.role aligned.
create or replace function private.profiles_sync_roles()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  cleaned text[];
begin
  -- Deduplicate and order canonically: student, founder, investor.
  select coalesce(
    array_agg(r order by array_position(array['student', 'founder', 'investor']::text[], r)),
    '{}'::text[]
  )
  into cleaned
  from (
    select distinct r
    from unnest(coalesce(new.roles, '{}'::text[])) as r
    where r in ('student', 'founder', 'investor')
  ) dedup;

  -- If role is set on insert or explicitly changed to a role not yet in roles, include it.
  if new.role is not null and not (new.role = any(cleaned)) then
    if tg_op = 'INSERT' or new.role is distinct from old.role then
      select array_agg(r order by array_position(array['student', 'founder', 'investor']::text[], r))
      into cleaned
      from (
        select distinct r
        from unnest(array_append(cleaned, new.role)) as r
        where r in ('student', 'founder', 'investor')
      ) dedup2;
    else
      -- Active role was removed from roles; pick the first remaining role or null.
      new.role := cleaned[1];
    end if;
  end if;

  if new.role is null and coalesce(array_length(cleaned, 1), 0) > 0 then
    new.role := cleaned[1];
  end if;

  new.roles := cleaned;
  return new;
end;
$$;

revoke all on function private.profiles_sync_roles() from public, anon, authenticated;

create trigger profiles_sync_roles_trigger
  before insert or update on public.profiles
  for each row execute function private.profiles_sync_roles();

-- Update sign-up trigger to populate both role and roles.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'role';
  valid_role text := case when chosen in ('student', 'founder', 'investor') then chosen else null end;
begin
  insert into public.profiles (id, role, roles)
  values (
    new.id,
    valid_role,
    case when valid_role is not null then array[valid_role] else '{}'::text[] end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

grant select (roles), insert (roles), update (roles) on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Expanded matching fields on student_profiles, founder_profiles, investor_profiles
-- ---------------------------------------------------------------------------

alter table public.student_profiles
  add column headline text
    constraint student_profiles_headline_valid
      check (btrim(headline) <> '' and char_length(headline) <= 120 and headline !~ '[[:cntrl:]]'),
  add column graduation_year integer
    constraint student_profiles_graduation_year_valid
      check (graduation_year >= 1950 and graduation_year <= 2050),
  add column github_url text
    constraint student_profiles_github_valid
      check (
        char_length(github_url) <= 2048
        and github_url !~ '[[:cntrl:]]'
        and github_url ~* '^https://([a-z0-9-]+\.)*github\.com/\S+$'
      ),
  add column portfolio_url text
    constraint student_profiles_portfolio_valid
      check (
        char_length(portfolio_url) <= 2048
        and portfolio_url !~ '[[:cntrl:]]'
        and portfolio_url ~* '^https://[^\s/?#]+\.[^\s/?#]+\S*$'
      ),
  add column availability_when text
    constraint student_profiles_availability_when_valid
      check (availability_when in ('now', 'next_summer', 'after_graduation', 'flexible')),
  add column availability_commitment text
    constraint student_profiles_availability_commitment_valid
      check (availability_commitment in ('full_time', 'part_time', 'few_hours')),
  add column work_location text
    constraint student_profiles_work_location_valid
      check (work_location in ('onsite_bay_area', 'hybrid', 'remote', 'open')),
  add column work_authorization text
    constraint student_profiles_work_authorization_valid
      check (work_authorization in ('needs_sponsorship', 'cpt_opt', 'no_sponsorship', 'prefer_not_to_say')),
  add column skills text[] not null default '{}'
    constraint student_profiles_skills_valid
      check (private.valid_short_tags(skills, 10, 40)),
  add column open_to_cofounding boolean not null default false,
  add column cofounder_status text
    constraint student_profiles_cofounder_status_valid
      check (cofounder_status in ('have_idea', 'join_idea', 'either')),
  add column cofounder_bring text[] not null default '{}'
    constraint student_profiles_cofounder_bring_valid
      check (
        array_position(cofounder_bring, null) is null
        and cofounder_bring <@ array['technical', 'business', 'design', 'domain_expertise']::text[]
      ),
  add column cofounder_looking_for text[] not null default '{}'
    constraint student_profiles_cofounder_looking_for_valid
      check (
        array_position(cofounder_looking_for, null) is null
        and cofounder_looking_for <@ array['technical', 'business', 'design', 'domain_expertise']::text[]
      ),
  add column visibility text not null default 'private'
    constraint student_profiles_visibility_valid
      check (visibility in ('private', 'verified_founders'));

grant insert (
  headline, graduation_year, github_url, portfolio_url,
  availability_when, availability_commitment, work_location, work_authorization,
  skills, open_to_cofounding, cofounder_status, cofounder_bring, cofounder_looking_for,
  visibility
) on table public.student_profiles to authenticated;

grant update (
  headline, graduation_year, github_url, portfolio_url,
  availability_when, availability_commitment, work_location, work_authorization,
  skills, open_to_cofounding, cofounder_status, cofounder_bring, cofounder_looking_for,
  visibility
) on table public.student_profiles to authenticated;

alter table public.founder_profiles
  add column looking_for_cofounder boolean not null default false,
  add column cofounder_needs text[] not null default '{}'
    constraint founder_profiles_cofounder_needs_valid
      check (
        array_position(cofounder_needs, null) is null
        and cofounder_needs <@ array['technical', 'business', 'design', 'domain_expertise']::text[]
      );

grant insert (looking_for_cofounder, cofounder_needs) on table public.founder_profiles to authenticated;
grant update (looking_for_cofounder, cofounder_needs) on table public.founder_profiles to authenticated;

alter table public.investor_profiles
  add column stage_focus text[] not null default '{}'
    constraint investor_profiles_stage_focus_valid
      check (
        array_position(stage_focus, null) is null
        and stage_focus <@ array['pre_seed', 'seed', 'series_a', 'series_b_plus']::text[]
      ),
  add column check_size text
    constraint investor_profiles_check_size_valid
      check (check_size in ('under_100k', '100k_500k', '500k_1m', '1m_5m', '5m_plus')),
  add column geography text[] not null default '{}'
    constraint investor_profiles_geography_valid
      check (
        array_position(geography, null) is null
        and geography <@ array['us', 'europe', 'asia', 'latin_america', 'africa', 'global']::text[]
      ),
  add column currently_investing boolean not null default true;

grant insert (stage_focus, check_size, geography, currently_investing) on table public.investor_profiles to authenticated;
grant update (stage_focus, check_size, geography, currently_investing) on table public.investor_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Stanford-verified badge (user_verifications + startup_verifications)
-- ---------------------------------------------------------------------------

create table public.user_verifications (
  user_id uuid primary key
    references public.profiles (id) on delete cascade,
  method text not null
    constraint user_verifications_method_valid
      check (method in ('stanford_email', 'secondary_stanford_email')),
  verified_at timestamptz not null default now()
);

comment on table public.user_verifications is
  'Server-maintained Stanford verification records derived from confirmed stanford.edu / *.stanford.edu emails. Never writable by clients.';

alter table public.user_verifications enable row level security;

create policy "Users can read their own verification"
  on public.user_verifications for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.user_verifications from public, anon, authenticated;
grant select on table public.user_verifications to authenticated;

create or replace function private.sync_user_stanford_verification(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u_email text;
  u_confirmed timestamptz;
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
  end if;
end;
$$;

revoke all on function private.sync_user_stanford_verification(uuid) from public, anon, authenticated;

create or replace function private.on_profile_created_sync_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.sync_user_stanford_verification(new.id);
  return null;
end;
$$;

create or replace function private.on_auth_user_sync_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.sync_user_stanford_verification(new.id);
  return null;
end;
$$;

revoke all on function private.on_profile_created_sync_verification() from public, anon, authenticated;
revoke all on function private.on_auth_user_sync_verification() from public, anon, authenticated;

create trigger profiles_after_insert_sync_verification
  after insert on public.profiles
  for each row execute function private.on_profile_created_sync_verification();

create trigger auth_users_sync_stanford_verification
  after update of email, email_confirmed_at on auth.users
  for each row execute function private.on_auth_user_sync_verification();

-- Backfill existing confirmed Stanford users.
insert into public.user_verifications (user_id, method, verified_at)
select p.id, 'stanford_email', u.email_confirmed_at
from public.profiles p
join auth.users u on u.id = p.id
where u.email_confirmed_at is not null
  and private.is_stanford_email(u.email)
on conflict (user_id) do nothing;

-- Public startup verification status (exposes boolean only, never created_by or email).
create table public.startup_verifications (
  startup_id uuid primary key
    references public.startups (id) on delete cascade,
  owner_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.startup_verifications is
  'Public read-only Stanford verification status per startup. Exposes boolean only; never exposes user IDs or email addresses.';

alter table public.startup_verifications enable row level security;

create policy "Anyone can read verification for visible startups"
  on public.startup_verifications for select
  to anon, authenticated
  using (exists (select 1 from public.startups s where s.id = startup_id));

revoke all on table public.startup_verifications from public, anon, authenticated;
grant select on table public.startup_verifications to anon, authenticated;

create or replace function private.refresh_startup_verification(target_startup_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  is_verified boolean;
begin
  select exists (
    select 1
    from public.startups s
    join public.user_verifications v on v.user_id = s.created_by
    where s.id = target_startup_id
  ) into is_verified;

  if exists (select 1 from public.startups where id = target_startup_id) then
    insert into public.startup_verifications (startup_id, owner_verified, updated_at)
    values (target_startup_id, coalesce(is_verified, false), now())
    on conflict (startup_id) do update
      set owner_verified = excluded.owner_verified,
          updated_at = now();
  end if;
end;
$$;

create or replace function private.on_startup_sync_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.refresh_startup_verification(new.id);
  return null;
end;
$$;

create or replace function private.on_user_verification_sync_startups()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := coalesce(new.user_id, old.user_id);
  sid uuid;
begin
  for sid in select id from public.startups where created_by = uid loop
    perform private.refresh_startup_verification(sid);
  end loop;
  return null;
end;
$$;

revoke all on function private.refresh_startup_verification(uuid) from public, anon, authenticated;
revoke all on function private.on_startup_sync_verification() from public, anon, authenticated;
revoke all on function private.on_user_verification_sync_startups() from public, anon, authenticated;

create trigger startups_sync_verification
  after insert or update of created_by on public.startups
  for each row execute function private.on_startup_sync_verification();

create trigger user_verifications_sync_startups
  after insert or update or delete on public.user_verifications
  for each row execute function private.on_user_verification_sync_startups();

-- Backfill existing startups.
insert into public.startup_verifications (startup_id, owner_verified, updated_at)
select s.id, (v.user_id is not null), now()
from public.startups s
left join public.user_verifications v on v.user_id = s.created_by
on conflict (startup_id) do update
  set owner_verified = excluded.owner_verified,
      updated_at = now();

-- ---------------------------------------------------------------------------
-- 5. RLS-enforced student profile visibility (discoverable_student_profiles)
--    Physically omits resume_path/name/uploaded_at, work_authorization, and email.
-- ---------------------------------------------------------------------------

create table public.discoverable_student_profiles (
  user_id uuid primary key
    references public.profiles (id) on delete cascade,
  display_name text,
  stanford_verified boolean not null default false,
  stanford_affiliation text not null,
  major text,
  headline text,
  graduation_year integer,
  linkedin_url text,
  github_url text,
  portfolio_url text,
  opportunities text[] not null default '{}',
  preferred_industries text[] not null default '{}',
  expertise text[] not null default '{}',
  skills text[] not null default '{}',
  availability_when text,
  availability_commitment text,
  work_location text,
  open_to_cofounding boolean not null default false,
  cofounder_status text,
  cofounder_bring text[] not null default '{}',
  cofounder_looking_for text[] not null default '{}',
  updated_at timestamptz not null default now()
);

comment on table public.discoverable_student_profiles is
  'Synced non-private projection of student profiles whose visibility is verified_founders and whose student role is active. Never stores resumes, work authorization, or email. Readable via RLS only by the student or Stanford-verified founders.';

create or replace function private.is_stanford_verified_founder(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_verifications v on v.user_id = p.id
    where p.id = uid
      and 'founder' = any(p.roles)
  );
$$;

revoke all on function private.is_stanford_verified_founder(uuid) from public, anon, authenticated;
grant execute on function private.is_stanford_verified_founder(uuid) to authenticated;

alter table public.discoverable_student_profiles enable row level security;

create policy "Students and Stanford-verified founders can read visible student profiles"
  on public.discoverable_student_profiles for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or private.is_stanford_verified_founder((select auth.uid()))
  );

revoke all on table public.discoverable_student_profiles from public, anon, authenticated;
grant select on table public.discoverable_student_profiles to authenticated;

create or replace function private.refresh_discoverable_student_profile(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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

  if not found or rec.visibility <> 'verified_founders' or not ('student' = any(rec.roles)) then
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
$$;

create or replace function private.on_student_profile_sync_discoverable()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.refresh_discoverable_student_profile(coalesce(new.user_id, old.user_id));
  return null;
end;
$$;

create or replace function private.on_profile_sync_discoverable()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.refresh_discoverable_student_profile(new.id);
  return null;
end;
$$;

create or replace function private.on_verification_sync_discoverable()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.refresh_discoverable_student_profile(coalesce(new.user_id, old.user_id));
  return null;
end;
$$;

revoke all on function private.refresh_discoverable_student_profile(uuid) from public, anon, authenticated;
revoke all on function private.on_student_profile_sync_discoverable() from public, anon, authenticated;
revoke all on function private.on_profile_sync_discoverable() from public, anon, authenticated;
revoke all on function private.on_verification_sync_discoverable() from public, anon, authenticated;

create trigger student_profiles_sync_discoverable
  after insert or update or delete on public.student_profiles
  for each row execute function private.on_student_profile_sync_discoverable();

create trigger profiles_sync_discoverable
  after update of display_name, roles on public.profiles
  for each row execute function private.on_profile_sync_discoverable();

create trigger user_verifications_sync_discoverable
  after insert or update or delete on public.user_verifications
  for each row execute function private.on_verification_sync_discoverable();
