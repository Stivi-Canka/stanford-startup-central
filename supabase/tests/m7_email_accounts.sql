-- Milestone 7 regression: the email outbox, unsubscribing, secondary emails,
-- transferring a startup and deleting an account. No email is ever sent: the
-- worker secret and the queue exist only inside this transaction.

select pg_temp.person('owner', 'o@stanford.edu');
select pg_temp.person('ed', 'ed@stanford.edu');
select pg_temp.person('fan', 'fan@t.example.com');
select pg_temp.person('other', 'other@t.example.com');
create temp table ids (key text primary key, id uuid not null);
create function pg_temp.x(k text) returns uuid language sql stable as $$ select id from pg_temp.ids where key = k $$;
with s as (insert into public.startups (created_by, name, one_liner, stage, sectors, listed) values (pg_temp.id('owner'), 'M7 Co', 'One', 'idea', '{ai}', true) returning id) insert into ids select 's', id from s;
insert into public.startup_members (startup_id, user_id, role) values (pg_temp.x('s'), pg_temp.id('ed'), 'editor');
insert into public.follows (follower_id, startup_id) values (pg_temp.id('fan'), pg_temp.x('s'));
insert into public.notification_preferences (user_id, updates_email, digest_email) values (pg_temp.id('fan'), true, true);

-- Off until a worker secret is registered.
delete from private.email_worker;
select pg_temp.refused('secondary email while email is off', 'other', 'aal2', $q$select public.request_secondary_email('q@stanford.edu')$q$, 'email_disabled');
select pg_temp.can('post an update', 'owner', 'aal2', format('insert into public.startup_updates (startup_id, title, body) values (%L, ''One'', ''B'')', pg_temp.x('s')), true, true);
select pg_temp.pass('nothing is queued while off', not exists (select 1 from private.email_outbox where user_id = pg_temp.id('fan')));
select pg_temp.pass('but the follower is told in the app', exists (select 1 from public.notifications where user_id = pg_temp.id('fan') and kind = 'startup_updates' and in_app));
delete from public.notifications;

select private.set_email_worker_secret(repeat('s', 40));
select pg_temp.can('post another update', 'ed', 'aal2', format('insert into public.startup_updates (startup_id, title, body) values (%L, ''Two'', ''B'')', pg_temp.x('s')), true, true);
select pg_temp.pass('one email is queued', (select count(*) = 1 from private.email_outbox where user_id = pg_temp.id('fan')));
select pg_temp.can('post a third the same day', 'ed', 'aal2', format('insert into public.startup_updates (startup_id, title, body) values (%L, ''Three'', ''B'')', pg_temp.x('s')), true, true);
select pg_temp.pass('updates batch into one notification a day', (select count(*) = 1 and max(count) = 2 from public.notifications where user_id = pg_temp.id('fan')));
select pg_temp.can('take the queue without the secret', null, null, $q$select * from public.email_outbox_take('wrong')$q$, false);
select pg_temp.can('nor signed in', 'fan', 'aal2', format('select * from public.email_outbox_take(%L)', repeat('x', 40)), false);
select pg_temp.can('the worker takes it', null, null, format('select * from public.email_outbox_take(%L)', repeat('s', 40)), true, true);
select pg_temp.can('nothing is taken twice', null, null, format('select * from public.email_outbox_take(%L)', repeat('s', 40)), false);
select pg_temp.can('the worker marks it sent', null, null, format('select public.email_outbox_done(%L, %s)', repeat('s', 40), (select max(id) from private.email_outbox)), true, true);
select pg_temp.pass('a sent email keeps no contents', (select bool_and(payload = '{}') from private.email_outbox where sent_at is not null and user_id = pg_temp.id('fan')));
select pg_temp.can('digests are queued', null, null, format('select 1 where public.email_enqueue_digests(%L) >= 1', repeat('s', 40)), true, true);
select pg_temp.can('once a week', null, null, format('select 1 where public.email_enqueue_digests(%L) >= 1', repeat('s', 40)), false);

