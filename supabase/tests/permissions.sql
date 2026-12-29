-- Who can do what, for every kind of user, at aal1 and aal2
-- (docs/permissions.md is the model this checks).

select pg_temp.person('member', 'member@t.example.com');
select pg_temp.person('student', 'student@stanford.edu', '{"role":"student"}');
select pg_temp.person('unverified', 'unverified@t.example.com', '{"role":"student"}');
select pg_temp.person('owner', 'owner@cs.stanford.edu', '{"role":"founder"}');
select pg_temp.person('editor', 'editor@t.example.com');
select pg_temp.person('oldowner', 'oldowner@stanford.edu', '{"role":"founder"}');
select pg_temp.person('pending', 'pending@t.example.com', '{"role":"investor"}');
select pg_temp.person('approved', 'approved@t.example.com', '{"role":"investor"}');
select pg_temp.person('declined', 'declined@t.example.com', '{"role":"investor"}');
select pg_temp.person('admin', 'admin@t.example.com');
insert into public.admins (user_id) values (pg_temp.id('admin'));

-- Fixtures. Everyone claims every role on their profile: it must not matter.
update public.profiles set roles = '{student,founder,investor}' where id in (select id from pg_temp.people);
insert into public.student_profiles (user_id, stanford_affiliation, visibility)
select id, 'masters', 'verified_founders' from pg_temp.people where key in ('student', 'unverified', 'member', 'approved');
insert into public.founder_profiles (user_id, stanford_affiliation, founder_role)
select id, 'ms', 'founder' from pg_temp.people where key in ('owner', 'oldowner');
insert into public.investor_profiles (user_id, investor_type) select id, 'vc' from pg_temp.people where key = 'member';

create temp table ids (key text primary key, id uuid not null);
create function pg_temp.x(k text) returns uuid language sql stable as $$ select id from pg_temp.ids where key = k $$;

with s as (insert into public.startups (created_by, name, one_liner, stage, sectors, listed) values (pg_temp.id('owner'), 'Perm One', 'One', 'idea', '{ai}', true) returning id) insert into ids select 's1', id from s;
with s as (insert into public.startups (created_by, name, one_liner, stage, sectors, listed) values (pg_temp.id('oldowner'), 'Perm Two', 'Two', 'idea', '{ai}', true) returning id) insert into ids select 's2', id from s;
insert into public.startup_members (startup_id, user_id, role) values (pg_temp.x('s1'), pg_temp.id('editor'), 'editor');
with s as (insert into public.startup_updates (startup_id, author_id, title, body) values (pg_temp.x('s1'), pg_temp.id('owner'), 'T', 'B') returning id) insert into ids select 'update', id from s;
with s as (insert into public.startup_roles (startup_id, title, type) values (pg_temp.x('s1'), 'Engineer', 'intern') returning id) insert into ids select 'role', id from s;
with s as (insert into public.startup_invites (startup_id, created_by, token_hash) values (pg_temp.x('s1'), pg_temp.id('owner'), encode(sha256(convert_to(repeat('a', 40), 'UTF8')), 'hex')) returning id) insert into ids select 'invite', id from s;
insert into public.startup_blocks (startup_id, blocked_user_id) values (pg_temp.x('s1'), pg_temp.id('declined'));
with s as (insert into public.events (title, kind, starts_at, eligible_roles, applications_open, published) values ('E', 'panel', now() + interval '9 days', '{student,founder,investor}', true, true) returning id) insert into ids select 'event', id from s;
with s as (insert into public.startup_drafts (name, one_liner, claim_token_hash, claim_expires_at) values ('Draft', 'One line', encode(sha256(convert_to(repeat('b', 40), 'UTF8')), 'hex'), now() + interval '9 days') returning id) insert into ids select 'draft', id from s;

-- An owner who lost their verification: the startup must come off the site.
update auth.users set email = 'oldowner@t.example.com' where id = pg_temp.id('oldowner');
select pg_temp.pass('losing verification unlists the startup', (select not listed from public.startups where id = pg_temp.x('s2')));
select pg_temp.pass('losing verification clears the badge', (select not owner_verified from public.startup_verifications where startup_id = pg_temp.x('s2')));

