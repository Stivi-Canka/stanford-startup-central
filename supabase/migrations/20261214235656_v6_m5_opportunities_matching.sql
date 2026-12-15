-- Milestone 5: opportunities and matching.
--  1. Roles board: startup_roles (team-managed, public while open on a listed
--     startup) and startups.hiring, kept in sync by a trigger, for the Hiring
--     badge and the "Open to students" filter.
--  2. Applying: role_applications with a server-built applicant snapshot,
--     consent flags (resume, work authorization, LinkedIn), one application per
--     role, 10 a day, blocks, team-only status changes (new / reviewing /
--     contacted / not_a_fit) and contact emails only once contacted.
--  3. Cofounder matching: cofounder_suggestions() ranks people who opted in
--     (students open to cofounding and visible to verified founders; verified
--     founders looking for a cofounder); cofounder_decide() records yes / no;
--     contact emails come from cofounder_matches() only when both said yes.
-- Additive only. Every new table enables RLS and gets explicit grants here.

-- ---------------------------------------------------------------------------
-- 1. Roles board
-- ---------------------------------------------------------------------------

create table public.startup_roles (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  title text not null
    constraint startup_roles_title_len check (char_length(btrim(title)) between 1 and 80)
    constraint startup_roles_title_clean check (title !~ '[[:cntrl:]]'),
  type text not null
    constraint startup_roles_type_valid check (type in ('cofounder', 'founding_team', 'intern', 'part_time', 'full_time')),
  area text
    constraint startup_roles_area_valid check (area is null or area in (
      'engineering', 'research', 'product_management', 'design', 'business_development',
      'sales_marketing', 'operations', 'finance', 'strategy'
    )),
  location text
    constraint startup_roles_location_valid check (location is null or location in ('onsite_bay_area', 'hybrid', 'remote', 'open')),
  commitment text
    constraint startup_roles_commitment_valid check (commitment is null or commitment in ('full_time', 'part_time', 'few_hours')),
  comp_min integer constraint startup_roles_comp_min_range check (comp_min is null or comp_min between 0 and 10000000),
  comp_max integer constraint startup_roles_comp_max_range check (comp_max is null or comp_max between 0 and 10000000),
  comp_period text constraint startup_roles_comp_period_valid check (comp_period is null or comp_period in ('hour', 'month', 'year')),
  equity_min numeric(5, 2) constraint startup_roles_equity_min_range check (equity_min is null or equity_min between 0 and 100),
  equity_max numeric(5, 2) constraint startup_roles_equity_max_range check (equity_max is null or equity_max between 0 and 100),
  description text
    constraint startup_roles_description_len check (description is null or char_length(description) <= 2000)
    constraint startup_roles_description_clean check (description is null or description !~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]'),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A pay range needs its period; min never above max.
  constraint startup_roles_comp_period_needed check ((comp_min is null and comp_max is null) = (comp_period is null)),
  constraint startup_roles_comp_order check (comp_min is null or comp_max is null or comp_min <= comp_max),
  constraint startup_roles_equity_order check (equity_min is null or equity_max is null or equity_min <= equity_max)
);
create index startup_roles_startup_idx on public.startup_roles (startup_id);
create index startup_roles_open_recent_idx on public.startup_roles (created_at desc) where is_open;

alter table public.startup_roles enable row level security;

-- Visitors see open roles of listed startups; the team sees all of its own.
create policy "Anyone can read open roles of listed startups"
  on public.startup_roles for select to anon
  using (is_open and exists (select 1 from public.startups s where s.id = startup_id and s.listed));
create policy "Signed-in users read open roles and their team's roles"
  on public.startup_roles for select to authenticated
  using (
    (is_open and exists (select 1 from public.startups s where s.id = startup_id and s.listed))
    or private.is_startup_member(startup_id)
  );
create policy "Team members add roles"
  on public.startup_roles for insert to authenticated
  with check (private.is_startup_member(startup_id));
