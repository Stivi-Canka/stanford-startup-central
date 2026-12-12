-- v2 role-specific profile tables: one table per account type
-- (student_profiles, founder_profiles, investor_profiles), keyed by user_id
-- referencing public.profiles(id) on delete cascade.
--
-- Design notes:
-- - Separate tables keep each account type's saved answers intact when a user
--   switches account types in Settings.
-- - Required onboarding fields are NOT NULL so row existence unambiguously
--   indicates onboarding completion for that role.
-- - All three tables are owner-only (private to the authenticated user via RLS
--   using `(select auth.uid()) = user_id`). Public founder details shown on
--   startup dossiers live on `public.startups.founders`.
-- - Disabled "Soon" UI options (e.g. student 'mentors') are excluded from all
--   database CHECK allowlists so they can never be persisted.

-- ---------------------------------------------------------------------------
-- 1. public.student_profiles
-- ---------------------------------------------------------------------------

create table public.student_profiles (
  user_id uuid primary key default auth.uid()
    references public.profiles (id) on delete cascade,
  stanford_affiliation text not null
    constraint student_profiles_affiliation_valid
      check (stanford_affiliation in ('undergraduate', 'masters', 'mba', 'phd', 'postdoc', 'alumni')),
  major text
    constraint student_profiles_major_valid
      check (btrim(major) <> '' and char_length(major) <= 120 and major !~ '[[:cntrl:]]'),
  linkedin_url text
    constraint student_profiles_linkedin_valid
      check (
        char_length(linkedin_url) <= 2048
        and linkedin_url !~ '[[:cntrl:]]'
        and linkedin_url ~* '^https://([a-z0-9-]+\.)*linkedin\.com/\S+$'
      ),
  resume_path text
    constraint student_profiles_resume_path_valid
      check (resume_path ~ ('^' || user_id::text || '/resume-[0-9a-f]{16}\.pdf$')),
  resume_name text
    constraint student_profiles_resume_name_valid
      check (btrim(resume_name) <> '' and char_length(resume_name) <= 120 and resume_name !~ '[[:cntrl:]]'),
  resume_uploaded_at timestamptz,
  opportunities text[] not null default '{}'
    constraint student_profiles_opportunities_valid
      check (
        array_position(opportunities, null) is null
        and opportunities <@ array['cofounder', 'founding_team', 'intern', 'part_time', 'full_time', 'exploring']::text[]
      ),
  preferred_industries text[] not null default '{}'
    constraint student_profiles_industries_valid
      check (
        array_position(preferred_industries, null) is null
        and preferred_industries <@ array[
          'ai', 'climate', 'health', 'fintech', 'consumer',
          'enterprise', 'hardware', 'deep_tech', 'education', 'other'
        ]::text[]
      ),
  expertise text[] not null default '{}'
    constraint student_profiles_expertise_valid
      check (
        array_position(expertise, null) is null
        and expertise <@ array[
          'engineering', 'research', 'product_management', 'design',
          'business_development', 'sales_marketing', 'operations', 'finance', 'strategy'
        ]::text[]
      ),
  connections text[] not null default '{}'
    constraint student_profiles_connections_valid
      check (
        array_position(connections, null) is null
        and connections <@ array['founders', 'founding_team', 'students', 'investors', 'class_teams']::text[]
      ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_profiles_resume_consistent
    check (
      (resume_path is null and resume_name is null and resume_uploaded_at is null)
      or (resume_path is not null and resume_name is not null and resume_uploaded_at is not null)
    )
);

comment on table public.student_profiles is 'Private student onboarding and profile details. Owner-only via RLS.';

create trigger student_profiles_touch_updated_at
  before update on public.student_profiles
  for each row execute function private.touch_updated_at();

alter table public.student_profiles enable row level security;

create policy "Students can read their own profile"
  on public.student_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can create their own profile"
  on public.student_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Students can update their own profile"
  on public.student_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Students can delete their own profile"
  on public.student_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.student_profiles from public, anon, authenticated;
grant select, delete on table public.student_profiles to authenticated;
grant insert (
  user_id, stanford_affiliation, major, linkedin_url,
  resume_path, resume_name, resume_uploaded_at,
  opportunities, preferred_industries, expertise, connections
) on table public.student_profiles to authenticated;
grant update (
  stanford_affiliation, major, linkedin_url,
  resume_path, resume_name, resume_uploaded_at,
  opportunities, preferred_industries, expertise, connections
) on table public.student_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. public.founder_profiles
-- ---------------------------------------------------------------------------

create table public.founder_profiles (
  user_id uuid primary key default auth.uid()
    references public.profiles (id) on delete cascade,
  stanford_affiliation text not null
    constraint founder_profiles_affiliation_valid
      check (stanford_affiliation in ('undergrad', 'ms', 'phd', 'mba', 'alumni', 'faculty', 'other')),
  founder_role text not null
    constraint founder_profiles_role_valid
      check (founder_role in ('founder', 'cofounder', 'founding_team')),
  linkedin_url text
    constraint founder_profiles_linkedin_valid
      check (
        char_length(linkedin_url) <= 2048
        and linkedin_url !~ '[[:cntrl:]]'
        and linkedin_url ~* '^https://([a-z0-9-]+\.)*linkedin\.com/\S+$'
      ),
  website_url text
    constraint founder_profiles_website_valid
      check (
        char_length(website_url) <= 2048
        and website_url !~ '[[:cntrl:]]'
        and website_url ~* '^https://[^\s/?#]+\.[^\s/?#]+\S*$'
      ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.founder_profiles is 'Private founder personal onboarding and profile details. Owner-only via RLS.';

create trigger founder_profiles_touch_updated_at
  before update on public.founder_profiles
  for each row execute function private.touch_updated_at();

alter table public.founder_profiles enable row level security;

create policy "Founders can read their own personal profile"
  on public.founder_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Founders can create their own personal profile"
  on public.founder_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Founders can update their own personal profile"
  on public.founder_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Founders can delete their own personal profile"
  on public.founder_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.founder_profiles from public, anon, authenticated;
grant select, delete on table public.founder_profiles to authenticated;
grant insert (user_id, stanford_affiliation, founder_role, linkedin_url, website_url)
  on table public.founder_profiles to authenticated;
grant update (stanford_affiliation, founder_role, linkedin_url, website_url)
  on table public.founder_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3. public.investor_profiles
-- ---------------------------------------------------------------------------

create table public.investor_profiles (
  user_id uuid primary key default auth.uid()
    references public.profiles (id) on delete cascade,
  investor_type text not null
    constraint investor_profiles_type_valid
      check (investor_type in ('angel', 'vc', 'family_office', 'cvc', 'scout', 'other')),
  firm_name text
    constraint investor_profiles_firm_name_valid
      check (btrim(firm_name) <> '' and char_length(firm_name) <= 120 and firm_name !~ '[[:cntrl:]]'),
  title text
    constraint investor_profiles_title_valid
      check (btrim(title) <> '' and char_length(title) <= 120 and title !~ '[[:cntrl:]]'),
  stanford_affiliation text
    constraint investor_profiles_affiliation_valid
      check (stanford_affiliation in ('alumni', 'faculty', 'current_student', 'other', 'none')),
  industry_focus text[] not null default '{}'
    constraint investor_profiles_industries_valid
      check (
        array_position(industry_focus, null) is null
        and industry_focus <@ array[
          'ai', 'climate', 'health', 'fintech', 'consumer',
          'enterprise', 'hardware', 'deep_tech', 'education', 'other'
        ]::text[]
      ),
  firm_description text
    constraint investor_profiles_firm_description_valid
      check (
        btrim(firm_description, E' \t\n\r') <> ''
        and char_length(firm_description) <= 1500
        and regexp_replace(firm_description, E'[\n\t]', '', 'g') !~ '[[:cntrl:]]'
      ),
  linkedin_url text
    constraint investor_profiles_linkedin_valid
      check (
        char_length(linkedin_url) <= 2048
        and linkedin_url !~ '[[:cntrl:]]'
        and linkedin_url ~* '^https://([a-z0-9-]+\.)*linkedin\.com/\S+$'
      ),
  firm_website text
    constraint investor_profiles_website_valid
      check (
        char_length(firm_website) <= 2048
        and firm_website !~ '[[:cntrl:]]'
        and firm_website ~* '^https://[^\s/?#]+\.[^\s/?#]+\S*$'
      ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.investor_profiles is 'Private investor onboarding and profile details. Owner-only via RLS.';

create trigger investor_profiles_touch_updated_at
  before update on public.investor_profiles
  for each row execute function private.touch_updated_at();

alter table public.investor_profiles enable row level security;

create policy "Investors can read their own profile"
  on public.investor_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Investors can create their own profile"
  on public.investor_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Investors can update their own profile"
  on public.investor_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Investors can delete their own profile"
  on public.investor_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.investor_profiles from public, anon, authenticated;
grant select, delete on table public.investor_profiles to authenticated;
grant insert (
  user_id, investor_type, firm_name, title, stanford_affiliation,
  industry_focus, firm_description, linkedin_url, firm_website
) on table public.investor_profiles to authenticated;
grant update (
  investor_type, firm_name, title, stanford_affiliation,
  industry_focus, firm_description, linkedin_url, firm_website
) on table public.investor_profiles to authenticated;