-- Investor applications, in each state.
do $$ declare k text; got text; begin
  foreach k in array array['pending', 'approved', 'declined'] loop
    got := pg_temp.act(k, 'aal1', $q$insert into public.investor_applications (firm_name, title, investor_type, linkedin_url, website) values ('Firm', 'Partner', 'vc', 'https://www.linkedin.com/in/x', 'https://firm.example.com')$q$);
    perform pg_temp.pass(k || ' can apply', got = 'ok 1', got);
  end loop;
end $$;
insert into ids select 'app-' || p.key, a.id from public.investor_applications a join pg_temp.people p on p.id = a.user_id where p.key in ('pending', 'approved', 'declined');
select pg_temp.can('approve an investor', 'admin', 'aal2', format('select public.admin_decide_investor(%L, ''approve'')', pg_temp.x('app-approved')), true, true);
select pg_temp.can('decline an investor', 'admin', 'aal2', format('select public.admin_decide_investor(%L, ''decline'', ''Not a fit yet'')', pg_temp.x('app-declined')), true, true);

-- One request, one application and one event application to act on.
select pg_temp.can('send an intro request', 'approved', 'aal1', format('insert into public.intro_requests (startup_id, kind) values (%L, ''intro'')', pg_temp.x('s1')), true, true);
insert into ids select 'intro', id from public.intro_requests where requester_id = pg_temp.id('approved');
select pg_temp.pass('the request says Approved investor', (select requester_snapshot ->> 'approved' = 'true' from public.intro_requests where id = pg_temp.x('intro')));
select pg_temp.can('apply to a role', 'student', 'aal1', format('insert into public.role_applications (role_id) values (%L)', pg_temp.x('role')), true, true);
insert into ids select 'application', id from public.role_applications where applicant_id = pg_temp.id('student');
select pg_temp.can('apply to an event', 'student', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{}'')', pg_temp.x('event')), true, true);
insert into ids select 'event-application', id from public.event_applications where applicant_id = pg_temp.id('student');
insert into public.event_application_reviews (application_id, reviewer_id, score) values (pg_temp.x('event-application'), pg_temp.id('admin'), 3);
select pg_temp.can('report a startup', 'member', 'aal1', format('insert into public.reports (target_kind, startup_id, reason) values (''startup'', %L, ''spam'')', pg_temp.x('s1')), true, true);
insert into ids select 'report', id from public.reports where reporter_id = pg_temp.id('member');
insert into storage.objects (bucket_id, name) values ('startup-logos', pg_temp.x('s1') || '/logo-0123456789abcdef.png');
select set_config('storage.allow_delete_query', 'true', true);

