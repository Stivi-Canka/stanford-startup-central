-- Personas and permissions, part 3: two-factor and the gates.
-- Every write to the startup, team, update, role and admin tables needs a
-- session that passed two-factor (aal2). Owners must also be Stanford-verified,
-- and each persona's actions check that persona. docs/permissions.md.

-- ---------------------------------------------------------------------------
-- Helpers (security definer, fixed search_path)
-- ---------------------------------------------------------------------------

-- The caller's session passed two-factor and is still open. Checking the
-- session row makes a reset, a removed authenticator or a sign-out count at
-- once, not when the access token expires.
create or replace function private.has_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1 from auth.sessions s
      where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
        and s.user_id = (select auth.uid())
        and s.aal = 'aal2'
    );
$$;

create or replace function private.has_authenticator(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from auth.mfa_factors f where f.user_id = uid and f.status = 'verified');
$$;

-- For security definer functions, which skip RLS and so must ask themselves.
create or replace function private.require_aal2()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_aal2() then
    raise exception 'Two-factor is needed for this' using errcode = '42501', hint = 'two_factor_required';
  end if;
end;
$$;

-- An admin whose session passed two-factor: what every admin tool asks.
create or replace function private.is_admin_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin((select auth.uid())) and private.has_aal2();
$$;

-- The caller's place on a startup's team: 'owner', 'editor' or null.
create or replace function private.startup_role(target_startup_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.startup_members m
  where m.startup_id = target_startup_id and m.user_id = (select auth.uid());
$$;

-- Whether the caller may change startup data at all: two-factor passed, and a
-- verified Stanford email unless they're an invited editor.
create or replace function private.can_write_startups()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_aal2() and (
    private.is_stanford_verified((select auth.uid()))
    or exists (select 1 from public.startup_members m where m.user_id = (select auth.uid()) and m.role = 'editor')
  );
$$;

revoke all on function private.has_aal2(), private.has_authenticator(uuid), private.require_aal2(),
  private.is_admin_aal2(), private.startup_role(uuid), private.can_write_startups()
  from public, anon, authenticated;
grant execute on function private.has_aal2(), private.is_admin_aal2(), private.startup_role(uuid),
  private.can_write_startups() to authenticated;

-- ---------------------------------------------------------------------------
-- Restrictive policies: they narrow the existing ones and can't be widened by
-- a permissive policy added later.
-- ---------------------------------------------------------------------------

-- Startup, team, update and role tables.
do $$
declare
  t text;
begin
  foreach t in array array['startups', 'startup_members', 'startup_invites', 'startup_blocks',
                           'startup_updates', 'startup_roles', 'milestones'] loop
    execute format('create policy "Two-factor to add" on public.%I as restrictive for insert to authenticated with check ((select private.can_write_startups()))', t);
    execute format('create policy "Two-factor to change" on public.%I as restrictive for update to authenticated using ((select private.can_write_startups())) with check ((select private.can_write_startups()))', t);
    -- Removing your own data needs two-factor, not verification.
    execute format('create policy "Two-factor to delete" on public.%I as restrictive for delete to authenticated using ((select private.has_aal2()))', t);
  end loop;
end;
$$;

-- Answers to requests and applications are the team's too.
create policy "Two-factor to change" on public.intro_requests as restrictive for update to authenticated
  using ((select private.can_write_startups())) with check ((select private.can_write_startups()));
create policy "Two-factor to change" on public.role_applications as restrictive for update to authenticated
  using ((select private.can_write_startups())) with check ((select private.can_write_startups()));

-- Logo files.
create policy "Two-factor to add logos" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'startup-logos' or (select private.can_write_startups()));
create policy "Two-factor to change logos" on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'startup-logos' or (select private.can_write_startups()))
  with check (bucket_id <> 'startup-logos' or (select private.can_write_startups()));
create policy "Two-factor to delete logos" on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'startup-logos' or (select private.has_aal2()));

-- Admin tables: reading and writing.
do $$
declare
  t text;
begin
  foreach t in array array['admin_audit_logs', 'event_application_reviews', 'startup_drafts'] loop
    execute format('create policy "Admins with two-factor only" on public.%I as restrictive for all to authenticated using ((select private.is_admin_aal2())) with check ((select private.is_admin_aal2()))', t);
  end loop;
end;
$$;
create policy "Two-factor to add" on public.events as restrictive for insert to authenticated
  with check ((select private.is_admin_aal2()));
create policy "Two-factor to change" on public.events as restrictive for update to authenticated
  using ((select private.is_admin_aal2())) with check ((select private.is_admin_aal2()));
