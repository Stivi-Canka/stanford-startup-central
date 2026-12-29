-- Shared by every suite; run.sh puts it (and the opening `begin;`) in front and
-- a report plus `rollback;` behind, so nothing a suite does is ever kept.

create temp table results (n serial, name text, pass boolean, got text);
create temp table people (key text primary key, id uuid not null default gen_random_uuid(), s1 uuid not null default gen_random_uuid(), s2 uuid not null default gen_random_uuid());

create function pg_temp.id(who text) returns uuid language sql stable as $$ select id from pg_temp.people where key = who $$;

-- A person with a confirmed email, an aal1 and an aal2 session, and an
-- authenticator (so only the session's level differs between the two).
create function pg_temp.person(who text, email text, meta jsonb default '{}') returns uuid language plpgsql as $$
declare p pg_temp.people%rowtype;
begin
  insert into pg_temp.people (key) values (who) returning * into p;
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  values (p.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email, now(), meta, now(), now());
  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values (gen_random_uuid(), p.id, 'Test', 'totp', 'verified', now(), now(), 'TEST');
  insert into auth.sessions (id, user_id, created_at, updated_at, aal)
  values (p.s1, p.id, now(), now(), 'aal1'), (p.s2, p.id, now(), now(), 'aal2');
  return p.id;
end $$;

-- Run one statement as someone (null: a signed-out visitor), at aal1 or aal2.
-- Returns 'ok <rows>' or 'no <sqlstate> <hint or message>'. keep = false undoes it.
create function pg_temp.act(who text, aal text, stmt text, keep boolean default true) returns text language plpgsql as $$
declare n bigint; msg text; hint text; state text; p pg_temp.people%rowtype;
begin
  select * into p from pg_temp.people where key = who;
  begin
    if who is null then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('role', 'anon', true);
    else
      -- user_metadata is the user's own to edit, so it claims everything here.
      perform set_config('request.jwt.claims', jsonb_build_object('sub', p.id, 'role', 'authenticated', 'aal', aal,
        'session_id', case aal when 'aal2' then p.s2 else p.s1 end,
        'user_metadata', jsonb_build_object('role', 'admin', 'is_admin', true, 'stanford_verified', true, 'aal', 'aal2'))::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
    execute stmt;
    get diagnostics n = row_count;
    if not keep then raise exception using errcode = 'ZZ001', message = n::text; end if;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
    return 'ok ' || n;
  exception when others then
    get stacked diagnostics state = returned_sqlstate, msg = message_text, hint = pg_exception_hint;
    if state = 'ZZ001' then return 'ok ' || msg; end if;
    return 'no ' || state || ' ' || coalesce(nullif(hint, ''), left(msg, 80));
  end;
end $$;

create function pg_temp.pass(name text, ok boolean, got text default null) returns void language sql as $$
  insert into pg_temp.results (name, pass, got) values (name, coalesce(ok, false), got);
$$;

-- The statement must change (or return) at least one row, or none at all.
create function pg_temp.can(name text, who text, aal text, stmt text, expected boolean, keep boolean default false) returns void language plpgsql as $$
declare got text := pg_temp.act(who, aal, stmt, keep);
begin
  perform pg_temp.pass(format('%s: %s %s %s', name, coalesce(who, 'visitor'), coalesce(aal, ''), case when expected then 'can' else 'can''t' end),
    (got like 'ok %' and got <> 'ok 0') = expected, got);
end $$;

-- The statement must be refused with this hint or SQLSTATE.
create function pg_temp.refused(name text, who text, aal text, stmt text, why text) returns void language plpgsql as $$
declare got text := pg_temp.act(who, aal, stmt, false);
begin
  perform pg_temp.pass(name, got like 'no %' and position(why in got) > 0, got);
end $$;