-- ---------------------------------------------------------------------------
-- Every protected write, for everyone, at aal1 and aal2. Only the people named
-- can do it, and only at aal2.
-- ---------------------------------------------------------------------------
create temp table writes (name text, allowed text[], stmt text);
insert into writes values
  ('add a startup', '{student}', $q$insert into public.startups (name, one_liner, stage, sectors) values ('New', 'N', 'idea', '{ai}')$q$),
  ('edit a startup', '{owner,editor}', format('update public.startups set one_liner = ''x'' where id = %L', pg_temp.x('s1'))),
  ('list a startup', '{owner,editor}', format('update public.startups set listed = true where id = %L', pg_temp.x('s1'))),
  ('edit an unverified owner''s startup', '{}', format('update public.startups set one_liner = ''x'' where id = %L', pg_temp.x('s2'))),
  ('list an unverified owner''s startup', '{}', format('update public.startups set listed = true where id = %L', pg_temp.x('s2'))),
  ('delete a startup', '{owner}', format('delete from public.startups where id = %L', pg_temp.x('s1'))),
  ('delete your own unlisted startup', '{oldowner}', format('delete from public.startups where id = %L', pg_temp.x('s2'))),
  ('post an update', '{owner,editor}', format('insert into public.startup_updates (startup_id, title, body) values (%L, ''T'', ''B'')', pg_temp.x('s1'))),
  ('edit an update', '{owner,editor}', format('update public.startup_updates set title = ''x'' where id = %L', pg_temp.x('update'))),
  ('delete an update', '{owner,editor}', format('delete from public.startup_updates where id = %L', pg_temp.x('update'))),
  ('add a role', '{owner,editor}', format('insert into public.startup_roles (startup_id, title, type) values (%L, ''R'', ''intern'')', pg_temp.x('s1'))),
  ('edit a role', '{owner,editor}', format('update public.startup_roles set title = ''x'' where id = %L', pg_temp.x('role'))),
  ('delete a role', '{owner,editor}', format('delete from public.startup_roles where id = %L', pg_temp.x('role'))),
  ('invite an editor', '{owner}', format('insert into public.startup_invites (startup_id, token_hash) values (%L, %L)', pg_temp.x('s1'), repeat('c', 64))),
  ('revoke an invite', '{owner}', format('update public.startup_invites set revoked_at = now() where id = %L', pg_temp.x('invite'))),
  ('remove an editor', '{owner,editor}', format('delete from public.startup_members where user_id = %L', pg_temp.id('editor'))),
  ('block someone', '{owner,editor}', format('insert into public.startup_blocks (startup_id, blocked_user_id) values (%L, %L)', pg_temp.x('s1'), pg_temp.id('pending'))),
  ('unblock someone', '{owner,editor}', format('delete from public.startup_blocks where blocked_user_id = %L', pg_temp.id('declined'))),
  ('add a milestone', '{owner}', format('insert into public.milestones (startup_id, title, happened_on, kind) values (%L, ''M'', date_trunc(''month'', current_date)::date, ''launched'')', pg_temp.x('s1'))),
  ('answer an intro request', '{owner,editor}', format('update public.intro_requests set status = ''accepted'' where id = %L', pg_temp.x('intro'))),
  ('change an application''s status', '{owner,editor}', format('update public.role_applications set status = ''reviewing'' where id = %L', pg_temp.x('application'))),
  ('upload a logo', '{owner,editor}', format('insert into storage.objects (bucket_id, name) values (''startup-logos'', %L)', pg_temp.x('s1') || '/logo-fedcba9876543210.png')),
  ('delete a logo', '{owner,editor}', format('delete from storage.objects where bucket_id = ''startup-logos'' and name = %L', pg_temp.x('s1') || '/logo-0123456789abcdef.png')),
  -- (For the team itself the link just answers with their startup.)
  ('join a team by invite', '{member,student,unverified,pending,approved,declined,admin,owner,editor}', format('select public.accept_startup_invite(%L)', repeat('a', 40))),
  ('claim a draft', '{student}', format('select public.claim_startup_draft(%L)', repeat('b', 40))),
  ('add an event', '{admin}', $q$insert into public.events (title, kind, starts_at, eligible_roles) values ('E2', 'panel', now(), '{student}')$q$),
  ('edit an event', '{admin}', format('update public.events set title = ''x'' where id = %L', pg_temp.x('event'))),
  ('delete an event', '{admin}', format('delete from public.events where id = %L', pg_temp.x('event'))),
  ('decide an event application', '{admin}', format('update public.event_applications set status = ''accepted'' where id = %L', pg_temp.x('event-application'))),
  ('edit a review', '{admin}', format('update public.event_application_reviews set score = 4 where application_id = %L', pg_temp.x('event-application'))),
  ('delete a review', '{admin}', format('delete from public.event_application_reviews where application_id = %L', pg_temp.x('event-application'))),
  ('add a draft', '{admin}', $q$insert into public.startup_drafts (name, one_liner) values ('D2', 'One line')$q$),
  ('edit a draft', '{admin}', format('update public.startup_drafts set name = ''x'' where id = %L', pg_temp.x('draft'))),
  ('delete a draft', '{admin}', format('delete from public.startup_drafts where id = %L', pg_temp.x('draft'))),
  ('record an admin view', '{admin}', $q$select public.admin_record('test')$q$),
  ('read event applications with emails', '{admin}', format('select * from public.admin_event_applications(%L)', pg_temp.x('event'))),
  ('read the report queue', '{admin}', 'select * from public.admin_report_queue()'),
  ('moderate', '{admin}', format('select public.admin_moderate(%L, ''hide_startup'')', pg_temp.x('report'))),
  ('read the investor queue', '{admin}', 'select * from public.admin_investor_queue()'),
  ('approve an investor', '{admin}', format('select public.admin_decide_investor(%L, ''approve'')', pg_temp.x('app-pending'))),
  ('look up an account', '{admin}', $q$select * from public.admin_find_account('member@t.example.com')$q$),
  ('reset someone''s two-factor', '{admin}', format('select public.admin_reset_two_factor(%L, ''Video call'')', pg_temp.id('member'))),
  ('read the audit log', '{admin}', 'select id from public.admin_audit_logs'),
  ('read drafts', '{admin}', 'select id from public.startup_drafts'),
  ('read reviews', '{admin}', 'select application_id from public.event_application_reviews'),
  ('make an admin', '{}', format('insert into public.admins (user_id) values (%L)', pg_temp.id('member'))),
  ('remove an admin', '{}', 'delete from public.admins'),
  ('verify yourself', '{}', format('insert into public.user_verifications (user_id, method, mailbox) values (%L, ''stanford_email'', ''z@stanford.edu'')', pg_temp.id('member'))),
  ('decide your own investor application', '{}', 'update public.investor_applications set status = ''approved''');

