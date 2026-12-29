-- Milestone 5 regression: roles, applications and cofounder matching.

select pg_temp.person('founder', 'f@stanford.edu');
select pg_temp.person('ed', 'ed@t.example.com');
select pg_temp.person('stu', 'stu@stanford.edu');
select pg_temp.person('stu2', 'stu2@stanford.edu');
select pg_temp.person('stranger', 'x@stanford.edu');
update public.profiles set roles = '{founder}' where id = pg_temp.id('founder');
update public.profiles set roles = '{student}', display_name = 'Sam' where id in (pg_temp.id('stu'), pg_temp.id('stu2'));
insert into public.founder_profiles (user_id, stanford_affiliation, founder_role, looking_for_cofounder, cofounder_needs) values (pg_temp.id('founder'), 'ms', 'founder', true, '{technical}');
insert into public.student_profiles (user_id, stanford_affiliation, visibility, open_to_cofounding, cofounder_bring, linkedin_url, work_authorization, resume_path, resume_name, resume_uploaded_at)
select id, 'masters', 'verified_founders', true, '{technical}', 'https://www.linkedin.com/in/sam', 'cpt_opt', id || '/resume-0123456789abcdef.pdf', 'cv.pdf', now() from pg_temp.people where key in ('stu', 'stu2');

create temp table ids (key text primary key, id uuid not null);
create function pg_temp.x(k text) returns uuid language sql stable as $$ select id from pg_temp.ids where key = k $$;
with s as (insert into public.startups (created_by, name, one_liner, stage, sectors, listed) values (pg_temp.id('founder'), 'M5 Co', 'One', 'idea', '{ai}', true) returning id) insert into ids select 's', id from s;
insert into public.startup_members (startup_id, user_id, role) values (pg_temp.x('s'), pg_temp.id('ed'), 'editor');

-- Roles.
select pg_temp.can('add an open role', 'ed', 'aal2', format('insert into public.startup_roles (startup_id, title, type) values (%L, ''Engineer'', ''intern'')', pg_temp.x('s')), true, true);
insert into ids select 'role', id from public.startup_roles where startup_id = pg_temp.x('s');
select pg_temp.pass('an open role turns on Hiring', (select hiring from public.startups where id = pg_temp.x('s')));
select pg_temp.can('read an open role', null, null, format('select id from public.startup_roles where id = %L', pg_temp.x('role')), true);
select pg_temp.can('close a role', 'founder', 'aal2', format('update public.startup_roles set is_open = false where id = %L', pg_temp.x('role')), true, true);
select pg_temp.pass('closing the last one turns it off', (select not hiring from public.startups where id = pg_temp.x('s')));
select pg_temp.can('read a closed role', null, null, format('select id from public.startup_roles where id = %L', pg_temp.x('role')), false);
select pg_temp.refused('apply to a closed role', 'stu', 'aal1', format('insert into public.role_applications (role_id) values (%L)', pg_temp.x('role')), 'role_closed');
update public.startup_roles set is_open = true where id = pg_temp.x('role');
insert into public.startup_roles (startup_id, title, type) select pg_temp.x('s'), 'R' || g, 'intern' from generate_series(1, 19) g;
select pg_temp.refused('no more than 20 open roles', 'founder', 'aal2', format('insert into public.startup_roles (startup_id, title, type) values (%L, ''One more'', ''intern'')', pg_temp.x('s')), 'role_limit');

