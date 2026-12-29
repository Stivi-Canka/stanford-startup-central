-- Milestone 6 regression: events, reviews, drafts, moderation and the audit log.

select pg_temp.person('admin', 'admin@t.example.com');
select pg_temp.person('admin2', 'admin2@t.example.com');
insert into public.admins (user_id) values (pg_temp.id('admin')), (pg_temp.id('admin2'));
select pg_temp.person('founder', 'f@stanford.edu');
select pg_temp.person('ed', 'ed@stanford.edu');
select pg_temp.person('stu', 'stu@stanford.edu');
select pg_temp.person('claimer', 'c@stanford.edu');
insert into public.founder_profiles (user_id, stanford_affiliation, founder_role) select id, 'ms', 'founder' from pg_temp.people where key in ('founder', 'ed');
insert into public.student_profiles (user_id, stanford_affiliation, linkedin_url) values (pg_temp.id('stu'), 'masters', 'https://www.linkedin.com/in/s');

create temp table ids (key text primary key, id uuid not null);
create function pg_temp.x(k text) returns uuid language sql stable as $$ select id from pg_temp.ids where key = k $$;
with s as (insert into public.startups (created_by, name, one_liner, stage, sectors, listed) values (pg_temp.id('founder'), 'M6 Co', 'One', 'idea', '{ai}', true) returning id) insert into ids select 's', id from s;
insert into public.startup_members (startup_id, user_id, role) values (pg_temp.x('s'), pg_temp.id('ed'), 'editor');
with s as (insert into public.startup_updates (startup_id, author_id, title, body) values (pg_temp.x('s'), pg_temp.id('founder'), 'T', 'B') returning id) insert into ids select 'update', id from s;

-- Events.
select pg_temp.can('create an event', 'admin', 'aal2', $q$insert into public.events (title, kind, starts_at, eligible_roles, questions) values ('Demo', 'demo_day', now() + interval '9 days', '{student,founder}', '[{"id":"why","label":"Why?","required":true}]')$q$, true, true);
insert into ids select 'event', id from public.events where title = 'Demo';
select pg_temp.can('an unpublished event is hidden', 'stu', 'aal1', format('select id from public.events where id = %L', pg_temp.x('event')), false);
select pg_temp.can('and hidden from visitors', null, null, format('select id from public.events where id = %L', pg_temp.x('event')), false);
select pg_temp.refused('a draft event takes no applications', 'stu', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{"why":"x"}'')', pg_temp.x('event')), 'closed');
update public.events set published = true, applications_open = true where id = pg_temp.x('event');
select pg_temp.can('a published one is public', null, null, format('select id from public.events where id = %L', pg_temp.x('event')), true);
select pg_temp.can('more than ten questions', 'admin', 'aal2', format('update public.events set questions = (select jsonb_agg(jsonb_build_object(''id'', ''q'' || g, ''label'', ''Q'')) from generate_series(1, 11) g) where id = %L', pg_temp.x('event')), false);
select pg_temp.refused('required answers', 'stu', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{}'')', pg_temp.x('event')), 'missing_answers');
select pg_temp.refused('unknown answers', 'stu', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{"why":"x","zz":"y"}'')', pg_temp.x('event')), 'invalid_answers');
select pg_temp.refused('roles the event is open to', 'stu', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''investor'', ''{"why":"x"}'')', pg_temp.x('event')), 'not_eligible');
select pg_temp.can('a student applies without LinkedIn', 'stu', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{"why":"x"}'')', pg_temp.x('event')), true, true);
select pg_temp.pass('LinkedIn only with consent', (select not (applicant_snapshot -> 'student' ? 'linkedin_url') from public.event_applications where applicant_id = pg_temp.id('stu')));
select pg_temp.can('one application each', 'stu', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''student'', ''{"why":"x"}'')', pg_temp.x('event')), false);
select pg_temp.can('a startup applies', 'founder', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''founder'', ''{"why":"x"}'')', pg_temp.x('event')), true, true);
insert into ids select 'ea', id from public.event_applications where applicant_id = pg_temp.id('founder');
select pg_temp.refused('once per startup', 'ed', 'aal1', format('insert into public.event_applications (event_id, as_role, answers) values (%L, ''founder'', ''{"why":"x"}'')', pg_temp.x('event')), 'already_applied_for_startup');
select pg_temp.can('teammates read its status', 'ed', 'aal1', 'select 1 from public.startup_event_applications()', true);
select pg_temp.can('others don''t', 'stu', 'aal1', 'select 1 from public.startup_event_applications()', false);
select pg_temp.can('accept the startup', 'admin', 'aal2', format('update public.event_applications set status = ''accepted'' where id = %L', pg_temp.x('ea')), true, true);
select pg_temp.pass('the applicant and the teammate are told', (select count(*) = 2 from public.notifications where kind = 'event_status' and event_application_id = pg_temp.x('ea')));
select pg_temp.can('the applicant sees reviews', 'founder', 'aal2', 'select 1 from public.event_application_reviews', false);