do $$ declare w record; p record; level text; begin
  for w in select * from writes loop
    perform pg_temp.can(w.name, null, null, w.stmt, false);
    for p in select key from pg_temp.people order by key loop
      foreach level in array array['aal1', 'aal2'] loop
        perform pg_temp.can(w.name, p.key, level, w.stmt, level = 'aal2' and p.key = any (w.allowed));
      end loop;
    end loop;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- What needs a persona but not two-factor.
-- ---------------------------------------------------------------------------
create temp table asks (name text, allowed text[], stmt text);
insert into asks values
  ('follow a startup', '{member,student,unverified,owner,editor,oldowner,pending,approved,declined,admin}', format('insert into public.follows (startup_id) values (%L)', pg_temp.x('s1'))),
  ('read listed startups', '{member,student,unverified,owner,editor,oldowner,pending,approved,declined,admin}', format('select id from public.startups where id = %L', pg_temp.x('s1'))),
  ('read updates', '{member,student,unverified,owner,editor,oldowner,pending,approved,declined,admin}', format('select id from public.startup_updates where id = %L', pg_temp.x('update'))),
  ('see an unverified owner''s startup', '{oldowner}', format('select id from public.startups where id = %L', pg_temp.x('s2'))),
  ('request an intro', '{}', format('insert into public.intro_requests (startup_id, kind) values (%L, ''intro'')', pg_temp.x('s1'))),
  ('see another student''s profile', '{owner,student}', format('select user_id from public.discoverable_student_profiles where user_id = %L', pg_temp.id('student'))),
  ('apply to an event as an investor', '{approved}', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''investor'', ''{}'')', pg_temp.x('event'))),
  ('apply to an event as a founder', '{owner}', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''founder'', ''{}'')', pg_temp.x('event')));
do $$ declare w record; p record; level text; begin
  for w in select * from asks loop
    for p in select key from pg_temp.people order by key loop
      foreach level in array array['aal1', 'aal2'] loop
        perform pg_temp.can(w.name, p.key, level, w.stmt, p.key = any (w.allowed));
      end loop;
    end loop;
  end loop;
end $$;
select pg_temp.can('read listed startups', null, null, format('select id from public.startups where id = %L', pg_temp.x('s1')), true);
select pg_temp.can('see an unlisted startup', null, null, format('select id from public.startups where id = %L', pg_temp.x('s2')), false);
select pg_temp.can('follow a startup', null, null, format('insert into public.follows (startup_id) values (%L)', pg_temp.x('s1')), false);
select pg_temp.pass('an unverified student isn''t shown to founders', not exists (select 1 from public.discoverable_student_profiles where user_id = pg_temp.id('unverified')));

