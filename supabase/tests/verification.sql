-- Stanford verification: which emails count, and that one mailbox verifies one
-- account on every path.

do $$ declare c record; begin
  for c in select * from (values
    ('a@stanford.edu', true), ('A@Stanford.EDU ', true), ('a@cs.stanford.edu', true), ('a@alumni.stanford.edu', true), ('a+b@stanford.edu', true),
    ('a@notstanford.edu', false), ('a@stanford.edu.example.com', false), ('a@stanford.com', false), ('a@b@stanford.edu', false),
    ('stanford.edu', false), ('@stanford.edu', false), ('a@xstanford.edu', false), ('', false), (null, false)) v(email, ok) loop
    perform pg_temp.pass('counts as Stanford: ' || coalesce(c.email, 'null'), private.is_stanford_email(c.email) = c.ok);
  end loop;
end $$;
update private.app_config set stanford_domains = array['stanford.edu', 'partner.example.org'];
select pg_temp.pass('the allowed domains are one setting', private.is_stanford_email('a@partner.example.org') and private.is_stanford_email('a@x.partner.example.org'));
update private.app_config set stanford_domains = array['stanford.edu', 'alumni.stanford.edu'];

create function pg_temp.box(who text) returns text language sql stable as $$ select method || ' ' || mailbox from public.user_verifications where user_id = pg_temp.id(who) $$;
create function pg_temp.google(who text, mail text, verified text default 'true') returns void language sql as $$
  insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at)
  values (gen_random_uuid(), pg_temp.id(who), 'google', gen_random_uuid()::text, jsonb_build_object('email', mail, 'email_verified', verified::boolean, 'sub', 'x'), now(), now()) $$;

-- Sign-in email.
select pg_temp.person('a', 'sam@stanford.edu');
select pg_temp.pass('sign-in email verifies', pg_temp.box('a') = 'stanford_email sam@stanford.edu', pg_temp.box('a'));
select pg_temp.person('tagged', 'sam+two@stanford.edu');
select pg_temp.pass('a +tag is the same mailbox', pg_temp.box('tagged') is null, pg_temp.box('tagged'));
select pg_temp.person('sub', 'sam@cs.stanford.edu');
select pg_temp.pass('a subdomain is another mailbox', pg_temp.box('sub') = 'stanford_email sam@cs.stanford.edu', pg_temp.box('sub'));
select pg_temp.person('unconfirmed', 'late@stanford.edu');
update auth.users set email_confirmed_at = null where id = pg_temp.id('unconfirmed');
select pg_temp.pass('an unconfirmed email doesn''t', pg_temp.box('unconfirmed') is null);

-- Google.
select pg_temp.person('g', 'g@t.example.com');
select pg_temp.google('g', 'kim@stanford.edu', 'false');
select pg_temp.pass('an unverified Google email doesn''t', pg_temp.box('g') is null);
delete from auth.identities where user_id = pg_temp.id('g');
select pg_temp.google('g', 'kim@example.com');
select pg_temp.pass('another Google domain doesn''t', pg_temp.box('g') is null);
delete from auth.identities where user_id = pg_temp.id('g');
select pg_temp.google('g', 'Kim@Stanford.edu');
select pg_temp.pass('linking a Stanford Google account verifies', pg_temp.box('g') = 'stanford_google kim@stanford.edu', pg_temp.box('g'));
select pg_temp.person('g2', 'g2@t.example.com');
select pg_temp.google('g2', 'kim+x@stanford.edu');
select pg_temp.pass('the same mailbox by Google doesn''t verify a second account', pg_temp.box('g2') is null);
select pg_temp.person('g3', 'g3@t.example.com');
select pg_temp.google('g3', 'sam@stanford.edu');
select pg_temp.pass('nor one already verified by sign-in email', pg_temp.box('g3') is null);
select pg_temp.person('g4', 'kim@stanford.edu');
select pg_temp.pass('nor a sign-in email already verified by Google', pg_temp.box('g4') is null);
select pg_temp.person('github', 'gh@t.example.com');
insert into auth.identities (id, user_id, provider, provider_id, identity_data, created_at, updated_at) values (gen_random_uuid(), pg_temp.id('github'), 'github', 'gh', '{"email":"lee@stanford.edu","email_verified":true}', now(), now());
select pg_temp.pass('only Google counts among providers', pg_temp.box('github') is null);
update auth.users set raw_user_meta_data = '{"email":"meta@stanford.edu","email_verified":true}' where id = pg_temp.id('github');
select pg_temp.pass('user metadata never verifies', pg_temp.box('github') is null);

-- Giving a mailbox up.
delete from auth.identities where user_id = pg_temp.id('g');
select pg_temp.pass('unlinking removes the verification', pg_temp.box('g') is null);
select pg_temp.pass('the freed mailbox verifies one other account that confirmed it', (select count(*) = 1 from public.user_verifications where mailbox = 'kim@stanford.edu'));
delete from auth.users where id = pg_temp.id('a');
select pg_temp.pass('deleting an account frees its mailbox, once', (select count(*) = 1 from public.user_verifications where mailbox = 'sam@stanford.edu'));

-- Secondary email (tokens are stored hashed; seed one for each case).
create function pg_temp.token(who text, mail text, t text) returns void language sql as $$
  insert into private.secondary_email_tokens (token_hash, user_id, email, expires_at)
  values (encode(sha256(convert_to(t, 'UTF8')), 'hex'), pg_temp.id(who), mail, now() + interval '1 hour') $$;
select pg_temp.person('s', 's@t.example.com');
select pg_temp.token('s', 'pat@stanford.edu', repeat('p', 40));
select pg_temp.can('use a secondary email link', null, null, format('select 1 where public.verify_secondary_email(%L)', repeat('p', 40)), true, true);
select pg_temp.pass('a secondary email verifies', pg_temp.box('s') = 'secondary_stanford_email pat@stanford.edu', pg_temp.box('s'));
select pg_temp.person('s2', 's2@t.example.com');
select pg_temp.token('s2', 'pat+1@stanford.edu', repeat('q', 40));
select pg_temp.can('the same mailbox as a second secondary email', null, null, format('select 1 where public.verify_secondary_email(%L)', repeat('q', 40)), false, true);
select pg_temp.token('s2', 'sam@cs.stanford.edu', repeat('r', 40));
select pg_temp.can('a mailbox verified by sign-in email', null, null, format('select 1 where public.verify_secondary_email(%L)', repeat('r', 40)), false, true);
select pg_temp.person('s3', 'pat@stanford.edu');
select pg_temp.pass('a sign-in email already held as a secondary doesn''t verify', pg_temp.box('s3') is null);
select pg_temp.google('s', 'pat@stanford.edu');
select pg_temp.can('remove a secondary email', 's', 'aal2', 'select public.remove_secondary_email()', true, true);
select pg_temp.pass('Google keeps the account verified after that', pg_temp.box('s') = 'stanford_google pat@stanford.edu', pg_temp.box('s'));
select pg_temp.pass('no mailbox verifies two accounts', not exists (select 1 from public.user_verifications group by mailbox having count(*) > 1));
select pg_temp.can('claim a mailbox by hand', 's2', 'aal2', format('update public.user_verifications set mailbox = ''x@stanford.edu'' where user_id = %L', pg_temp.id('s2')), false);
