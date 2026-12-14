-- Milestone 4: connecting people (in-app first).
--  1. Team access: startup_members (owner / editor) + one-time hashed invite links;
--     startups, startup_updates and startup-logos storage move from created_by to
--     membership (delete and team management stay owner-only).
--  2. Intros: intro_requests (investor "Request an intro", student "I'm interested")
--     with a server-built requester snapshot, one open request per pair, a daily
--     rate limit, blocks, contact reveal only after acceptance, and a narrowly
--     scoped shared-resume read for the startup's team.
--  3. Reports (startups, updates, intro requests) with a daily rate limit.
--  4. In-app notifications + per-user notification preferences.
--  5. Investor notes and pipeline stage on follows; an anonymous follower count
--     for a startup's own team.
-- Additive only. Every new table enables RLS and gets explicit grants here.

-- ---------------------------------------------------------------------------
-- 1. Team access
-- ---------------------------------------------------------------------------

create table public.startup_members (
  startup_id uuid not null references public.startups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'editor'
    constraint startup_members_role_valid check (role in ('owner', 'editor')),
  created_at timestamptz not null default now(),
  primary key (startup_id, user_id)
);

-- One startup per account (owners already have one; editors too), one owner per startup.
create unique index startup_members_one_startup_per_user on public.startup_members (user_id);
create unique index startup_members_one_owner on public.startup_members (startup_id) where role = 'owner';

alter table public.startup_members enable row level security;

-- Membership helpers. SECURITY DEFINER so policies on startup_members (and on
-- tables that consult it) don't recurse through its own RLS.
create or replace function private.is_startup_member(target_startup_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.startup_members m
    where m.startup_id = target_startup_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_startup_owner(target_startup_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.startup_members m
    where m.startup_id = target_startup_id and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

create or replace function private.has_startup_membership()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.startup_members m where m.user_id = (select auth.uid()));
$$;

revoke all on function private.is_startup_member(uuid) from public, anon, authenticated;
revoke all on function private.is_startup_owner(uuid) from public, anon, authenticated;
revoke all on function private.has_startup_membership() from public, anon, authenticated;
grant execute on function private.is_startup_member(uuid) to authenticated;
grant execute on function private.is_startup_owner(uuid) to authenticated;
grant execute on function private.has_startup_membership() to authenticated;

create policy "Team members can see their team"
  on public.startup_members for select to authenticated
  using (private.is_startup_member(startup_id));

create policy "Owners remove editors; editors can leave"
  on public.startup_members for delete to authenticated
  using (
    role = 'editor'
    and (private.is_startup_owner(startup_id) or user_id = (select auth.uid()))
  );

revoke all on table public.startup_members from public, anon, authenticated;
grant select (startup_id, user_id, role, created_at) on public.startup_members to authenticated;
grant delete on public.startup_members to authenticated;

-- Every startup's creator is its owner.
insert into public.startup_members (startup_id, user_id, role)
select s.id, s.created_by, 'owner' from public.startups s
on conflict do nothing;

create or replace function private.startups_add_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.startup_members (startup_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict do nothing;
  return null;
end;
$$;
revoke all on function private.startups_add_owner() from public, anon, authenticated;

create trigger startups_add_owner
  after insert on public.startups
  for each row execute function private.startups_add_owner();

-- startups: read listed or your own team's; members edit; owner deletes;
-- nobody already on a team creates another startup.
drop policy "Anyone can read listed startups, owners their own" on public.startups;
create policy "Anyone can read listed startups"
  on public.startups for select to anon
  using (listed);
create policy "Signed-in users read listed startups and their own team's"
  on public.startups for select to authenticated
  using (listed or private.is_startup_member(id));

drop policy "Owners can update their startups" on public.startups;
create policy "Team members can update their startup"
  on public.startups for update to authenticated
  using (private.is_startup_member(id))
  with check (private.is_startup_member(id));

drop policy "Signed-in users can add startups as themselves" on public.startups;
create policy "Signed-in users can add one startup as themselves"
  on public.startups for insert to authenticated
  with check ((select auth.uid()) = created_by and not private.has_startup_membership());

-- startup_updates: same visibility; any team member posts, edits and deletes.
drop policy "Anyone can read updates of visible startups" on public.startup_updates;
create policy "Anyone can read updates of listed startups"
  on public.startup_updates for select to anon
  using (exists (select 1 from public.startups s where s.id = startup_updates.startup_id and s.listed));
create policy "Signed-in users read updates of visible startups"
  on public.startup_updates for select to authenticated
  using (exists (select 1 from public.startups s where s.id = startup_updates.startup_id));

drop policy "Startup owners can post updates" on public.startup_updates;
create policy "Team members can post updates"
  on public.startup_updates for insert to authenticated
  with check ((select auth.uid()) = author_id and private.is_startup_member(startup_id));

drop policy "Startup owners can edit updates" on public.startup_updates;
create policy "Team members can edit updates"
  on public.startup_updates for update to authenticated
  using (private.is_startup_member(startup_id))
  with check (private.is_startup_member(startup_id));

drop policy "Startup owners can delete updates" on public.startup_updates;
create policy "Team members can delete updates"
  on public.startup_updates for delete to authenticated
  using (private.is_startup_member(startup_id));

-- startup-logos storage: any team member manages the startup's logo files.
drop policy "Startup owners can upload logos" on storage.objects;
create policy "Startup team members can upload logos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'startup-logos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/logo-[0-9a-f]{16}\.(png|jpg|webp)$'
    and (storage.foldername(name))[1] in (
      select m.startup_id::text from public.startup_members m where m.user_id = (select auth.uid())
    )
    and private.own_logo_file_count() < 5
  );

drop policy "Startup owners can see their logo files" on storage.objects;
create policy "Startup team members can see their logo files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'startup-logos'
    and (storage.foldername(name))[1] in (
      select m.startup_id::text from public.startup_members m where m.user_id = (select auth.uid())
    )
  );