create policy "Two-factor to delete" on public.events as restrictive for delete to authenticated
  using ((select private.is_admin_aal2()));
create policy "Two-factor to change" on public.event_applications as restrictive for update to authenticated
  using ((select private.is_admin_aal2())) with check ((select private.is_admin_aal2()));
create policy "Nobody adds admins here" on public.admins as restrictive for insert to authenticated with check (false);
create policy "Nobody changes admins here" on public.admins as restrictive for update to authenticated using (false) with check (false);
create policy "Nobody removes admins here" on public.admins as restrictive for delete to authenticated using (false);

alter policy "Signed-in users read published events; admins read all" on public.events
  using (published or (select private.is_admin_aal2()));
alter policy "Applicants and admins see event applications" on public.event_applications
  using ((select auth.uid()) = applicant_id or (select private.is_admin_aal2()));
create policy "Admins read investor applications" on public.investor_applications for select to authenticated
  using ((select private.is_admin_aal2()));

-- ---------------------------------------------------------------------------
-- Each persona's actions
-- ---------------------------------------------------------------------------

create policy "Verified students and approved investors only" on public.intro_requests
  as restrictive for insert to authenticated
  with check (case kind
    when 'intro' then (select private.is_approved_investor((select auth.uid())))
    else (select private.is_stanford_verified((select auth.uid()))) end);
create policy "Verified students only" on public.role_applications
  as restrictive for insert to authenticated
  with check ((select private.is_stanford_verified((select auth.uid()))));
create policy "Each persona applies as itself" on public.event_applications
  as restrictive for insert to authenticated
  with check (case as_role
    when 'student' then (select private.is_stanford_verified((select auth.uid())))
    when 'investor' then (select private.is_approved_investor((select auth.uid())))
    -- A startup's own application: an invited editor, or its verified owner.
    else private.startup_role(startup_id) = 'editor'
      or (private.startup_role(startup_id) = 'owner' and (select private.is_stanford_verified((select auth.uid())))) end);

-- A startup is listed only while its owner is Stanford-verified.
create or replace function private.startups_listed_needs_verified_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_stanford_verified(new.created_by) then
    raise exception 'The owner needs a verified Stanford email' using errcode = 'P0001', hint = 'owner_unverified';
  end if;
  return new;
end;
$$;
revoke all on function private.startups_listed_needs_verified_owner() from public, anon, authenticated;

-- Startups whose owner isn't verified come off the site; nothing is deleted.
update public.startups s set listed = false
where s.listed and not private.is_stanford_verified(s.created_by);

create trigger startups_listed_needs_verified_owner
  before insert or update on public.startups
  for each row when (new.listed)
  execute function private.startups_listed_needs_verified_owner();

-- Losing verification unlists the owner's startup.
CREATE OR REPLACE FUNCTION private.on_user_verification_sync_startups()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  uid uuid := coalesce(new.user_id, old.user_id);
  sid uuid;
begin
  if tg_op = 'DELETE' then
    update public.startups set listed = false where created_by = uid and listed;
  end if;
  for sid in select id from public.startups where created_by = uid loop
    perform private.refresh_startup_verification(sid);
  end loop;
  return null;
end;
$function$;