create policy "Team members edit roles"
  on public.startup_roles for update to authenticated
  using (private.is_startup_member(startup_id))
  with check (private.is_startup_member(startup_id));
create policy "Team members delete roles"
  on public.startup_roles for delete to authenticated
  using (private.is_startup_member(startup_id));

revoke all on table public.startup_roles from public, anon, authenticated;
grant select on public.startup_roles to anon, authenticated;
grant insert (startup_id, title, type, area, location, commitment, comp_min, comp_max, comp_period,
  equity_min, equity_max, description, is_open) on public.startup_roles to authenticated;
grant update (title, type, area, location, commitment, comp_min, comp_max, comp_period,
  equity_min, equity_max, description, is_open) on public.startup_roles to authenticated;
grant delete on public.startup_roles to authenticated;

create trigger startup_roles_touch
  before update on public.startup_roles
  for each row execute function private.touch_updated_at();

-- At most 20 open roles per startup (closed ones don't count, so nobody has to
-- delete a role, and its applications, to keep hiring), and 200 in all.
create or replace function private.startup_roles_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('startup_roles:' || new.startup_id::text, 0));
  if new.is_open and (
    select count(*) from public.startup_roles r
    where r.startup_id = new.startup_id and r.is_open and r.id <> new.id
  ) >= 20 then
    raise exception 'Too many open roles' using errcode = 'P0001', hint = 'role_limit';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.startup_roles r where r.startup_id = new.startup_id) >= 200 then
    raise exception 'Too many roles' using errcode = 'P0001', hint = 'role_limit';
  end if;
  return new;
end;
$$;
revoke all on function private.startup_roles_limit() from public, anon, authenticated;
create trigger startup_roles_limit
  before insert or update of is_open on public.startup_roles
  for each row execute function private.startup_roles_limit();

-- startups.hiring: true while the startup has at least one open role.
alter table public.startups add column hiring boolean not null default false;
grant select (hiring) on public.startups to anon, authenticated;
create index startups_listed_hiring_idx on public.startups (updated_at desc) where listed and hiring;

create or replace function private.startup_roles_sync_hiring()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  targets uuid[] := '{}';
  target uuid;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    targets := targets || old.startup_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    targets := targets || new.startup_id;
  end if;
  foreach target in array targets loop
    -- Serialize concurrent role changes on one startup, so the flag can't go stale.
    perform 1 from public.startups s where s.id = target for no key update;
    update public.startups s
    set hiring = exists (select 1 from public.startup_roles r where r.startup_id = target and r.is_open)
    where s.id = target
      and s.hiring is distinct from exists (select 1 from public.startup_roles r where r.startup_id = target and r.is_open);
  end loop;
  return null;
end;
$$;
revoke all on function private.startup_roles_sync_hiring() from public, anon, authenticated;
create trigger startup_roles_sync_hiring
  after insert or update of is_open, startup_id or delete on public.startup_roles
  for each row execute function private.startup_roles_sync_hiring();

-- ---------------------------------------------------------------------------
-- 2. Applying to roles
-- ---------------------------------------------------------------------------

create table public.role_applications (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references public.startup_roles (id) on delete cascade,
  startup_id uuid not null references public.startups (id) on delete cascade,
  applicant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  note text
    constraint role_applications_note_len check (note is null or char_length(note) <= 500)
    constraint role_applications_note_clean check (note is null or note !~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]'),
  share_resume boolean not null default false,
  share_work_authorization boolean not null default false,
  share_linkedin boolean not null default false,
  applicant_snapshot jsonb not null default '{}'::jsonb,
  -- Copied when applying, so the applicant still sees what they applied to after the role closes.
  role_title text not null default '',
  startup_name text not null default '',
  status text not null default 'new'
    constraint role_applications_status_valid check (status in ('new', 'reviewing', 'contacted', 'not_a_fit')),
  status_changed_by uuid references public.profiles (id) on delete set null,
  status_changed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint role_applications_one_per_role unique (role_id, applicant_id)
);
create index role_applications_startup_idx on public.role_applications (startup_id, created_at desc);
create index role_applications_applicant_idx on public.role_applications (applicant_id, created_at desc);
create index role_applications_status_changed_by_idx on public.role_applications (status_changed_by);