drop policy "Startup owners can delete logos" on storage.objects;
create policy "Startup team members can delete logos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'startup-logos'
    and (storage.foldername(name))[1] in (
      select m.startup_id::text from public.startup_members m where m.user_id = (select auth.uid())
    )
  );

-- The team on a dossier: display names and Stanford verification only (never
-- emails). Account ids are returned only to the startup's own team.
create or replace function public.startup_team(target_startup_id uuid)
returns table (user_id uuid, display_name text, role text, stanford_verified boolean, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case when private.is_startup_member(target_startup_id) then m.user_id end,
    p.display_name,
    m.role,
    exists (select 1 from public.user_verifications v where v.user_id = m.user_id),
    m.created_at
  from public.startup_members m
  join public.profiles p on p.id = m.user_id
  join public.startups s on s.id = m.startup_id
  where m.startup_id = target_startup_id
    and (s.listed or private.is_startup_member(target_startup_id))
  order by (m.role = 'owner') desc, m.created_at;
$$;
revoke all on function public.startup_team(uuid) from public, anon, authenticated;
grant execute on function public.startup_team(uuid) to anon, authenticated;

-- Invites: one-time links. Only a SHA-256 hash of the token is stored.
create table public.startup_invites (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  token_hash text not null unique
    constraint startup_invites_token_hash_valid check (token_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  used_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz
);
create index startup_invites_startup_idx on public.startup_invites (startup_id);

alter table public.startup_invites enable row level security;

create policy "Owners see their startup's invites"
  on public.startup_invites for select to authenticated
  using (private.is_startup_owner(startup_id));
create policy "Owners create invites"
  on public.startup_invites for insert to authenticated
  with check ((select auth.uid()) = created_by and private.is_startup_owner(startup_id));
create policy "Owners revoke invites"
  on public.startup_invites for update to authenticated
  using (private.is_startup_owner(startup_id))
  with check (private.is_startup_owner(startup_id));

revoke all on table public.startup_invites from public, anon, authenticated;
grant select (id, startup_id, created_at, expires_at, used_at, revoked_at) on public.startup_invites to authenticated;
grant insert (startup_id, token_hash) on public.startup_invites to authenticated;
grant update (revoked_at) on public.startup_invites to authenticated;

-- At most 10 open invites per startup.
create or replace function private.startup_invites_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.startup_invites i
    where i.startup_id = new.startup_id and i.used_at is null and i.revoked_at is null and i.expires_at > now()
  ) >= 10 then
    raise exception 'Too many open invites' using errcode = 'P0001', hint = 'invite_limit';
  end if;
  return new;
end;
$$;
revoke all on function private.startup_invites_limit() from public, anon, authenticated;
create trigger startup_invites_limit
  before insert on public.startup_invites
  for each row execute function private.startup_invites_limit();

-- ---------------------------------------------------------------------------
-- 2. Notifications (created by triggers; read and dismissed by their owner)
-- ---------------------------------------------------------------------------

create table public.notification_preferences (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  intros_in_app boolean not null default true,
  updates_in_app boolean not null default true,
  team_in_app boolean not null default true,
  intros_email boolean not null default false,
  updates_email boolean not null default false,
  digest_email boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;

create policy "People read their own notification preferences"
  on public.notification_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "People create their own notification preferences"
  on public.notification_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "People update their own notification preferences"
  on public.notification_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.notification_preferences from public, anon, authenticated;
grant select on public.notification_preferences to authenticated;
grant insert (intros_in_app, updates_in_app, team_in_app, intros_email, updates_email, digest_email)
  on public.notification_preferences to authenticated;
grant update (intros_in_app, updates_in_app, team_in_app, intros_email, updates_email, digest_email)
  on public.notification_preferences to authenticated;

create trigger notification_preferences_touch
  before update on public.notification_preferences
  for each row execute function private.touch_updated_at();

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null
    constraint notifications_kind_valid check (kind in (
      'intro_request', 'interest', 'intro_accepted', 'intro_declined',
      'startup_updates', 'team_joined', 'cofounder_match', 'role_interest'
    )),
  startup_id uuid references public.startups (id) on delete cascade,
  intro_request_id uuid,
  count integer not null default 1 constraint notifications_count_positive check (count > 0),
  day date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_recent_idx on public.notifications (user_id, updated_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;
-- Updates from a followed startup are batched: one row per follower, startup and day.
create unique index notifications_updates_daily on public.notifications (user_id, startup_id, day)
  where kind = 'startup_updates';

alter table public.notifications enable row level security;

create policy "People read their own notifications"
  on public.notifications for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "People mark their own notifications read"
  on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "People clear their own notifications"
  on public.notifications for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.notifications from public, anon, authenticated;
grant select (id, kind, startup_id, intro_request_id, count, day, created_at, updated_at, read_at)
  on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant delete on public.notifications to authenticated;

-- Whether a user wants in-app notifications of one group (default yes).
create or replace function private.wants_in_app(target_user_id uuid, pref text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case pref
      when 'intros' then np.intros_in_app
      when 'updates' then np.updates_in_app
      when 'team' then np.team_in_app
    end
    from public.notification_preferences np where np.user_id = target_user_id
  ), true);
$$;
revoke all on function private.wants_in_app(uuid, text) from public, anon, authenticated;

-- New update: followers get (or bump) today's batched notification.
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
    and f.follower_id <> new.author_id
    and private.wants_in_app(f.follower_id, 'updates')
  on conflict (user_id, startup_id, day) where kind = 'startup_updates'
  do update set count = public.notifications.count + 1, updated_at = now(), read_at = null;
  return null;
end;
$$;
revoke all on function private.notify_followers_of_update() from public, anon, authenticated;
create trigger startup_updates_notify_followers
  after insert on public.startup_updates
  for each row execute function private.notify_followers_of_update();

-- ---------------------------------------------------------------------------
-- 3. Intros
-- ---------------------------------------------------------------------------

create table public.intro_requests (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  requester_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null constraint intro_requests_kind_valid check (kind in ('intro', 'interest')),
  interest text constraint intro_requests_interest_valid check (interest is null or interest in ('role', 'cofounding', 'journey')),
  note text constraint intro_requests_note_valid check (
    note is null or (
      char_length(note) <= 300
      and btrim(note) <> ''
      and regexp_replace(note, E'[\n\t]', '', 'g') !~ '[[:cntrl:]]'
    )
  ),
  share_resume boolean not null default false,
  share_linkedin boolean not null default false,
  requester_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    constraint intro_requests_status_valid check (status in ('pending', 'accepted', 'declined')),
  responded_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint intro_requests_interest_matches_kind check ((kind = 'interest') = (interest is not null)),
  constraint intro_requests_sharing_students_only check (kind = 'interest' or (not share_resume and not share_linkedin))
);

-- One open (or accepted) request per person and startup.
create unique index intro_requests_one_open_per_pair on public.intro_requests (startup_id, requester_id)
  where status in ('pending', 'accepted');
create index intro_requests_startup_idx on public.intro_requests (startup_id, created_at desc);
create index intro_requests_requester_idx on public.intro_requests (requester_id, created_at desc);

alter table public.notifications
  add constraint notifications_intro_request_fk
  foreign key (intro_request_id) references public.intro_requests (id) on delete cascade;

alter table public.intro_requests enable row level security;

create table public.startup_blocks (
  startup_id uuid not null references public.startups (id) on delete cascade,
  blocked_user_id uuid not null references public.profiles (id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (startup_id, blocked_user_id)
);
alter table public.startup_blocks enable row level security;

create policy "Team members see their startup's blocks"
  on public.startup_blocks for select to authenticated
  using (private.is_startup_member(startup_id));
create policy "Team members block people from their startup"
  on public.startup_blocks for insert to authenticated
  with check (private.is_startup_member(startup_id) and blocked_user_id <> (select auth.uid()));
create policy "Team members unblock people"
  on public.startup_blocks for delete to authenticated
  using (private.is_startup_member(startup_id));

revoke all on table public.startup_blocks from public, anon, authenticated;
grant select (startup_id, blocked_user_id, created_at) on public.startup_blocks to authenticated;
grant insert (startup_id, blocked_user_id) on public.startup_blocks to authenticated;
grant delete on public.startup_blocks to authenticated;

create policy "Requesters and the startup's team see intro requests"
  on public.intro_requests for select to authenticated
  using ((select auth.uid()) = requester_id or private.is_startup_member(startup_id));

create policy "People send intro requests to listed startups"
  on public.intro_requests for insert to authenticated
  with check (
    (select auth.uid()) = requester_id
    and exists (select 1 from public.startups s where s.id = intro_requests.startup_id and s.listed)
    and not private.is_startup_member(startup_id)
  );

create policy "The startup's team answers intro requests"
  on public.intro_requests for update to authenticated
  using (private.is_startup_member(startup_id))
  with check (private.is_startup_member(startup_id));

create policy "Requesters withdraw pending requests"
  on public.intro_requests for delete to authenticated
  using ((select auth.uid()) = requester_id and status = 'pending');

revoke all on table public.intro_requests from public, anon, authenticated;
grant select (
  id, startup_id, requester_id, kind, interest, note, share_resume, share_linkedin,
  requester_snapshot, status, responded_at, created_at, updated_at
) on public.intro_requests to authenticated;
grant insert (startup_id, kind, interest, note, share_resume, share_linkedin) on public.intro_requests to authenticated;
grant update (status) on public.intro_requests to authenticated;
grant delete on public.intro_requests to authenticated;

-- Before insert: rate limit, blocks, and the requester card, built here from
-- the requester's own profile so it can't be forged.
create or replace function private.intro_requests_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  p public.profiles%rowtype;
  inv public.investor_profiles%rowtype;
  stu public.student_profiles%rowtype;
  verified boolean;
  snap jsonb;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  new.requester_id := me;
  new.status := 'pending';
  new.responded_by := null;
  new.responded_at := null;

  if (
    select count(*) from public.intro_requests r
    where r.requester_id = me and r.created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'Daily intro limit reached' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  if exists (
    select 1 from public.startup_blocks b
    where b.startup_id = new.startup_id and b.blocked_user_id = me
  ) then
    raise exception 'This startup is not accepting requests from you' using errcode = '42501', hint = 'blocked';
  end if;

  select * into p from public.profiles where id = me;
  verified := exists (select 1 from public.user_verifications v where v.user_id = me);

  if new.kind = 'intro' then
    select * into inv from public.investor_profiles where user_id = me;
    if not found then
      raise exception 'Complete your investor profile first' using errcode = 'P0001', hint = 'profile_missing';
    end if;
    new.share_resume := false;
    new.share_linkedin := false;
    snap := jsonb_build_object(
      'role', 'investor',
      'name', p.display_name,
      'verified', verified,
      'investor', jsonb_strip_nulls(jsonb_build_object(
        'investor_type', inv.investor_type,
        'firm_name', inv.firm_name,
        'title', inv.title,
        'stage_focus', to_jsonb(inv.stage_focus),
        'industry_focus', to_jsonb(inv.industry_focus),
        'check_size', inv.check_size,
        'firm_description', inv.firm_description,
        'linkedin_url', inv.linkedin_url,
        'firm_website', inv.firm_website
      ))
    );
  else
    select * into stu from public.student_profiles where user_id = me;
    if not found then
      raise exception 'Complete your student profile first' using errcode = 'P0001', hint = 'profile_missing';
    end if;
    if new.share_resume and stu.resume_path is null then
      new.share_resume := false;
    end if;
    snap := jsonb_build_object(
      'role', 'student',
      'name', p.display_name,
      'verified', verified,
      'student', jsonb_strip_nulls(jsonb_build_object(
        'stanford_affiliation', stu.stanford_affiliation,
        'headline', stu.headline,
        'major', stu.major,
        'graduation_year', stu.graduation_year,
        'skills', to_jsonb(stu.skills),
        'availability_when', stu.availability_when,
        'availability_commitment', stu.availability_commitment,
        'linkedin_url', case when new.share_linkedin then stu.linkedin_url end,
        'has_resume', new.share_resume
      ))
    );
  end if;
  new.requester_snapshot := snap;
  return new;
end;
$$;
revoke all on function private.intro_requests_prepare() from public, anon, authenticated;
create trigger intro_requests_prepare
  before insert on public.intro_requests
  for each row execute function private.intro_requests_prepare();

-- Before update: the team only answers pending requests, once.
create or replace function private.intro_requests_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if old.status <> 'pending' or new.status not in ('accepted', 'declined') then
      raise exception 'This request has already been answered' using errcode = 'P0001', hint = 'already_answered';
    end if;
    new.responded_by := auth.uid();
    new.responded_at := now();
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.intro_requests_answer() from public, anon, authenticated;
create trigger intro_requests_answer
  before update on public.intro_requests
  for each row execute function private.intro_requests_answer();

-- After insert / update: notify the team, then the requester.
create or replace function private.intro_requests_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, kind, startup_id, intro_request_id)
    select m.user_id, case when new.kind = 'intro' then 'intro_request' else 'interest' end, new.startup_id, new.id
    from public.startup_members m
    where m.startup_id = new.startup_id and private.wants_in_app(m.user_id, 'intros');
  elsif new.status is distinct from old.status and new.status in ('accepted', 'declined') then
    if private.wants_in_app(new.requester_id, 'intros') then
      insert into public.notifications (user_id, kind, startup_id, intro_request_id)
      values (
        new.requester_id,
        case when new.status = 'accepted' then 'intro_accepted' else 'intro_declined' end,
        new.startup_id,
        new.id
      );
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.intro_requests_notify() from public, anon, authenticated;
create trigger intro_requests_notify
  after insert or update of status on public.intro_requests
  for each row execute function private.intro_requests_notify();

-- Contact details, only once a request is accepted and only to its two sides.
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
      (select u.email::text from auth.users u where u.id = r.responded_by);
end;
$$;
revoke all on function public.intro_contacts(uuid) from public, anon, authenticated;
grant execute on function public.intro_contacts(uuid) to authenticated;

-- A shared resume: the current file of a student who chose to share it with
-- this startup, for the startup's team only.
create or replace function public.intro_shared_resume(target_request_id uuid)
returns table (resume_path text, resume_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select sp.resume_path, sp.resume_name
  from public.intro_requests r
  join public.student_profiles sp on sp.user_id = r.requester_id
  where r.id = target_request_id
    and r.share_resume
    and r.status in ('pending', 'accepted')
    and sp.resume_path is not null
    and private.is_startup_member(r.startup_id);
$$;
revoke all on function public.intro_shared_resume(uuid) from public, anon, authenticated;
grant execute on function public.intro_shared_resume(uuid) to authenticated;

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
  );
$$;
revoke all on function private.can_read_shared_resume(text) from public, anon, authenticated;
grant execute on function private.can_read_shared_resume(text) to authenticated;

create policy "Startup teams can read resumes shared with them"
  on storage.objects for select to authenticated
  using (bucket_id = 'resumes' and private.can_read_shared_resume(name));

-- ---------------------------------------------------------------------------
-- 4. Reports (reviewed by admins in Milestone 6)
-- ---------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_kind text not null constraint reports_target_kind_valid check (target_kind in ('startup', 'update', 'intro_request')),
  startup_id uuid references public.startups (id) on delete cascade,
  update_id uuid references public.startup_updates (id) on delete cascade,
  intro_request_id uuid references public.intro_requests (id) on delete cascade,
  reason text not null constraint reports_reason_valid check (reason in (
    'spam', 'misleading', 'inappropriate', 'harassment', 'impersonation', 'other'
  )),
  note text constraint reports_note_valid check (
    note is null or (
      char_length(note) <= 500
      and btrim(note) <> ''
      and regexp_replace(note, E'[\n\t]', '', 'g') !~ '[[:cntrl:]]'
    )
  ),
  status text not null default 'open' constraint reports_status_valid check (status in ('open', 'dismissed', 'actioned')),
  created_at timestamptz not null default now(),
  constraint reports_target_matches check (
    (target_kind = 'startup' and startup_id is not null and update_id is null and intro_request_id is null)
    or (target_kind = 'update' and update_id is not null and intro_request_id is null)
    or (target_kind = 'intro_request' and intro_request_id is not null and update_id is null)
  )
);
create unique index reports_one_per_target on public.reports (
  reporter_id, target_kind, coalesce(intro_request_id, update_id, startup_id)
);

alter table public.reports enable row level security;

create policy "People see their own reports"
  on public.reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

-- Reporters can only report what they can see (RLS on the targets applies here).
create policy "People report what they can see"
  on public.reports for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and (
      (target_kind = 'startup' and exists (select 1 from public.startups s where s.id = reports.startup_id))
      or (target_kind = 'update' and exists (select 1 from public.startup_updates u where u.id = reports.update_id))
      or (target_kind = 'intro_request' and exists (select 1 from public.intro_requests r where r.id = reports.intro_request_id))
    )
  );

revoke all on table public.reports from public, anon, authenticated;
grant select (id, target_kind, startup_id, update_id, intro_request_id, reason, created_at) on public.reports to authenticated;
grant insert (target_kind, startup_id, update_id, intro_request_id, reason, note) on public.reports to authenticated;

create or replace function private.reports_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.reporter_id := auth.uid();
  new.status := 'open';
  if (
    select count(*) from public.reports r
    where r.reporter_id = new.reporter_id and r.created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'Daily report limit reached' using errcode = 'P0001', hint = 'rate_limit';
  end if;
  -- Keep the startup on update and intro reports, for the admin queue.
  if new.target_kind = 'update' then
    select u.startup_id into new.startup_id from public.startup_updates u where u.id = new.update_id;
  elsif new.target_kind = 'intro_request' then
    select r.startup_id into new.startup_id from public.intro_requests r where r.id = new.intro_request_id;
  end if;
  return new;
end;
$$;
revoke all on function private.reports_prepare() from public, anon, authenticated;
create trigger reports_prepare
  before insert on public.reports
  for each row execute function private.reports_prepare();

-- ---------------------------------------------------------------------------
-- 5. Investor notes and follower counts
-- ---------------------------------------------------------------------------

alter table public.follows
  add column note text constraint follows_note_valid check (
    note is null or (
      char_length(note) <= 2000
      and regexp_replace(note, E'[\n\t]', '', 'g') !~ '[[:cntrl:]]'
    )
  ),
  add column pipeline_stage text constraint follows_pipeline_stage_valid check (
    pipeline_stage is null or pipeline_stage in ('watching', 'reached_out', 'meeting', 'diligence', 'passed', 'invested')
  ),
  add column notes_updated_at timestamptz;

create policy "People update their own follows"
  on public.follows for update to authenticated
  using ((select auth.uid()) = follower_id)
  with check ((select auth.uid()) = follower_id);

grant select (note, pipeline_stage, notes_updated_at) on public.follows to authenticated;
grant update (note, pipeline_stage) on public.follows to authenticated;

create or replace function private.follows_touch_notes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.note is distinct from old.note or new.pipeline_stage is distinct from old.pipeline_stage then
    new.notes_updated_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.follows_touch_notes() from public, anon, authenticated;
create trigger follows_touch_notes
  before update on public.follows
  for each row execute function private.follows_touch_notes();

-- How many people follow a startup: a number for its own team, never who.
create or replace function public.startup_follower_count(target_startup_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when private.is_startup_member(target_startup_id)
      then (select count(*)::integer from public.follows f where f.startup_id = target_startup_id)
  end;
$$;
revoke all on function public.startup_follower_count(uuid) from public, anon, authenticated;
grant execute on function public.startup_follower_count(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Joining a team with an invite link
-- ---------------------------------------------------------------------------

create or replace function public.accept_startup_invite(invite_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  inv public.startup_invites%rowtype;
  existing uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if invite_token is null or invite_token !~ '^[A-Za-z0-9_-]{32,128}$' then
    raise exception 'This invite link is not valid' using errcode = 'P0001', hint = 'invalid_invite';
  end if;

  select * into inv
  from public.startup_invites i
  where i.token_hash = encode(sha256(convert_to(invite_token, 'UTF8')), 'hex')
  for update;

  if not found or inv.revoked_at is not null or inv.used_at is not null or inv.expires_at <= now() then
    raise exception 'This invite link is not valid' using errcode = 'P0001', hint = 'invalid_invite';
  end if;

  select m.startup_id into existing from public.startup_members m where m.user_id = me;
  if existing = inv.startup_id then
    return inv.startup_id;
  elsif existing is not null then
    raise exception 'You are already on a startup team' using errcode = 'P0001', hint = 'already_on_team';
  end if;

  insert into public.startup_members (startup_id, user_id, role) values (inv.startup_id, me, 'editor');
  update public.startup_invites set used_at = now(), used_by = me where id = inv.id;

  -- Joining a team makes you a founder (and puts you in founder mode).
  update public.profiles
  set roles = case when 'founder' = any (coalesce(roles, '{}')) then roles else array_append(coalesce(roles, '{}'), 'founder') end,
      role = 'founder'
  where id = me;

  insert into public.notifications (user_id, kind, startup_id)
  select m.user_id, 'team_joined', inv.startup_id
  from public.startup_members m
  where m.startup_id = inv.startup_id and m.role = 'owner' and private.wants_in_app(m.user_id, 'team');

  return inv.startup_id;
end;
$$;
revoke all on function public.accept_startup_invite(text) from public, anon, authenticated;
grant execute on function public.accept_startup_invite(text) to authenticated;