-- ---------------------------------------------------------------------------
-- Security definer functions skip RLS, so each one checks for itself.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.accept_startup_invite(invite_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  inv public.startup_invites%rowtype;
  existing uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform private.require_aal2();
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
$function$;

CREATE OR REPLACE FUNCTION public.claim_startup_draft(claim_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  d public.startup_drafts%rowtype;
  new_id uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform private.require_aal2();
  if not private.is_stanford_verified(me) then
    raise exception 'Verify your Stanford email first' using errcode = '42501', hint = 'not_verified';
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
$function$;

CREATE OR REPLACE FUNCTION public.transfer_startup_ownership(new_owner uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  sid uuid;
  n integer;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform private.require_aal2();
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
  if not private.is_stanford_verified(new_owner) then
    raise exception 'The new owner needs a verified Stanford email' using errcode = 'P0001', hint = 'owner_unverified';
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
$function$;

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- With an authenticator set up, a password alone isn't enough.
  if private.has_authenticator(me) then
    perform private.require_aal2();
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
$function$;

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
  -- With an authenticator set up, a password alone isn't enough.
  if private.has_authenticator(me) then
    perform private.require_aal2();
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
  -- With an authenticator set up, a password alone isn't enough.
  if private.has_authenticator(me) then
    perform private.require_aal2();
  end if;
  delete from public.secondary_emails where user_id = me;
  delete from private.secondary_email_tokens where user_id = me;
  -- A confirmed Stanford sign-in or Google email still verifies the account.
  perform private.sync_user_stanford_verification(me);
end;
$$;

CREATE OR REPLACE FUNCTION public.admin_record(action text, target_kind text DEFAULT NULL::text, target_id uuid DEFAULT NULL::uuid, details jsonb DEFAULT '{}'::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
begin
  if not private.is_admin_aal2() then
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
$function$;

CREATE OR REPLACE FUNCTION public.admin_event_applications(target_event_id uuid)
RETURNS TABLE(application_id uuid, applicant_id uuid, email text, as_role text, status text, applicant_snapshot jsonb, answers jsonb, created_at timestamp with time zone, review_count integer, average_score numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
#variable_conflict use_column
begin
  if not private.is_admin_aal2() then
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
$function$;

CREATE OR REPLACE FUNCTION public.admin_report_queue(include_closed boolean DEFAULT false)
RETURNS TABLE(report_id uuid, target_kind text, reason text, note text, status text, created_at timestamp with time zone, startup_id uuid, startup_name text, startup_slug text, startup_listed boolean, startup_hidden boolean, update_id uuid, update_title text, update_body text, update_hidden boolean, intro_request_id uuid, intro_kind text, intro_note text, same_target_reports integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
#variable_conflict use_column
begin
  if not private.is_admin_aal2() then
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
$function$;

CREATE OR REPLACE FUNCTION public.admin_moderate(target_report_id uuid, decision text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  r public.reports%rowtype;
begin
  if not private.is_admin_aal2() then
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
$function$;

-- Founders see that an investor was approved.
CREATE OR REPLACE FUNCTION private.intro_requests_prepare()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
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
      'approved', private.is_approved_investor(me),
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
$function$;

-- ---------------------------------------------------------------------------
-- Admin tools
-- ---------------------------------------------------------------------------

create or replace function public.admin_investor_queue(include_decided boolean default false)
returns table (application_id uuid, applicant_id uuid, email text, display_name text, stanford_verified boolean,
  attempt smallint, firm_name text, title text, investor_type text, linkedin_url text, website text,
  status text, reason text, created_at timestamptz, decided_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_admin_aal2() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  insert into public.admin_audit_logs (actor_id, action, target_kind, details)
  values (auth.uid(), 'read investor applications', 'investor_applications',
          jsonb_build_object('include_decided', coalesce(include_decided, false)));
  return query
  select a.id, a.user_id, u.email::text, p.display_name, private.is_stanford_verified(a.user_id),
         a.attempt, a.firm_name, a.title, a.investor_type, a.linkedin_url, a.website,
         a.status, a.reason, a.created_at, a.decided_at
  from public.investor_applications a
  join auth.users u on u.id = a.user_id
  join public.profiles p on p.id = a.user_id
  where coalesce(include_decided, false) or a.status = 'pending'
  order by (a.status = 'pending') desc, coalesce(a.decided_at, a.created_at) desc
  limit 500;
end;
$$;

create or replace function public.admin_decide_investor(target_application_id uuid, decision text, decline_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  a public.investor_applications%rowtype;
  why text := nullif(btrim(coalesce(decline_reason, '')), '');
begin
  if not private.is_admin_aal2() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if decision is null or decision not in ('approve', 'decline') then
    raise exception 'Invalid decision' using errcode = 'P0001', hint = 'invalid_decision';
  end if;
  if why is not null and char_length(why) > 500 then
    raise exception 'Reason is too long' using errcode = 'P0001', hint = 'reason_too_long';
  end if;
  select * into a from public.investor_applications where id = target_application_id for update;
  if not found then
    raise exception 'Application not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  if a.status <> 'pending' then
    raise exception 'This application was already decided' using errcode = 'P0001', hint = 'already_decided';
  end if;

  update public.investor_applications
  set status = case decision when 'approve' then 'approved' else 'declined' end,
      reason = case decision when 'decline' then why end,
      decided_at = now(),
      decided_by = me
  where id = a.id;

  if decision = 'approve' then
    -- The reviewed details become the investor's profile, and Investor joins
    -- the personas they can switch to.
    if a.investor_type is not null then
      insert into public.investor_profiles (user_id, firm_name, title, investor_type, linkedin_url, firm_website)
      values (a.user_id, a.firm_name, a.title, a.investor_type, a.linkedin_url, a.website)
      on conflict (user_id) do update
        set firm_name = excluded.firm_name, title = excluded.title, investor_type = excluded.investor_type,
            linkedin_url = excluded.linkedin_url, firm_website = excluded.firm_website;
    end if;
    update public.profiles set roles = array_append(coalesce(roles, '{}'), 'investor')
    where id = a.user_id and not ('investor' = any (coalesce(roles, '{}')));
  end if;

  insert into public.notifications (user_id, kind)
  values (a.user_id, case decision when 'approve' then 'investor_approved' else 'investor_declined' end);
  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id, details)
  values (me, decision || ' investor', 'investor_applications', a.id,
          jsonb_build_object('user_id', a.user_id, 'attempt', a.attempt));
end;
$$;

-- One account by its exact sign-in email, for support.
create or replace function public.admin_find_account(address text)
returns table (user_id uuid, email text, display_name text, joined_at timestamptz, last_sign_in_at timestamptz,
  stanford_verified boolean, investor_status text, startup_name text, startup_role text, is_admin boolean, authenticators integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  found_id uuid;
begin
  if not private.is_admin_aal2() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select u.id into found_id from auth.users u where lower(u.email) = lower(btrim(coalesce(address, ''))) limit 1;
  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id)
  values (auth.uid(), 'look up account', 'accounts', found_id);
  return query
  select u.id, u.email::text, p.display_name, u.created_at, u.last_sign_in_at,
         private.is_stanford_verified(u.id),
         (select a.status from public.investor_applications a where a.user_id = u.id order by a.attempt desc limit 1),
         s.name, m.role, private.is_admin(u.id),
         (select count(*)::integer from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified')
  from auth.users u
  join public.profiles p on p.id = u.id
  left join public.startup_members m on m.user_id = u.id
  left join public.startups s on s.id = m.startup_id
  where u.id = found_id;
end;
$$;

-- For someone who lost every authenticator, once an admin has confirmed who
-- they are: removes their authenticators and signs them out everywhere.
create or replace function public.admin_reset_two_factor(target_user_id uuid, confirmed_by text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  how text := btrim(coalesce(confirmed_by, ''));
  removed integer;
begin
  if not private.is_admin_aal2() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if target_user_id = me then
    raise exception 'Manage your own authenticators in Settings' using errcode = 'P0001', hint = 'own_account';
  end if;
  if char_length(how) not between 5 and 300 then
    raise exception 'Say how you confirmed who they are' using errcode = 'P0001', hint = 'confirmation_missing';
  end if;
  if not exists (select 1 from public.profiles p where p.id = target_user_id) then
    raise exception 'Account not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  delete from auth.mfa_factors f where f.user_id = target_user_id;
  get diagnostics removed = row_count;
  delete from auth.sessions s where s.user_id = target_user_id;
  insert into public.notifications (user_id, kind) values (target_user_id, 'two_factor_reset');
  insert into public.admin_audit_logs (actor_id, action, target_kind, target_id, details)
  values (me, 'reset two-factor', 'accounts', target_user_id,
          jsonb_build_object('authenticators', removed, 'confirmed_by', how));
  return removed;
end;
$$;

-- Everything the app needs to know about the signed-in account, in one read.
create or replace function public.my_access()
returns table (role text, roles text[], display_name text, verification_method text, investor_status text,
  investor_reason text, investor_attempt smallint, investor_decided_at timestamptz,
  startup_id uuid, startup_role text, is_admin boolean, authenticators integer, two_factor boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.role, p.roles, p.display_name, v.method, a.status, a.reason, a.attempt, a.decided_at,
         m.startup_id, m.role, private.is_admin(p.id),
         (select count(*)::integer from auth.mfa_factors f where f.user_id = p.id and f.status = 'verified'),
         private.has_aal2()
  from public.profiles p
  left join public.user_verifications v on v.user_id = p.id
  left join public.startup_members m on m.user_id = p.id
  left join lateral (
    select x.* from public.investor_applications x where x.user_id = p.id order by x.attempt desc limit 1
  ) a on true
  where p.id = (select auth.uid());
$$;

revoke all on function public.admin_investor_queue(boolean), public.admin_decide_investor(uuid, text, text),
  public.admin_find_account(text), public.admin_reset_two_factor(uuid, text), public.my_access()
  from public, anon, authenticated;
grant execute on function public.admin_investor_queue(boolean), public.admin_decide_investor(uuid, text, text),
  public.admin_find_account(text), public.admin_reset_two_factor(uuid, text), public.my_access()
  to authenticated;