alter table public.role_applications enable row level security;

create policy "Applicants and the startup's team see applications"
  on public.role_applications for select to authenticated
  using ((select auth.uid()) = applicant_id or private.is_startup_member(startup_id));
-- The prepare trigger fills startup_id from the role and checks the role is open
-- on a listed startup; RLS on startup_roles applies to this subquery too.
create policy "Students apply to open roles as themselves"
  on public.role_applications for insert to authenticated
  with check (
    (select auth.uid()) = applicant_id
    and exists (select 1 from public.startup_roles r where r.id = role_id and r.is_open and r.startup_id = role_applications.startup_id)
    and not private.is_startup_member(startup_id)
  );
create policy "The startup's team updates application status"
  on public.role_applications for update to authenticated
  using (private.is_startup_member(startup_id))
  with check (private.is_startup_member(startup_id));

revoke all on table public.role_applications from public, anon, authenticated;
grant select (
  id, role_id, startup_id, applicant_id, note, share_resume, share_work_authorization, share_linkedin,
  applicant_snapshot, role_title, startup_name, status, status_changed_at, created_at, updated_at
) on public.role_applications to authenticated;
grant insert (role_id, note, share_resume, share_work_authorization, share_linkedin) on public.role_applications to authenticated;
grant update (status) on public.role_applications to authenticated;

create trigger role_applications_touch
  before update on public.role_applications
  for each row execute function private.touch_updated_at();