-- An editor can work on an unverified owner's startup, but nobody can list it.
select pg_temp.person('helper', 'helper@t.example.com');
insert into public.startup_members (startup_id, user_id, role) values (pg_temp.x('s2'), pg_temp.id('helper'), 'editor');
select pg_temp.can('edit an unverified owner''s startup', 'helper', 'aal2', format('update public.startups set one_liner = ''x'' where id = %L', pg_temp.x('s2')), true);
select pg_temp.refused('an editor can''t list it either', 'helper', 'aal2', format('update public.startups set listed = true where id = %L', pg_temp.x('s2')), 'owner_unverified');
delete from auth.users where id = pg_temp.id('helper');
delete from pg_temp.people where key = 'helper';

-- Fresh people for the actions already used above.
delete from public.intro_requests; delete from public.role_applications; delete from public.event_applications where as_role = 'student';
do $$ declare p record; level text; begin
  for p in select key from pg_temp.people order by key loop
    foreach level in array array['aal1', 'aal2'] loop
      perform pg_temp.can('request an intro', p.key, level, format('insert into public.intro_requests (startup_id, kind) values (%L, ''intro'')', pg_temp.x('s1')), p.key = 'approved');
      perform pg_temp.can('send interest', p.key, level, format('insert into public.intro_requests (startup_id, kind, interest) values (%L, ''interest'', ''role'')', pg_temp.x('s1')), p.key = 'student');
      perform pg_temp.can('apply to a role', p.key, level, format('insert into public.role_applications (role_id) values (%L)', pg_temp.x('role')), p.key = 'student');
      perform pg_temp.can('apply to an event as a student', p.key, level, format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{}'')', pg_temp.x('event')), p.key = 'student');
    end loop;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Investor applications: the rules around applying again and editing.
-- ---------------------------------------------------------------------------
create function pg_temp.apply_again() returns text language sql immutable as $$ select $q$insert into public.investor_applications (firm_name, title, investor_type, linkedin_url, website) values ('Firm', 'Partner', 'vc', 'https://www.linkedin.com/in/x', 'https://firm.example.com')$q$ $$;
select pg_temp.refused('pending: can''t apply twice', 'pending', 'aal1', pg_temp.apply_again(), 'already_pending');
select pg_temp.refused('approved: can''t apply again', 'approved', 'aal1', pg_temp.apply_again(), 'already_approved');
select pg_temp.refused('declined: not before 30 days', 'declined', 'aal1', pg_temp.apply_again(), 'too_soon');
select pg_temp.refused('member: every field is needed', 'member', 'aal1', $q$insert into public.investor_applications (firm_name, title, investor_type, linkedin_url) values ('F', 'T', 'vc', 'https://www.linkedin.com/in/x')$q$, 'missing_fields');
select pg_temp.can('an angel needs no website', 'member', 'aal1', $q$insert into public.investor_applications (firm_name, title, investor_type, linkedin_url) values ('F', 'T', 'angel', 'https://www.linkedin.com/in/x')$q$, true);
select pg_temp.can('apply as someone else', 'member', 'aal1', format('insert into public.investor_applications (user_id, firm_name) values (%L, ''F'')', pg_temp.id('student')), false);
select pg_temp.can('see someone else''s application', 'member', 'aal2', 'select id from public.investor_applications', false);
select pg_temp.can('see who decided', 'declined', 'aal2', 'select decided_by from public.investor_applications', false);
select pg_temp.can('see your own reason', 'declined', 'aal1', 'select reason from public.investor_applications where reason = ''Not a fit yet''', true);
update public.investor_applications set decided_at = now() - interval '31 days' where id = pg_temp.x('app-declined');
select pg_temp.can('declined: can apply after 30 days', 'declined', 'aal1', pg_temp.apply_again(), true, true);
select pg_temp.pass('the second application is attempt 2 and pending', exists (select 1 from public.investor_applications where user_id = pg_temp.id('declined') and attempt = 2 and status = 'pending'));
update public.investor_applications set status = 'declined', decided_at = now() - interval '90 days' where user_id = pg_temp.id('declined') and attempt = 2;
select pg_temp.refused('declined twice: no third application', 'declined', 'aal1', pg_temp.apply_again(), 'no_attempts_left');
select pg_temp.refused('reviewed details stay as reviewed', 'approved', 'aal1', $q$update public.investor_profiles set firm_name = 'Famous Capital'$q$, 'reviewed_details');
select pg_temp.can('other investor details stay editable', 'approved', 'aal1', $q$update public.investor_profiles set stage_focus = '{seed}'$q$, true);
select pg_temp.pass('approval and decline notify the person', (select count(*) = 2 from public.notifications where (user_id, kind) in ((pg_temp.id('approved'), 'investor_approved'), (pg_temp.id('declined'), 'investor_declined'))));
select pg_temp.pass('decisions are in the audit log', (select count(*) >= 2 from public.admin_audit_logs where actor_id = pg_temp.id('admin') and action in ('approve investor', 'decline investor')));
select pg_temp.refused('a decision is final', 'admin', 'aal2', format('select public.admin_decide_investor(%L, ''decline'')', pg_temp.x('app-approved')), 'already_decided');

