-- public.rls_auto_enable() backs the ensure_rls event trigger, which enables RLS
-- on every table created in public. Nothing should call it directly, so remove
-- the default EXECUTE grant (it came through PUBLIC). Afterwards only its owner,
-- postgres, can execute it.
--
-- The event trigger keeps firing: Postgres checks EXECUTE when an event trigger
-- is created, not each time it fires.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Self-check: prove ensure_rls still enables RLS after the revoke. If it doesn't,
-- this raises and the whole migration rolls back.
do $$
declare
  rls_on boolean;
begin
  create table public._ensure_rls_check (id int);
  select c.relrowsecurity into rls_on
    from pg_catalog.pg_class c
   where c.oid = 'public._ensure_rls_check'::regclass;
  drop table public._ensure_rls_check;
  if not rls_on then
    raise exception 'ensure_rls did not enable RLS on a new public table';
  end if;
end $$;
