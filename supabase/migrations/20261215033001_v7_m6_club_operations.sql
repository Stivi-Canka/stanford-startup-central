-- Milestone 6: club operations.
--  1. Admins: public.admins (managed only through migrations or the SQL
--     editor; no client can write it), private.is_admin(), and
--     admin_audit_logs written by triggers and admin RPCs (reads and exports
--     are recorded with admin_record()).
--  2. Events (Demo Day, VC Dinner, Panel, Site Visit) with custom questions,
--     applications (founders with their dossier, students and investors with
--     their profile; 10 a day), per-reviewer scores and notes, statuses
--     (submitted / under_review / accepted / waitlisted / not_selected) and an
--     admin export with emails.
--  3. Draft dossiers created by admins with one-time hashed claim links;
--     claiming creates the real startup (unlisted) owned by the claimant.
--  4. Moderation: admins read reports and dismiss them or hide a startup or
--     an update (startups.moderation_hidden keeps a hidden startup unlisted).
-- Additive: existing policies change only to exclude moderated content.

-- ---------------------------------------------------------------------------
-- 1. Admins and the audit log
-- ---------------------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  note text constraint admins_note_len check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
comment on table public.admins is
  'Admin allowlist. Managed only through migrations or the SQL editor: no client role can insert, update or delete it.';

alter table public.admins enable row level security;
-- An admin can see that they are one (the app shows the Admin link); nobody sees the list.
create policy "People see whether they are an admin"
  on public.admins for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.admins from public, anon, authenticated;
grant select (user_id) on public.admins to authenticated;

create or replace function private.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select uid is not null and exists (select 1 from public.admins a where a.user_id = uid);
$$;
revoke all on function private.is_admin(uuid) from public, anon, authenticated;
grant execute on function private.is_admin(uuid) to authenticated;

create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  -- No foreign key: who did what outlives the account.
  actor_id uuid,
  action text not null constraint admin_audit_logs_action_len check (char_length(action) between 1 and 80),
  target_kind text constraint admin_audit_logs_target_kind_len check (target_kind is null or char_length(target_kind) <= 40),
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_recent_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_actor_idx on public.admin_audit_logs (actor_id);

alter table public.admin_audit_logs enable row level security;
create policy "Admins read the audit log"
  on public.admin_audit_logs for select to authenticated
  using (private.is_admin((select auth.uid())));
-- Written only by triggers and SECURITY DEFINER functions.
revoke all on table public.admin_audit_logs from public, anon, authenticated;
grant select on public.admin_audit_logs to authenticated;

