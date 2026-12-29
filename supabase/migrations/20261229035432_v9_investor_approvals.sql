-- Personas and permissions, part 2: investors are approved by an admin.
-- Members apply; an admin approves or declines; a declined applicant can
-- apply once more after 30 days. docs/permissions.md.

create table public.investor_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  attempt smallint not null default 1
    constraint investor_applications_attempt_valid check (attempt in (1, 2)),
  firm_name text
    constraint investor_applications_firm_name_valid
      check (btrim(firm_name) <> '' and char_length(firm_name) <= 120 and firm_name !~ '[[:cntrl:]]'),
  title text
    constraint investor_applications_title_valid
      check (btrim(title) <> '' and char_length(title) <= 120 and title !~ '[[:cntrl:]]'),
  investor_type text
    constraint investor_applications_type_valid
      check (investor_type in ('angel', 'vc', 'family_office', 'cvc', 'scout', 'other')),
  linkedin_url text
    constraint investor_applications_linkedin_valid
      check (char_length(linkedin_url) <= 2048 and linkedin_url !~ '[[:cntrl:]]'
             and linkedin_url ~* '^https://([a-z0-9-]+\.)*linkedin\.com/\S+$'),
  website text
    constraint investor_applications_website_valid
      check (char_length(website) <= 2048 and website !~ '[[:cntrl:]]'
             and website ~* '^https://[^\s/?#]+\.[^\s/?#]+\S*$'),
  status text not null default 'pending'
    constraint investor_applications_status_valid check (status in ('pending', 'approved', 'declined')),
  reason text
    constraint investor_applications_reason_valid
      check (btrim(reason) <> '' and char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.profiles (id) on delete set null,
  constraint investor_applications_one_per_attempt unique (user_id, attempt),
  constraint investor_applications_decided check ((status = 'pending') = (decided_at is null))
);

comment on table public.investor_applications is
  'Requests for the Investor persona. Applicants insert and read their own; only public.admin_decide_investor() decides. Fields are null only on rows backfilled from profiles that predate approvals.';

-- One open or approved application per person.
create unique index investor_applications_one_live
  on public.investor_applications (user_id) where status in ('pending', 'approved');
create index investor_applications_queue_idx on public.investor_applications (status, created_at);
create index investor_applications_decided_by_idx on public.investor_applications (decided_by);

alter table public.investor_applications enable row level security;

create policy "People see their own investor applications"
  on public.investor_applications for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "People apply as themselves"
  on public.investor_applications for insert to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on table public.investor_applications from public, anon, authenticated;
grant select (id, user_id, attempt, firm_name, title, investor_type, linkedin_url, website, status, reason, created_at, decided_at)
  on table public.investor_applications to authenticated;
grant insert (firm_name, title, investor_type, linkedin_url, website)
  on table public.investor_applications to authenticated;

create or replace function private.is_approved_investor(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select uid is not null and exists (
    select 1 from public.investor_applications a where a.user_id = uid and a.status = 'approved'
  );
$$;
revoke all on function private.is_approved_investor(uuid) from public, anon, authenticated;
grant execute on function private.is_approved_investor(uuid) to authenticated;

-- Who applies, which attempt it is, and what's required come from here, never
-- from the client.
create or replace function private.investor_applications_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  last_one public.investor_applications%rowtype;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('investor_application:' || me::text, 0));

  select * into last_one from public.investor_applications a where a.user_id = me order by a.attempt desc limit 1;
  if found then
    if last_one.status = 'pending' then
      raise exception 'Your application is already with us' using errcode = 'P0001', hint = 'already_pending';
    elsif last_one.status = 'approved' then
      raise exception 'You are already an approved investor' using errcode = 'P0001', hint = 'already_approved';
    elsif last_one.attempt >= 2 then
      raise exception 'You have used both applications' using errcode = 'P0001', hint = 'no_attempts_left';
    elsif last_one.decided_at > now() - interval '30 days' then
      raise exception 'You can apply again 30 days after the decision' using errcode = 'P0001', hint = 'too_soon';
    end if;
  end if;

  if new.firm_name is null or new.title is null or new.investor_type is null or new.linkedin_url is null
     or (new.website is null and new.investor_type <> 'angel') then
    raise exception 'Fill in every field' using errcode = 'P0001', hint = 'missing_fields';
  end if;

  new.user_id := me;
  new.attempt := coalesce(last_one.attempt, 0) + 1;
  new.status := 'pending';
  new.reason := null;
  new.created_at := now();
  new.decided_at := null;
  new.decided_by := null;
  return new;
end;
$$;
revoke all on function private.investor_applications_prepare() from public, anon, authenticated;

create trigger investor_applications_prepare
  before insert on public.investor_applications
  for each row execute function private.investor_applications_prepare();

-- Once approved, the reviewed details are what founders see, so they stay as
-- reviewed. Everything else on the profile is still the investor's to edit.
create or replace function private.investor_profiles_keep_reviewed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.investor_applications%rowtype;
begin
  select * into a from public.investor_applications x where x.user_id = new.user_id and x.status = 'approved';
  if not found or private.is_admin(new.user_id) then
    return new;
  end if;
  if (new.firm_name, new.title, new.investor_type, new.linkedin_url, new.firm_website)
     is distinct from (a.firm_name, a.title, a.investor_type, a.linkedin_url, a.website) then
    raise exception 'Reviewed details can''t be changed' using errcode = 'P0001', hint = 'reviewed_details';
  end if;
  return new;
end;
$$;
revoke all on function private.investor_profiles_keep_reviewed() from public, anon, authenticated;

create trigger investor_profiles_keep_reviewed
  before insert or update on public.investor_profiles
  for each row execute function private.investor_profiles_keep_reviewed();

-- Decisions and two-factor resets reach the person in the app, whatever their
-- notification settings (they're about the account itself).
alter table public.notifications
  drop constraint notifications_kind_valid,
  add constraint notifications_kind_valid check (kind in (
    'intro_request', 'interest', 'intro_accepted', 'intro_declined', 'startup_updates', 'team_joined',
    'cofounder_match', 'role_interest', 'application_status', 'event_status',
    'investor_approved', 'investor_declined', 'two_factor_reset'));

create or replace function private.notifications_set_in_app()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind in ('investor_approved', 'investor_declined', 'two_factor_reset') then
    new.in_app := true;
    return new;
  end if;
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

-- Investors who joined before approvals existed become Pending; admins are
-- approved. Nothing in their profiles changes.
alter table public.investor_applications disable trigger investor_applications_prepare;
insert into public.investor_applications
  (user_id, firm_name, title, investor_type, linkedin_url, website, status, created_at, decided_at)
select p.id, i.firm_name, i.title, i.investor_type, i.linkedin_url, i.firm_website,
       case when a.user_id is null then 'pending' else 'approved' end,
       now(),
       case when a.user_id is null then null else now() end
from public.profiles p
left join public.investor_profiles i on i.user_id = p.id
left join public.admins a on a.user_id = p.id
where i.user_id is not null or 'investor' = any (p.roles);
alter table public.investor_applications enable trigger investor_applications_prepare;