-- Before insert: who applies, to which startup, the rate limit, blocks, and the
-- applicant's summary (only what they chose to share).
create or replace function private.role_applications_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  role_row public.startup_roles%rowtype;
  p public.profiles%rowtype;
  stu public.student_profiles%rowtype;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  new.applicant_id := me;
  new.status := 'new';
  new.status_changed_by := null;
  new.status_changed_at := null;

  select * into role_row from public.startup_roles r where r.id = new.role_id;
  if not found or not role_row.is_open
     or not exists (select 1 from public.startups s where s.id = role_row.startup_id and s.listed) then
    raise exception 'This role is not open' using errcode = 'P0001', hint = 'role_closed';
  end if;
  new.startup_id := role_row.startup_id;
  new.role_title := role_row.title;
  new.startup_name := (select s.name from public.startups s where s.id = role_row.startup_id);

  -- One applicant's inserts run one at a time, so parallel requests can't pass the limit.
  perform pg_advisory_xact_lock(hashtextextended('role_applications:' || me::text, 0));
  if (
    select count(*) from public.role_applications a
    where a.applicant_id = me and a.created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'Daily application limit reached' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  if exists (
    select 1 from public.startup_blocks b
    where b.startup_id = new.startup_id and b.blocked_user_id = me
  ) then
    raise exception 'This startup is not accepting applications from you' using errcode = '42501', hint = 'blocked';
  end if;

  select * into stu from public.student_profiles where user_id = me;
  if not found then
    raise exception 'Complete your student profile first' using errcode = 'P0001', hint = 'profile_missing';
  end if;
  select * into p from public.profiles where id = me;
  if new.share_resume and stu.resume_path is null then
    new.share_resume := false;
  end if;
  if new.share_work_authorization and stu.work_authorization is null then
    new.share_work_authorization := false;
  end if;
  if new.share_linkedin and stu.linkedin_url is null then
    new.share_linkedin := false;
  end if;

  new.applicant_snapshot := jsonb_build_object(
    'name', p.display_name,
    'verified', exists (select 1 from public.user_verifications v where v.user_id = me),
    'student', jsonb_strip_nulls(jsonb_build_object(
      'stanford_affiliation', stu.stanford_affiliation,
      'headline', stu.headline,
      'major', stu.major,
      'graduation_year', stu.graduation_year,
      'skills', to_jsonb(stu.skills),
      'expertise', to_jsonb(stu.expertise),
      'availability_when', stu.availability_when,
      'availability_commitment', stu.availability_commitment,
      'work_location', stu.work_location,
      'linkedin_url', case when new.share_linkedin then stu.linkedin_url end,
      'work_authorization', case when new.share_work_authorization then stu.work_authorization end,
      'has_resume', new.share_resume
    ))
  );
  return new;
end;
$$;
revoke all on function private.role_applications_prepare() from public, anon, authenticated;
create trigger role_applications_prepare
  before insert on public.role_applications
  for each row execute function private.role_applications_prepare();

-- Before update: only the status changes (column grants), and who changed it is recorded.
create or replace function private.role_applications_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_by := auth.uid();
    new.status_changed_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.role_applications_status() from public, anon, authenticated;
create trigger role_applications_status
  before update on public.role_applications
  for each row execute function private.role_applications_status();

-- Notifications: the team hears about new applications; the applicant hears
-- when they're contacted or marked not a fit.
alter table public.notifications
  add column role_application_id uuid references public.role_applications (id) on delete cascade;
create index notifications_role_application_idx on public.notifications (role_application_id);
alter table public.notifications drop constraint notifications_kind_valid;
alter table public.notifications add constraint notifications_kind_valid check (kind in (
  'intro_request', 'interest', 'intro_accepted', 'intro_declined',
  'startup_updates', 'team_joined', 'cofounder_match', 'role_interest', 'application_status'
));
grant select (role_application_id) on public.notifications to authenticated;

create or replace function private.role_applications_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, kind, startup_id, role_application_id)
    select m.user_id, 'role_interest', new.startup_id, new.id
    from public.startup_members m
    where m.startup_id = new.startup_id and private.wants_in_app(m.user_id, 'intros');
  elsif new.status is distinct from old.status and new.status in ('contacted', 'not_a_fit') then
    if private.wants_in_app(new.applicant_id, 'intros') then
      insert into public.notifications (user_id, kind, startup_id, role_application_id)
      values (new.applicant_id, 'application_status', new.startup_id, new.id);
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.role_applications_notify() from public, anon, authenticated;
create trigger role_applications_notify
  after insert or update of status on public.role_applications
  for each row execute function private.role_applications_notify();

-- Contact emails for an application once the team marked it contacted: the
-- applicant's for the team, the team member who contacted them for the applicant.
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
  left join auth.users r_user on r_user.id = a.status_changed_by
  where a.id = target_application_id
    and a.status = 'contacted'
    and ((select auth.uid()) = a.applicant_id or private.is_startup_member(a.startup_id));
$$;
revoke all on function public.application_contacts(uuid) from public, anon, authenticated;
grant execute on function public.application_contacts(uuid) to authenticated;