-- Applications.
select pg_temp.can('apply with some consents', 'stu', 'aal1', format('insert into public.role_applications (role_id, note, share_resume, share_linkedin) values (%L, ''Hi'', true, false)', pg_temp.x('role')), true, true);
insert into ids select 'app', id from public.role_applications where applicant_id = pg_temp.id('stu');
select pg_temp.pass('the snapshot holds only what was shared', (select applicant_snapshot ->> 'name' = 'Sam' and applicant_snapshot -> 'student' ->> 'has_resume' = 'true' and not (applicant_snapshot -> 'student' ? 'linkedin_url') and not (applicant_snapshot -> 'student' ? 'work_authorization') from public.role_applications where id = pg_temp.x('app')));
select pg_temp.pass('the whole team is told', (select count(*) = 2 from public.notifications where kind = 'role_interest' and role_application_id = pg_temp.x('app')));
select pg_temp.can('apply twice to one role', 'stu', 'aal1', format('insert into public.role_applications (role_id) values (%L)', pg_temp.x('role')), false);
select pg_temp.can('forge a status', 'stu2', 'aal1', format('insert into public.role_applications (role_id, status) values (%L, ''contacted'')', pg_temp.x('role')), false);
select pg_temp.can('read someone else''s application', 'stranger', 'aal2', 'select id from public.role_applications', false);
select pg_temp.can('withdraw an application', 'stu', 'aal2', 'delete from public.role_applications', false);
select pg_temp.can('team opens the shared resume', 'ed', 'aal2', format('select 1 from public.application_shared_resume(%L)', pg_temp.x('app')), true);
select pg_temp.can('stranger opens the resume', 'stranger', 'aal2', format('select 1 from public.application_shared_resume(%L)', pg_temp.x('app')), false);
select pg_temp.can('contacts before Contacted', 'ed', 'aal2', format('select 1 from public.application_contacts(%L)', pg_temp.x('app')), false);
select pg_temp.can('mark contacted', 'ed', 'aal2', format('update public.role_applications set status = ''contacted'' where id = %L', pg_temp.x('app')), true, true);
select pg_temp.can('applicant sees contacts then', 'stu', 'aal1', format('select 1 from public.application_contacts(%L) c(a, b) where b = ''ed@t.example.com''', pg_temp.x('app')), true);
select pg_temp.can('stranger never does', 'stranger', 'aal2', format('select 1 from public.application_contacts(%L)', pg_temp.x('app')), false);
select pg_temp.pass('the applicant is told', exists (select 1 from public.notifications where user_id = pg_temp.id('stu') and kind = 'application_status'));
select pg_temp.can('mark not a fit', 'ed', 'aal2', format('update public.role_applications set status = ''not_a_fit'' where id = %L', pg_temp.x('app')), true, true);
select pg_temp.can('not a fit closes the resume', 'ed', 'aal2', format('select 1 from public.application_shared_resume(%L)', pg_temp.x('app')), false);
insert into public.startup_blocks (startup_id, blocked_user_id) values (pg_temp.x('s'), pg_temp.id('stu2'));
select pg_temp.refused('a blocked student can''t apply', 'stu2', 'aal1', format('insert into public.role_applications (role_id) values (%L)', pg_temp.x('role')), 'blocked');
delete from public.startup_blocks;
do $$ declare r record; got text; n int := 0; begin
  for r in select id from public.startup_roles where startup_id = pg_temp.x('s') order by title limit 11 loop
    got := pg_temp.act('stu2', 'aal1', format('insert into public.role_applications (role_id) values (%L)', r.id));
    if got = 'ok 1' then n := n + 1; end if;
  end loop;
  perform pg_temp.pass('ten applications a day', n = 10 and got like '%rate_limit', n || ' ' || got);
end $$;

-- Cofounder matching.
select pg_temp.can('a founder sees student suggestions', 'founder', 'aal1', 'select 1 from public.cofounder_suggestions(20)', true);
select pg_temp.can('someone not taking part sees none', 'stranger', 'aal1', 'select 1 from public.cofounder_suggestions(20)', false);
select pg_temp.pass('suggestions carry no email', not exists (select 1 from pg_proc p where p.proname = 'cofounder_suggestions' and pg_get_function_result(p.oid) ilike '%email%'));
select pg_temp.can('founder says yes', 'founder', 'aal1', format('select public.cofounder_decide(%L, ''yes'')', pg_temp.id('stu')), true, true);
select pg_temp.can('one yes is no match', 'founder', 'aal1', 'select 1 from public.cofounder_matches()', false);
select pg_temp.can('one yes isn''t visible to the other', 'stu', 'aal1', 'select 1 from public.cofounder_decisions', false);
select pg_temp.can('student says yes', 'stu', 'aal1', format('select public.cofounder_decide(%L, ''yes'')', pg_temp.id('founder')), true, true);
select pg_temp.can('both see the match and email', 'founder', 'aal1', 'select 1 from public.cofounder_matches() m where m.email = ''stu@stanford.edu''', true);
select pg_temp.pass('both are told once', (select count(*) = 2 from public.notifications where kind = 'cofounder_match'));
select pg_temp.can('taking a yes back', 'stu', 'aal1', format('select public.cofounder_decide(%L, ''no'')', pg_temp.id('founder')), true, true);
select pg_temp.can('ends the match', 'founder', 'aal1', 'select 1 from public.cofounder_matches()', false);
select pg_temp.refused('nobody matches with someone not taking part', 'founder', 'aal1', format('select public.cofounder_decide(%L, ''yes'')', pg_temp.id('stranger')), 'not_available');
select pg_temp.can('decisions written directly', 'stu', 'aal2', format('insert into public.cofounder_decisions (from_user_id, to_user_id, decision) values (%L, %L, ''yes'')', pg_temp.id('stu'), pg_temp.id('founder')), false);
select pg_temp.act('stu', 'aal1', format('select public.cofounder_decide(%L, ''yes'')', pg_temp.id('founder')));
update auth.users set email = 'stu@t.example.com' where id = pg_temp.id('stu');
select pg_temp.can('losing verification leaves matching', 'founder', 'aal1', 'select 1 from public.cofounder_matches()', false);