-- Unsubscribe.
insert into private.email_unsubscribe_tokens (token_hash, user_id, scope) values (encode(sha256(convert_to(repeat('u', 40), 'UTF8')), 'hex'), pg_temp.id('fan'), 'notifications');
select pg_temp.can('a bad unsubscribe link', null, null, format('select 1 where public.email_unsubscribe(%L) is not null', repeat('v', 40)), false);
select pg_temp.can('unsubscribe signed out', null, null, format('select 1 where public.email_unsubscribe(%L) = ''notifications''', repeat('u', 40)), true, true);
select pg_temp.pass('it turns off only those emails', (select not updates_email and not intros_email and digest_email from public.notification_preferences where user_id = pg_temp.id('fan')));

-- Secondary emails.
select pg_temp.refused('only Stanford addresses', 'other', 'aal2', $q$select public.request_secondary_email('q@example.com')$q$, 'not_stanford');
select pg_temp.can('ask for a free address', 'other', 'aal2', $q$select public.request_secondary_email('q@stanford.edu')$q$, true, true);
select pg_temp.pass('a link is queued', (select count(*) = 1 from private.email_outbox where user_id = pg_temp.id('other') and kind = 'verify_secondary'));
select pg_temp.can('ask for a taken address', 'other', 'aal2', $q$select public.request_secondary_email('o+x@stanford.edu')$q$, true, true);
select pg_temp.pass('looks the same, but no link', (select count(*) = 1 from private.email_outbox where user_id = pg_temp.id('other') and kind = 'verify_secondary') and (select email = 'o+x@stanford.edu' and verified_at is null from public.secondary_emails where user_id = pg_temp.id('other')));
select pg_temp.act('other', 'aal2', $q$select public.request_secondary_email('q2@stanford.edu')$q$);
select pg_temp.refused('three requests a day', 'other', 'aal2', $q$select public.request_secondary_email('q3@stanford.edu')$q$, 'rate_limit');
insert into private.secondary_email_tokens (token_hash, user_id, email, expires_at) values (encode(sha256(convert_to(repeat('w', 40), 'UTF8')), 'hex'), pg_temp.id('other'), 'q2@stanford.edu', now() + interval '1 hour'), (encode(sha256(convert_to(repeat('y', 40), 'UTF8')), 'hex'), pg_temp.id('other'), 'q2@stanford.edu', now() - interval '1 hour');
select pg_temp.refused('someone else''s link', 'fan', 'aal2', format('select public.verify_secondary_email(%L)', repeat('w', 40)), 'wrong_account');
select pg_temp.can('an expired link', null, null, format('select 1 where public.verify_secondary_email(%L)', repeat('y', 40)), false, true);
select pg_temp.can('the link works', 'other', 'aal1', format('select 1 where public.verify_secondary_email(%L)', repeat('w', 40)), true, true);
select pg_temp.can('once', 'other', 'aal1', format('select 1 where public.verify_secondary_email(%L)', repeat('w', 40)), false);

-- Transfer and deletion.
select pg_temp.can('an owner with teammates is blocked', 'owner', 'aal2', $q$select 1 where public.account_deletion_blocker() = 'transfer_required'$q$, true);
select pg_temp.refused('and can''t delete the account', 'owner', 'aal2', 'select public.delete_own_account()', 'transfer_required');
select pg_temp.can('an editor transfers', 'ed', 'aal2', format('select public.transfer_startup_ownership(%L)', pg_temp.id('ed')), false);
select pg_temp.can('the owner transfers', 'owner', 'aal2', format('select public.transfer_startup_ownership(%L)', pg_temp.id('ed')), true, true);
select pg_temp.pass('roles swap and the startup stays listed', (select s.created_by = pg_temp.id('ed') and s.listed from public.startups s where s.id = pg_temp.x('s')) and (select role = 'editor' from public.startup_members where user_id = pg_temp.id('owner')));
select pg_temp.can('the old owner deletes their account', 'owner', 'aal2', 'select public.delete_own_account()', true, true);
select pg_temp.pass('their updates stay, without them', exists (select 1 from public.startup_updates where startup_id = pg_temp.x('s') and title = 'One' and author_id is null));
select pg_temp.can('the last member deletes theirs', 'ed', 'aal2', 'select public.delete_own_account()', true, true);
select pg_temp.pass('and the startup goes with them', not exists (select 1 from public.startups where id = pg_temp.x('s')) and not exists (select 1 from auth.users where id = pg_temp.id('ed')));
select pg_temp.can('delete signed out', null, null, 'select public.delete_own_account()', false);