-- Reviews: one per admin, their own only.
select pg_temp.can('review', 'admin', 'aal2', format('insert into public.event_application_reviews (application_id, score, note) values (%L, 4, ''Good'')', pg_temp.x('ea')), true, true);
select pg_temp.can('review twice', 'admin', 'aal2', format('insert into public.event_application_reviews (application_id, score) values (%L, 5)', pg_temp.x('ea')), false);
select pg_temp.can('edit another admin''s review', 'admin2', 'aal2', 'update public.event_application_reviews set score = 1', false);
select pg_temp.can('the export has the average', 'admin2', 'aal2', format('select 1 from public.admin_event_applications(%L) where average_score = 4 and email = ''f@stanford.edu''', pg_temp.x('event')), true);

-- Drafts and claiming.
select pg_temp.can('create a draft', 'admin', 'aal2', $q$insert into public.startup_drafts (name, one_liner) values ('Drafted', 'One line')$q$, true, true);
insert into ids select 'draft', id from public.startup_drafts where name = 'Drafted';
select pg_temp.can('set a claim link', 'admin', 'aal2', format('update public.startup_drafts set claim_token_hash = %L, claim_expires_at = now() + interval ''30 days'' where id = %L', encode(sha256(convert_to(repeat('k', 40), 'UTF8')), 'hex'), pg_temp.x('draft')), true, true);
select pg_temp.can('read a claim hash', 'admin', 'aal2', 'select claim_token_hash from public.startup_drafts', false);
select pg_temp.refused('a wrong link', 'claimer', 'aal2', format('select public.claim_startup_draft(%L)', repeat('z', 40)), 'invalid_claim');
select pg_temp.refused('someone already on a team', 'founder', 'aal2', format('select public.claim_startup_draft(%L)', repeat('k', 40)), 'already_on_team');
select pg_temp.can('claim it', 'claimer', 'aal2', format('select public.claim_startup_draft(%L)', repeat('k', 40)), true, true);
select pg_temp.pass('the claimed startup is unlisted and theirs', exists (select 1 from public.startups s join public.startup_members m on m.startup_id = s.id where s.name = 'Drafted' and not s.listed and m.user_id = pg_temp.id('claimer') and m.role = 'owner'));
select pg_temp.refused('a link works once', 'ed', 'aal2', format('select public.claim_startup_draft(%L)', repeat('k', 40)), 'invalid_claim');
select pg_temp.can('edit a claimed draft', 'admin', 'aal2', format('update public.startup_drafts set name = ''x'' where id = %L', pg_temp.x('draft')), false);

-- Moderation.
select pg_temp.can('report an update', 'stu', 'aal1', format('insert into public.reports (target_kind, update_id, reason) values (''update'', %L, ''spam'')', pg_temp.x('update')), true, true);
insert into ids select 'report', id from public.reports where reporter_id = pg_temp.id('stu') and target_kind = 'update';
select pg_temp.can('report it twice', 'stu', 'aal1', format('insert into public.reports (target_kind, update_id, reason) values (''update'', %L, ''spam'')', pg_temp.x('update')), false);
select pg_temp.can('someone else''s report', 'ed', 'aal2', 'select 1 from public.reports', false);
select pg_temp.can('hide the update', 'admin', 'aal2', format('select public.admin_moderate(%L, ''hide_update'')', pg_temp.x('report')), true, true);
select pg_temp.can('a hidden update is gone for visitors', null, null, format('select id from public.startup_updates where id = %L', pg_temp.x('update')), false);
select pg_temp.can('the team still sees it', 'ed', 'aal1', format('select id from public.startup_updates where id = %L', pg_temp.x('update')), true);
select pg_temp.can('the team can''t delete it', 'founder', 'aal2', format('delete from public.startup_updates where id = %L', pg_temp.x('update')), false);
select pg_temp.can('hide the startup', 'admin', 'aal2', format('select public.admin_moderate(%L, ''hide_startup'')', pg_temp.x('report')), true, true);
select pg_temp.refused('a hidden startup stays unlisted', 'founder', 'aal2', format('update public.startups set listed = true where id = %L', pg_temp.x('s')), 'moderation_hidden');
select pg_temp.can('and can''t be deleted', 'founder', 'aal2', format('delete from public.startups where id = %L', pg_temp.x('s')), false);
select pg_temp.can('restore the startup', 'admin', 'aal2', format('select public.admin_moderate(%L, ''restore_startup'')', pg_temp.x('report')), true, true);
select pg_temp.can('the owner lists it again', 'founder', 'aal2', format('update public.startups set listed = true where id = %L', pg_temp.x('s')), true);

-- The audit log.
select pg_temp.pass('every admin write is logged', (select count(distinct action) >= 8 from public.admin_audit_logs where actor_id = pg_temp.id('admin')), (select string_agg(distinct action, ', ') from public.admin_audit_logs where actor_id = pg_temp.id('admin')));
select pg_temp.can('forge an entry', 'admin', 'aal2', format('insert into public.admin_audit_logs (actor_id, action) values (%L, ''x'')', pg_temp.id('admin2')), false);
select pg_temp.can('erase the log', 'admin', 'aal2', 'delete from public.admin_audit_logs', false);
select pg_temp.pass('non-admins aren''t logged', not exists (select 1 from public.admin_audit_logs where actor_id in (pg_temp.id('founder'), pg_temp.id('stu'))));