-- Record an admin read or export (writes are recorded by triggers).
create or replace function public.admin_record(action text, target_kind text default null, target_id uuid default null, details jsonb default '{}'::jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.is_admin(auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if action is null or char_length(action) not between 1 and 80
     or (target_kind is not null and char_length(target_kind) > 40)
     or (details is not null and (jsonb_typeof(details) <> 'object' or pg_column_size(details) > 4000)) then
    raise exception 'Invalid audit entry' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id, details)
  values (auth.uid(), action, target_kind, target_id, coalesce(details, '{}'::jsonb));
end;
$$;
revoke all on function public.admin_record(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.admin_record(text, text, uuid, jsonb) to authenticated;

-- Trigger: record every admin write on admin-managed tables (which columns
-- changed, and the status when there is one; never the content itself).
create or replace function private.audit_admin_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  row_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  changed text[];
  target uuid;
begin
  if not private.is_admin(auth.uid()) then
    return null;
  end if;
  target := coalesce((coalesce(row_new, row_old) ->> 'id'), (coalesce(row_new, row_old) ->> 'application_id'))::uuid;
  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into changed
    from jsonb_object_keys(row_new) k
    where row_new -> k is distinct from row_old -> k and k not in ('updated_at');
  end if;
  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id, details)
  values (
    auth.uid(),
    lower(tg_op) || ' ' || tg_table_name,
    tg_table_name,
    target,
    jsonb_strip_nulls(jsonb_build_object(
      'changed', to_jsonb(changed),
      'status', coalesce(row_new ->> 'status', row_old ->> 'status')
    ))
  );
  return null;
end;
$$;
revoke all on function private.audit_admin_write() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Events and applications
-- ---------------------------------------------------------------------------

-- Custom questions: up to 10 of {id, label, required?, long?}.
create or replace function private.valid_event_questions(q jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when q is null or jsonb_typeof(q) <> 'array' or jsonb_array_length(q) > 10 then false
    else not exists (
      select 1 from jsonb_array_elements(q) e
      where case
        when jsonb_typeof(e) <> 'object' then true
        else jsonb_typeof(e -> 'id') is distinct from 'string'
          or (e ->> 'id') !~ '^[a-z0-9_]{1,40}$'
          or jsonb_typeof(e -> 'label') is distinct from 'string'
          or char_length(btrim(e ->> 'label')) not between 1 and 200
          or (e ->> 'label') ~ '[[:cntrl:]]'
          or (e ? 'required' and jsonb_typeof(e -> 'required') <> 'boolean')
          or (e ? 'long' and jsonb_typeof(e -> 'long') <> 'boolean')
          or exists (select 1 from jsonb_object_keys(e) k where k not in ('id', 'label', 'required', 'long'))
      end
    )
    and (select count(distinct e ->> 'id') = count(*) from jsonb_array_elements(q) e)
  end;
$$;
revoke all on function private.valid_event_questions(jsonb) from public, anon, authenticated;
-- CHECK constraints run with the writer's privileges (admins are authenticated).
grant execute on function private.valid_event_questions(jsonb) to authenticated;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null
    constraint events_title_len check (char_length(btrim(title)) between 1 and 120)
    constraint events_title_clean check (title !~ '[[:cntrl:]]'),
  kind text not null constraint events_kind_valid check (kind in ('demo_day', 'vc_dinner', 'panel', 'site_visit')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text
    constraint events_location_len check (location is null or (char_length(btrim(location)) between 1 and 160 and location !~ '[[:cntrl:]]')),
  capacity integer constraint events_capacity_range check (capacity is null or capacity between 1 and 100000),
  description text
    constraint events_description_len check (description is null or char_length(description) <= 4000)
    constraint events_description_clean check (description is null or description !~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]'),
  eligible_roles text[] not null default '{founder}'
    constraint events_eligible_roles_valid check (
      cardinality(eligible_roles) between 1 and 3
      and array_position(eligible_roles, null) is null
      and eligible_roles <@ array['founder', 'student', 'investor']::text[]
    ),
  questions jsonb not null default '[]'::jsonb constraint events_questions_valid check (private.valid_event_questions(questions)),
  applications_open boolean not null default false,
  applications_close_at timestamptz,
  published boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_ends_after_starts check (ends_at is null or ends_at >= starts_at)
);
create index events_published_starts_idx on public.events (starts_at desc) where published;
create index events_created_by_idx on public.events (created_by);

alter table public.events enable row level security;
create policy "Anyone can read published events"
  on public.events for select to anon
  using (published);
create policy "Signed-in users read published events; admins read all"
  on public.events for select to authenticated
  using (published or private.is_admin((select auth.uid())));
create policy "Admins create events"
  on public.events for insert to authenticated
  with check (private.is_admin((select auth.uid())));
create policy "Admins edit events"
  on public.events for update to authenticated
  using (private.is_admin((select auth.uid())))
  with check (private.is_admin((select auth.uid())));
create policy "Admins delete events"
  on public.events for delete to authenticated
  using (private.is_admin((select auth.uid())));

revoke all on table public.events from public, anon, authenticated;
grant select (id, title, kind, starts_at, ends_at, location, capacity, description, eligible_roles, questions,
  applications_open, applications_close_at, published, created_at, updated_at) on public.events to anon, authenticated;
grant insert (title, kind, starts_at, ends_at, location, capacity, description, eligible_roles, questions,
  applications_open, applications_close_at, published) on public.events to authenticated;
grant update (title, kind, starts_at, ends_at, location, capacity, description, eligible_roles, questions,
  applications_open, applications_close_at, published) on public.events to authenticated;
grant delete on public.events to authenticated;

create trigger events_touch before update on public.events
  for each row execute function private.touch_updated_at();
create trigger events_audit after insert or update or delete on public.events
  for each row execute function private.audit_admin_write();

create table public.event_applications (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  applicant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  as_role text not null constraint event_applications_role_valid check (as_role in ('founder', 'student', 'investor')),
  startup_id uuid references public.startups (id) on delete set null,
  answers jsonb not null default '{}'::jsonb,
  share_linkedin boolean not null default false,
  applicant_snapshot jsonb not null default '{}'::jsonb,
  -- Copied when applying, so the applicant still sees what they applied to.
  event_title text not null default '',
  status text not null default 'submitted'
    constraint event_applications_status_valid check (status in ('submitted', 'under_review', 'accepted', 'waitlisted', 'not_selected')),
  status_changed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_applications_one_per_event unique (event_id, applicant_id)
);
create index event_applications_event_idx on public.event_applications (event_id, created_at desc);
create index event_applications_applicant_idx on public.event_applications (applicant_id, created_at desc);
create index event_applications_startup_idx on public.event_applications (startup_id);
-- One founder application per startup and event, whichever teammate sends it.
create unique index event_applications_one_per_startup on public.event_applications (event_id, startup_id)
  where as_role = 'founder' and startup_id is not null;

alter table public.event_applications enable row level security;
create policy "Applicants and admins see event applications"
  on public.event_applications for select to authenticated
  using ((select auth.uid()) = applicant_id or private.is_admin((select auth.uid())));
-- The prepare trigger checks the event (published, open, eligible role), the
-- applicant's profile, the answers and the rate limit.
create policy "People apply to events as themselves"
  on public.event_applications for insert to authenticated
  with check ((select auth.uid()) = applicant_id);
create policy "Admins change event application status"
  on public.event_applications for update to authenticated
  using (private.is_admin((select auth.uid())))
  with check (private.is_admin((select auth.uid())));

revoke all on table public.event_applications from public, anon, authenticated;
grant select (id, event_id, applicant_id, as_role, startup_id, answers, share_linkedin, applicant_snapshot, event_title,
  status, status_changed_at, created_at, updated_at) on public.event_applications to authenticated;
grant insert (event_id, as_role, answers, share_linkedin) on public.event_applications to authenticated;
grant update (status) on public.event_applications to authenticated;

create trigger event_applications_touch before update on public.event_applications
  for each row execute function private.touch_updated_at();

create or replace function private.event_applications_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  ev public.events%rowtype;
  p public.profiles%rowtype;
  verified boolean;
  q jsonb;
  k text;
  v jsonb;
  snap jsonb;
  team uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  new.applicant_id := me;
  new.status := 'submitted';
  new.status_changed_at := null;

  select * into ev from public.events e where e.id = new.event_id;
  if not found or not ev.published or not ev.applications_open
     or (ev.applications_close_at is not null and ev.applications_close_at <= now()) then
    raise exception 'Applications are closed' using errcode = 'P0001', hint = 'closed';
  end if;
  if not (new.as_role = any (ev.eligible_roles)) then
    raise exception 'This event is not open to that role' using errcode = 'P0001', hint = 'not_eligible';
  end if;
  new.event_title := ev.title;

  perform pg_advisory_xact_lock(hashtextextended('event_applications:' || me::text, 0));
  if (
    select count(*) from public.event_applications a
    where a.applicant_id = me and a.created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'Daily application limit reached' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  -- Answers: an object keyed by question id; required ones present; text up to 2000.
  if new.answers is null or jsonb_typeof(new.answers) <> 'object' then
    raise exception 'Invalid answers' using errcode = 'P0001', hint = 'invalid_answers';
  end if;
  for k, v in select * from jsonb_each(new.answers) loop
    if not exists (select 1 from jsonb_array_elements(ev.questions) e where e ->> 'id' = k)
       or jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > 2000
       or (v #>> '{}') ~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]' then
      raise exception 'Invalid answers' using errcode = 'P0001', hint = 'invalid_answers';
    end if;
  end loop;
  for q in select * from jsonb_array_elements(ev.questions) loop
    if coalesce((q ->> 'required')::boolean, false)
       and coalesce(btrim(new.answers ->> (q ->> 'id')), '') = '' then
      raise exception 'Answer the required questions' using errcode = 'P0001', hint = 'missing_answers';
    end if;
  end loop;

  select * into p from public.profiles where id = me;
  verified := exists (select 1 from public.user_verifications uv where uv.user_id = me);

  if new.as_role = 'founder' then
    select m.startup_id into team from public.startup_members m where m.user_id = me;
    if team is null or not exists (select 1 from public.founder_profiles f where f.user_id = me) then
      raise exception 'List your startup first' using errcode = 'P0001', hint = 'profile_missing';
    end if;
    new.startup_id := team;
    new.share_linkedin := false;
    perform pg_advisory_xact_lock(hashtextextended('event_applications:startup:' || team::text, 0));
    if exists (
      select 1 from public.event_applications a
      where a.event_id = new.event_id and a.as_role = 'founder' and a.startup_id = team
    ) then
      raise exception 'Your startup already applied' using errcode = 'P0001', hint = 'already_applied_for_startup';
    end if;
    select jsonb_build_object(
      'name', p.display_name, 'verified', verified,
      'startup', jsonb_strip_nulls(jsonb_build_object(
        'id', s.id, 'slug', s.slug, 'name', s.name, 'one_liner', s.one_liner, 'website', s.website,
        'stage', s.stage, 'sectors', to_jsonb(s.sectors), 'location', s.location, 'team_size', s.team_size,
        'founded_year', s.founded_year, 'raising', s.raising, 'listed', s.listed, 'description', s.description
      ))
    ) into snap
    from public.startups s where s.id = team;
  elsif new.as_role = 'student' then
    new.startup_id := null;
    select jsonb_build_object(
      'name', p.display_name, 'verified', verified,
      'student', jsonb_strip_nulls(jsonb_build_object(
        'stanford_affiliation', sp.stanford_affiliation, 'major', sp.major, 'graduation_year', sp.graduation_year,
        'headline', sp.headline, 'skills', to_jsonb(sp.skills), 'expertise', to_jsonb(sp.expertise),
        'linkedin_url', case when new.share_linkedin then sp.linkedin_url end
      ))
    ) into snap
    from public.student_profiles sp where sp.user_id = me;
    if snap is null then
      raise exception 'Complete your student profile first' using errcode = 'P0001', hint = 'profile_missing';
    end if;
  else
    new.startup_id := null;
    select jsonb_build_object(
      'name', p.display_name, 'verified', verified,
      'investor', jsonb_strip_nulls(jsonb_build_object(
        'investor_type', ip.investor_type, 'firm_name', ip.firm_name, 'title', ip.title,
        'stage_focus', to_jsonb(ip.stage_focus), 'industry_focus', to_jsonb(ip.industry_focus),
        'check_size', ip.check_size,
        'linkedin_url', case when new.share_linkedin then ip.linkedin_url end
      ))
    ) into snap
    from public.investor_profiles ip where ip.user_id = me;
    if snap is null then
      raise exception 'Complete your investor profile first' using errcode = 'P0001', hint = 'profile_missing';
    end if;
  end if;
  new.applicant_snapshot := snap;
  return new;
end;
$$;
revoke all on function private.event_applications_prepare() from public, anon, authenticated;
create trigger event_applications_prepare before insert on public.event_applications
  for each row execute function private.event_applications_prepare();

create or replace function private.event_applications_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.event_applications_status() from public, anon, authenticated;
create trigger event_applications_status before update on public.event_applications
  for each row execute function private.event_applications_status();
create trigger event_applications_audit after update on public.event_applications
  for each row execute function private.audit_admin_write();

-- Per-reviewer scores (1-5) and notes; admins only.
create table public.event_application_reviews (
  application_id uuid not null references public.event_applications (id) on delete cascade,
  reviewer_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  score integer constraint event_application_reviews_score_range check (score is null or score between 1 and 5),
  note text
    constraint event_application_reviews_note_len check (note is null or char_length(note) <= 2000)
    constraint event_application_reviews_note_clean check (note is null or note !~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (application_id, reviewer_id),
  constraint event_application_reviews_not_empty check (score is not null or note is not null)
);
create index event_application_reviews_reviewer_idx on public.event_application_reviews (reviewer_id);

alter table public.event_application_reviews enable row level security;
create policy "Admins read reviews"
  on public.event_application_reviews for select to authenticated
  using (private.is_admin((select auth.uid())));
create policy "Admins write their own reviews"
  on public.event_application_reviews for insert to authenticated
  with check (private.is_admin((select auth.uid())) and reviewer_id = (select auth.uid()));
create policy "Admins edit their own reviews"
  on public.event_application_reviews for update to authenticated
  using (private.is_admin((select auth.uid())) and reviewer_id = (select auth.uid()))
  with check (private.is_admin((select auth.uid())) and reviewer_id = (select auth.uid()));
create policy "Admins delete their own reviews"
  on public.event_application_reviews for delete to authenticated
  using (private.is_admin((select auth.uid())) and reviewer_id = (select auth.uid()));

revoke all on table public.event_application_reviews from public, anon, authenticated;
grant select on public.event_application_reviews to authenticated;
grant insert (application_id, score, note) on public.event_application_reviews to authenticated;
-- application_id is in the update grant so PostgREST upserts (on conflict do update) work.
grant update (application_id, score, note) on public.event_application_reviews to authenticated;
grant delete on public.event_application_reviews to authenticated;

create trigger event_application_reviews_touch before update on public.event_application_reviews
  for each row execute function private.touch_updated_at();
create trigger event_application_reviews_audit after insert or update or delete on public.event_application_reviews
  for each row execute function private.audit_admin_write();

-- Applicants hear when they're accepted, waitlisted or not selected.
alter table public.notifications
  add column event_application_id uuid references public.event_applications (id) on delete cascade;
create index notifications_event_application_idx on public.notifications (event_application_id);
alter table public.notifications drop constraint notifications_kind_valid;
alter table public.notifications add constraint notifications_kind_valid check (kind in (
  'intro_request', 'interest', 'intro_accepted', 'intro_declined',
  'startup_updates', 'team_joined', 'cofounder_match', 'role_interest', 'application_status', 'event_status'
));
grant select (event_application_id) on public.notifications to authenticated;

create or replace function private.event_applications_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status and new.status in ('accepted', 'waitlisted', 'not_selected')
     and private.wants_in_app(new.applicant_id, 'intros') then
    insert into public.notifications (user_id, kind, event_application_id)
    values (new.applicant_id, 'event_status', new.id);
  end if;
  return null;
end;
$$;
revoke all on function private.event_applications_notify() from public, anon, authenticated;
create trigger event_applications_notify after update of status on public.event_applications
  for each row execute function private.event_applications_notify();

-- Admin export: every application to an event with the applicant's email and
-- review summary. Recorded in the audit log.
create or replace function public.admin_event_applications(target_event_id uuid)
returns table (
  application_id uuid,
  applicant_id uuid,
  email text,
  as_role text,
  status text,
  applicant_snapshot jsonb,
  answers jsonb,
  created_at timestamptz,
  review_count integer,
  average_score numeric
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_admin(auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id)
  values (auth.uid(), 'read event applications with emails', 'events', target_event_id);
  return query
  select a.id, a.applicant_id, u.email::text, a.as_role, a.status, a.applicant_snapshot, a.answers, a.created_at,
         (select count(*)::integer from public.event_application_reviews r where r.application_id = a.id),
         (select round(avg(r.score)::numeric, 2) from public.event_application_reviews r where r.application_id = a.id)
  from public.event_applications a
  join auth.users u on u.id = a.applicant_id
  where a.event_id = target_event_id
  order by a.created_at;
end;
$$;
revoke all on function public.admin_event_applications(uuid) from public, anon, authenticated;
grant execute on function public.admin_event_applications(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Draft dossiers and claim links
-- ---------------------------------------------------------------------------

create table public.startup_drafts (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint startup_drafts_name_valid check (btrim(name) <> '' and char_length(name) <= 80 and name !~ '[[:cntrl:]]'),
  one_liner text not null
    constraint startup_drafts_one_liner_valid check (btrim(one_liner) <> '' and char_length(one_liner) <= 140 and one_liner !~ '[[:cntrl:]]'),
  website text
    constraint startup_drafts_website_valid check (website is null or (char_length(website) <= 2048 and website ~* '^https?://[^\s/?#]+\.[^\s/?#]+\S*$')),
  stage text constraint startup_drafts_stage_valid check (stage is null or stage in ('idea', 'pre_seed', 'seed', 'series_a_plus')),
  sectors text[] not null default '{}'
    constraint startup_drafts_sectors_valid check (
      cardinality(sectors) <= 3 and array_position(sectors, null) is null
      and sectors <@ array['ai', 'climate', 'health', 'fintech', 'consumer', 'enterprise', 'hardware', 'deep_tech', 'education', 'other']::text[]
    ),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  claim_token_hash text unique constraint startup_drafts_token_hash_format check (claim_token_hash is null or claim_token_hash ~ '^[0-9a-f]{64}$'),
  claim_expires_at timestamptz,
  claimed_by uuid references public.profiles (id) on delete set null,
  claimed_at timestamptz,
  startup_id uuid references public.startups (id) on delete set null,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint startup_drafts_link_has_expiry check ((claim_token_hash is null) = (claim_expires_at is null))
);
create index startup_drafts_created_idx on public.startup_drafts (created_at desc);
create index startup_drafts_created_by_idx on public.startup_drafts (created_by);
create index startup_drafts_claimed_by_idx on public.startup_drafts (claimed_by);
create index startup_drafts_startup_idx on public.startup_drafts (startup_id);

alter table public.startup_drafts enable row level security;
create policy "Admins read drafts"
  on public.startup_drafts for select to authenticated
  using (private.is_admin((select auth.uid())));
create policy "Admins create drafts"
  on public.startup_drafts for insert to authenticated
  with check (private.is_admin((select auth.uid())));
create policy "Admins edit unclaimed drafts"
  on public.startup_drafts for update to authenticated
  using (private.is_admin((select auth.uid())) and claimed_at is null)
  with check (private.is_admin((select auth.uid())) and claimed_at is null);
create policy "Admins delete unclaimed drafts"
  on public.startup_drafts for delete to authenticated
  using (private.is_admin((select auth.uid())) and claimed_at is null);

revoke all on table public.startup_drafts from public, anon, authenticated;
-- Never the token hash, even for admins: the link is shown once when made.
grant select (id, name, one_liner, website, stage, sectors, created_by, claim_expires_at, claimed_by, claimed_at,
  startup_id, archived, created_at, updated_at) on public.startup_drafts to authenticated;
grant insert (name, one_liner, website, stage, sectors) on public.startup_drafts to authenticated;
grant update (name, one_liner, website, stage, sectors, claim_token_hash, claim_expires_at, archived) on public.startup_drafts to authenticated;
grant delete on public.startup_drafts to authenticated;

create trigger startup_drafts_touch before update on public.startup_drafts
  for each row execute function private.touch_updated_at();
create trigger startup_drafts_audit after insert or update or delete on public.startup_drafts
  for each row execute function private.audit_admin_write();

-- Claim a draft with its one-time link: creates the startup (unlisted, so the
-- claimant reviews it before publishing), owned by the claimant, who becomes a
-- founder. Returns the new startup's id.
create or replace function public.claim_startup_draft(claim_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d public.startup_drafts%rowtype;
  new_id uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if claim_token is null or claim_token !~ '^[A-Za-z0-9_-]{32,128}$' then
    raise exception 'This claim link is not valid' using errcode = 'P0001', hint = 'invalid_claim';
  end if;
  select * into d from public.startup_drafts sd
  where sd.claim_token_hash = encode(sha256(convert_to(claim_token, 'UTF8')), 'hex')
  for update;
  if not found or d.claimed_at is not null or d.archived or d.claim_expires_at <= now() then
    raise exception 'This claim link is not valid' using errcode = 'P0001', hint = 'invalid_claim';
  end if;
  if exists (select 1 from public.startup_members m where m.user_id = me) then
    raise exception 'You are already on a startup team' using errcode = 'P0001', hint = 'already_on_team';
  end if;

  insert into public.startups (created_by, name, one_liner, website, stage, sectors, listed)
  values (me, d.name, d.one_liner, d.website, d.stage, d.sectors, false)
  returning id into new_id;

  update public.startup_drafts
  set claimed_by = me, claimed_at = now(), startup_id = new_id, claim_token_hash = null, claim_expires_at = null
  where id = d.id;

  update public.profiles
  set roles = case when 'founder' = any (coalesce(roles, '{}')) then roles else array_append(coalesce(roles, '{}'), 'founder') end,
      role = 'founder'
  where id = me;

  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id, details)
  values (me, 'claim startup_drafts', 'startup_drafts', d.id, jsonb_build_object('startup_id', new_id));
  return new_id;
end;
$$;
revoke all on function public.claim_startup_draft(text) from public, anon, authenticated;
grant execute on function public.claim_startup_draft(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Moderation
-- ---------------------------------------------------------------------------

alter table public.startups add column moderation_hidden boolean not null default false;
grant select (moderation_hidden) on public.startups to authenticated;
alter table public.startup_updates add column moderation_hidden boolean not null default false;
grant select (moderation_hidden) on public.startup_updates to authenticated;

-- A startup hidden by moderators stays unlisted until they restore it.
create or replace function private.startups_keep_moderated_unlisted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.moderation_hidden and new.listed then
    raise exception 'Hidden by moderators' using errcode = 'P0001', hint = 'moderation_hidden';
  end if;
  return new;
end;
$$;
revoke all on function private.startups_keep_moderated_unlisted() from public, anon, authenticated;
create trigger startups_keep_moderated_unlisted before insert or update on public.startups
  for each row execute function private.startups_keep_moderated_unlisted();

-- A hidden startup or update can't be deleted by its team (which would also
-- erase the reports about it and let the same content be listed again);
-- deleting the account still removes everything.
drop policy "Owners can delete their startups" on public.startups;
create policy "Owners can delete their startups"
  on public.startups for delete to authenticated
  using ((select auth.uid()) = created_by and not moderation_hidden);
drop policy "Team members can delete updates" on public.startup_updates;
create policy "Team members can delete updates"
  on public.startup_updates for delete to authenticated
  using (private.is_startup_member(startup_id) and not moderation_hidden);

-- Updates hidden by moderators disappear for everyone but the startup's team.
drop policy "Anyone can read updates of listed startups" on public.startup_updates;
create policy "Anyone can read updates of listed startups"
  on public.startup_updates for select to anon
  using (not moderation_hidden and exists (select 1 from public.startups s where s.id = startup_updates.startup_id and s.listed));
drop policy "Signed-in users read updates of visible startups" on public.startup_updates;
create policy "Signed-in users read updates of visible startups"
  on public.startup_updates for select to authenticated
  using (
    exists (select 1 from public.startups s where s.id = startup_updates.startup_id)
    and (not moderation_hidden or private.is_startup_member(startup_id))
  );

-- The moderation queue: reports with what they point at (the startup, the
-- update, the intro request), for admins only, recorded in the audit log.
-- Served by this function rather than broad admin read policies, so an
-- admin's own Following and Feed still see only what everyone may see.
create or replace function public.admin_report_queue(include_closed boolean default false)
returns table (
  report_id uuid,
  target_kind text,
  reason text,
  note text,
  status text,
  created_at timestamptz,
  startup_id uuid,
  startup_name text,
  startup_slug text,
  startup_listed boolean,
  startup_hidden boolean,
  update_id uuid,
  update_title text,
  update_body text,
  update_hidden boolean,
  intro_request_id uuid,
  intro_kind text,
  intro_note text,
  same_target_reports integer
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_admin(auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  insert into public.admin_audit_logs (actor_id, action, target_kind, details)
  values (auth.uid(), 'read report queue', 'reports', jsonb_build_object('include_closed', coalesce(include_closed, false)));
  return query
  select r.id, r.target_kind, r.reason, r.note, r.status, r.created_at,
         s.id, s.name, s.slug, s.listed, s.moderation_hidden,
         u.id, u.title, u.body, u.moderation_hidden,
         i.id, i.kind, i.note,
         (select count(*)::integer from public.reports r2
          where r2.target_kind = r.target_kind
            and coalesce(r2.intro_request_id, r2.update_id, r2.startup_id) = coalesce(r.intro_request_id, r.update_id, r.startup_id))
  from public.reports r
  left join public.startups s on s.id = r.startup_id
  left join public.startup_updates u on u.id = r.update_id
  left join public.intro_requests i on i.id = r.intro_request_id
  where coalesce(include_closed, false) or r.status = 'open'
  order by (r.status = 'open') desc, r.created_at desc
  limit 500;
end;
$$;
revoke all on function public.admin_report_queue(boolean) from public, anon, authenticated;
grant execute on function public.admin_report_queue(boolean) to authenticated;

-- Moderate a report: dismiss it, or hide its startup or update (which also
-- marks it actioned). restore_* undoes a hide. Audited.
create or replace function public.admin_moderate(target_report_id uuid, decision text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  r public.reports%rowtype;
begin
  if not private.is_admin(me) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if decision is null or decision not in ('dismiss', 'hide_startup', 'hide_update', 'restore_startup', 'restore_update') then
    raise exception 'Invalid decision' using errcode = 'P0001', hint = 'invalid_decision';
  end if;
  select * into r from public.reports where id = target_report_id for update;
  if not found then
    raise exception 'Report not found' using errcode = 'P0001', hint = 'not_found';
  end if;

  if decision in ('hide_startup', 'restore_startup') then
    if r.startup_id is null then
      raise exception 'This report has no startup' using errcode = 'P0001', hint = 'no_target';
    end if;
    update public.startups
    set moderation_hidden = (decision = 'hide_startup'),
        listed = case when decision = 'hide_startup' then false else listed end
    where id = r.startup_id;
  elsif decision in ('hide_update', 'restore_update') then
    if r.update_id is null then
      raise exception 'This report has no update' using errcode = 'P0001', hint = 'no_target';
    end if;
    update public.startup_updates set moderation_hidden = (decision = 'hide_update') where id = r.update_id;
  end if;

  update public.reports
  set status = case
    when decision = 'dismiss' then 'dismissed'
    when decision in ('hide_startup', 'hide_update') then 'actioned'
    else 'open' end
  where id = r.id;

  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id, details)
  values (me, 'moderate ' || decision, 'reports', r.id,
          jsonb_strip_nulls(jsonb_build_object('startup_id', r.startup_id, 'update_id', r.update_id)));
end;
$$;
revoke all on function public.admin_moderate(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_moderate(uuid, text) to authenticated;