-- The resume an applicant shared, for the startup's team (signed by the app).
create or replace function public.application_shared_resume(target_application_id uuid)
returns table (resume_path text, resume_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select sp.resume_path, sp.resume_name
  from public.role_applications a
  join public.student_profiles sp on sp.user_id = a.applicant_id
  where a.id = target_application_id
    and a.share_resume
    and a.status <> 'not_a_fit'
    and sp.resume_path is not null
    and private.is_startup_member(a.startup_id);
$$;
revoke all on function public.application_shared_resume(uuid) from public, anon, authenticated;
grant execute on function public.application_shared_resume(uuid) to authenticated;

-- The resumes storage policy (from M4) also lets a team read a resume shared with an application.
create or replace function private.can_read_shared_resume(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.intro_requests r
    join public.student_profiles sp on sp.user_id = r.requester_id
    where sp.resume_path = object_name
      and r.share_resume
      and r.status in ('pending', 'accepted')
      and private.is_startup_member(r.startup_id)
  ) or exists (
    select 1
    from public.role_applications a
    join public.student_profiles sp on sp.user_id = a.applicant_id
    where sp.resume_path = object_name
      and a.share_resume
      and a.status <> 'not_a_fit'
      and private.is_startup_member(a.startup_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- 3. Cofounder matching (double opt-in)
-- ---------------------------------------------------------------------------

-- Who takes part (everyone Stanford-verified): students open to cofounding
-- whose profile is visible to verified founders (the discoverable projection),
-- and founders looking for a cofounder. Students see each other only because
-- both opted in to cofounding and both are verified.
create or replace function private.cofounder_side(uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.discoverable_student_profiles d
      where d.user_id = uid and d.open_to_cofounding and d.stanford_verified
    ) then 'student'
    when exists (
      select 1 from public.founder_profiles f
      join public.profiles p on p.id = f.user_id
      where f.user_id = uid and f.looking_for_cofounder and 'founder' = any (p.roles)
    ) and exists (select 1 from public.user_verifications v where v.user_id = uid) then 'founder'
  end;
$$;
revoke all on function private.cofounder_side(uuid) from public, anon, authenticated;

create table public.cofounder_decisions (
  from_user_id uuid not null references public.profiles (id) on delete cascade,
  to_user_id uuid not null references public.profiles (id) on delete cascade,
  decision text not null constraint cofounder_decisions_valid check (decision in ('yes', 'no')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Set once when the pair matched and was notified (never granted to clients).
  match_notified_at timestamptz,
  primary key (from_user_id, to_user_id),
  constraint cofounder_decisions_not_self check (from_user_id <> to_user_id)
);
create index cofounder_decisions_to_idx on public.cofounder_decisions (to_user_id);

alter table public.cofounder_decisions enable row level security;
-- People see only the decisions they made; writes go through cofounder_decide().
create policy "People see their own cofounder decisions"
  on public.cofounder_decisions for select to authenticated
  using ((select auth.uid()) = from_user_id);
revoke all on table public.cofounder_decisions from public, anon, authenticated;
grant select (from_user_id, to_user_id, decision, created_at, updated_at) on public.cofounder_decisions to authenticated;

-- Suggested cofounders for the caller, best first, with the overlaps that
-- explain each suggestion. Never emails or links: those come with a match.
create or replace function public.cofounder_suggestions(max_results integer default 20)
returns table (
  user_id uuid,
  side text,
  display_name text,
  stanford_verified boolean,
  stanford_affiliation text,
  headline text,
  major text,
  skills text[],
  bring text[],
  looking_for text[],
  industries text[],
  availability_when text,
  availability_commitment text,
  cofounder_status text,
  complements text[],
  shared_industries text[],
  score integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  my_side text := private.cofounder_side(me);
  my_bring text[] := '{}';
  my_looking text[] := '{}';
  my_industries text[] := '{}';
  my_when text;
  my_commitment text;
  my_status text;
  my_startup uuid;
begin
  if me is null or my_side is null then
    return;
  end if;
  select m.startup_id into my_startup from public.startup_members m where m.user_id = me;

  if my_side = 'student' then
    select d.cofounder_bring, d.cofounder_looking_for, d.preferred_industries,
           d.availability_when, d.availability_commitment, d.cofounder_status
      into my_bring, my_looking, my_industries, my_when, my_commitment, my_status
    from public.discoverable_student_profiles d where d.user_id = me;
  else
    select f.cofounder_needs into my_looking from public.founder_profiles f where f.user_id = me;
    select coalesce(s.sectors, '{}') into my_industries from public.startups s where s.id = my_startup;
    my_industries := coalesce(my_industries, '{}');
    my_status := 'have_idea';
  end if;

  return query
  with candidates as (
    -- Students open to cofounding (any caller).
    select d.user_id, 'student'::text as side, d.display_name, d.stanford_verified, d.stanford_affiliation,
           d.headline, d.major, d.skills, d.cofounder_bring as bring, d.cofounder_looking_for as looking_for,
           d.preferred_industries as industries, d.availability_when, d.availability_commitment, d.cofounder_status
    from public.discoverable_student_profiles d
    where d.open_to_cofounding and d.stanford_verified
    union all
    -- Verified founders looking for a cofounder (student callers only).
    select f.user_id, 'founder'::text, p.display_name, true, f.stanford_affiliation,
           null::text, null::text, '{}'::text[], '{}'::text[], f.cofounder_needs,
           coalesce(s.sectors, '{}'::text[]), null::text, null::text, 'have_idea'::text
    from public.founder_profiles f
    join public.profiles p on p.id = f.user_id and 'founder' = any (p.roles)
    left join public.startup_members m on m.user_id = f.user_id
    left join public.startups s on s.id = m.startup_id and s.listed
    where my_side = 'student'
      and f.looking_for_cofounder
      and exists (select 1 from public.user_verifications v where v.user_id = f.user_id)
      -- Someone taking part as a student already appears once, above.
      and not exists (
        select 1 from public.discoverable_student_profiles d2
        where d2.user_id = f.user_id and d2.open_to_cofounding and d2.stanford_verified
      )
  ),
  scored as (
    select c.*,
      array(select unnest(c.bring) intersect select unnest(my_looking)) as complements,
      array(select unnest(c.industries) intersect select unnest(my_industries)) as shared_industries
    from candidates c
    where c.user_id <> me
      -- Not a teammate, not someone already decided on.
      and not exists (select 1 from public.startup_members tm where tm.user_id = c.user_id and tm.startup_id = my_startup)
      and not exists (select 1 from public.cofounder_decisions cd where cd.from_user_id = me and cd.to_user_id = c.user_id)
      -- Not someone who already said no to the caller.
      and not exists (select 1 from public.cofounder_decisions cd where cd.from_user_id = c.user_id and cd.to_user_id = me and cd.decision = 'no')
  )
  select s.user_id, s.side, s.display_name, s.stanford_verified, s.stanford_affiliation, s.headline, s.major,
         s.skills, s.bring, s.looking_for, s.industries, s.availability_when, s.availability_commitment,
         s.cofounder_status, s.complements, s.shared_industries,
         (
           3 * coalesce(array_length(s.complements, 1), 0)
           + 2 * coalesce(array_length(array(select unnest(my_bring) intersect select unnest(s.looking_for)), 1), 0)
           + coalesce(array_length(s.shared_industries, 1), 0)
           -- Availability: founders favour people free now and full time; students, people like them.
           + case when my_side = 'founder'
                  then (case when s.availability_commitment = 'full_time' then 1 else 0 end)
                     + (case when s.availability_when = 'now' then 1 else 0 end)
                  else (case when my_commitment is not null and my_commitment = s.availability_commitment then 1 else 0 end)
                     + (case when my_when is not null and my_when = s.availability_when then 1 else 0 end)
             end
           -- An idea meets someone who wants to join one ('either' fits both).
           + case when (my_status = 'have_idea' and s.cofounder_status in ('join_idea', 'either'))
                    or (my_status = 'join_idea' and s.cofounder_status in ('have_idea', 'either'))
                    or (my_status = 'either' and s.cofounder_status in ('have_idea', 'join_idea')) then 2
                  when my_status = 'either' and s.cofounder_status = 'either' then 1
                  else 0 end
         )::integer as score
  from scored s
  order by 17 desc, 1
  limit greatest(1, least(coalesce(max_results, 20), 50));
end;
$$;
revoke all on function public.cofounder_suggestions(integer) from public, anon, authenticated;
grant execute on function public.cofounder_suggestions(integer) to authenticated;

-- Say yes or no to a suggested cofounder. A yes needs both people taking part
-- (and not two founders) and counts toward 30 changes a day. A no that takes
-- back an earlier decision always works, even after leaving matching. A pair is
-- notified of its match once, however often anyone changes their mind.
create or replace function public.cofounder_decide(target_user_id uuid, choice text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  my_side text := private.cofounder_side(me);
  their_side text := private.cofounder_side(target_user_id);
  retracting boolean;
  changed integer;
  mutual boolean;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if choice is null or choice not in ('yes', 'no') then
    raise exception 'Invalid choice' using errcode = 'P0001', hint = 'invalid_choice';
  end if;
  if target_user_id is null or target_user_id = me then
    raise exception 'Not available for matching' using errcode = 'P0001', hint = 'not_available';
  end if;
  retracting := choice = 'no' and exists (
    select 1 from public.cofounder_decisions d where d.from_user_id = me and d.to_user_id = target_user_id
  );
  if not retracting and (my_side is null or their_side is null or (my_side = 'founder' and their_side = 'founder')) then
    raise exception 'Not available for matching' using errcode = 'P0001', hint = 'not_available';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('cofounder_decisions:' || me::text, 0));
  if not retracting and (
    select count(*) from public.cofounder_decisions d
    where d.from_user_id = me and d.updated_at > now() - interval '24 hours'
  ) >= 30 then
    raise exception 'Daily limit reached' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  insert into public.cofounder_decisions (from_user_id, to_user_id, decision)
  values (me, target_user_id, choice)
  on conflict (from_user_id, to_user_id)
  do update set decision = excluded.decision, updated_at = now()
  where public.cofounder_decisions.decision is distinct from excluded.decision;

  mutual := choice = 'yes' and exists (
    select 1 from public.cofounder_decisions d
    where d.from_user_id = target_user_id and d.to_user_id = me and d.decision = 'yes'
  );
  if mutual then
    update public.cofounder_decisions d set match_notified_at = now()
    where ((d.from_user_id = me and d.to_user_id = target_user_id)
        or (d.from_user_id = target_user_id and d.to_user_id = me))
      and d.match_notified_at is null;
    get diagnostics changed = row_count;
    if changed > 0 then
      insert into public.notifications (user_id, kind)
      select u, 'cofounder_match' from unnest(array[me, target_user_id]) as u
      where private.wants_in_app(u, 'intros');
    end if;
  end if;
  return mutual;
end;
$$;
revoke all on function public.cofounder_decide(uuid, text) from public, anon, authenticated;
grant execute on function public.cofounder_decide(uuid, text) to authenticated;

-- The caller's mutual matches, with both emails (only ever for a mutual yes).
create or replace function public.cofounder_matches()
returns table (
  user_id uuid,
  display_name text,
  stanford_verified boolean,
  headline text,
  email text,
  matched_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select other.id, p.display_name,
         exists (select 1 from public.user_verifications v where v.user_id = other.id),
         d.headline,
         other.email::text,
         greatest(mine.updated_at, theirs.updated_at)
  from public.cofounder_decisions mine
  join public.cofounder_decisions theirs
    on theirs.from_user_id = mine.to_user_id and theirs.to_user_id = mine.from_user_id and theirs.decision = 'yes'
  join auth.users other on other.id = mine.to_user_id
  join public.profiles p on p.id = other.id
  left join public.discoverable_student_profiles d on d.user_id = other.id
  where mine.from_user_id = (select auth.uid()) and mine.decision = 'yes'
    -- A match disappears once either person stops taking part.
    and private.cofounder_side(mine.from_user_id) is not null
    and private.cofounder_side(other.id) is not null
  order by 6 desc;
$$;
revoke all on function public.cofounder_matches() from public, anon, authenticated;
grant execute on function public.cofounder_matches() to authenticated;