-- ---------------------------------------------------------------------------
-- Two-factor.
-- ---------------------------------------------------------------------------
select pg_temp.refused('an invite asks for two-factor', 'member', 'aal1', format('select public.accept_startup_invite(%L)', repeat('a', 40)), 'two_factor_required');
select pg_temp.refused('a claim asks for verification', 'member', 'aal2', format('select public.claim_startup_draft(%L)', repeat('b', 40)), 'not_verified');
select pg_temp.refused('deleting an account with an authenticator needs it', 'member', 'aal1', 'select public.delete_own_account()', 'two_factor_required');
select pg_temp.refused('dropping the Stanford email with an authenticator needs it', 'student', 'aal1', 'select public.remove_secondary_email()', 'two_factor_required');
select pg_temp.can('delete your own account', 'member', 'aal2', 'select public.delete_own_account()', true);
select pg_temp.refused('ownership only goes to a verified editor', 'owner', 'aal2', format('select public.transfer_startup_ownership(%L)', pg_temp.id('editor')), 'owner_unverified');
select pg_temp.refused('ownership needs two-factor', 'owner', 'aal1', format('select public.transfer_startup_ownership(%L)', pg_temp.id('editor')), 'two_factor_required');
select pg_temp.refused('admins reset their own in Settings', 'admin', 'aal2', format('select public.admin_reset_two_factor(%L, ''Video call'')', pg_temp.id('admin')), 'own_account');
select pg_temp.refused('a reset says how they were confirmed', 'admin', 'aal2', format('select public.admin_reset_two_factor(%L, '''')', pg_temp.id('owner')), 'confirmation_missing');
select pg_temp.can('reset the owner', 'admin', 'aal2', format('select public.admin_reset_two_factor(%L, ''Video call, student ID'')', pg_temp.id('owner')), true, true);
select pg_temp.pass('a reset removes authenticators and sessions', not exists (select 1 from auth.mfa_factors where user_id = pg_temp.id('owner')) and not exists (select 1 from auth.sessions where user_id = pg_temp.id('owner')));
select pg_temp.can('an old aal2 token after a reset: edit a startup', 'owner', 'aal2', format('update public.startups set one_liner = ''x'' where id = %L', pg_temp.x('s1')), false);
select pg_temp.pass('a reset is in the audit log, with how', exists (select 1 from public.admin_audit_logs where action = 'reset two-factor' and target_id = pg_temp.id('owner') and details ->> 'confirmed_by' = 'Video call, student ID'));
select pg_temp.pass('a reset tells the person', exists (select 1 from public.notifications where user_id = pg_temp.id('owner') and kind = 'two_factor_reset'));

-- my_access(): what the app reads.
select pg_temp.can('my_access: the editor', 'editor', 'aal2', $q$select 1 from public.my_access() where startup_role = 'editor' and two_factor and authenticators = 1 and verification_method is null and not is_admin$q$, true);
select pg_temp.can('my_access: aal1', 'admin', 'aal1', $q$select 1 from public.my_access() where is_admin and not two_factor$q$, true);
select pg_temp.can('my_access: signed out', null, null, 'select 1 from public.my_access()', false);
