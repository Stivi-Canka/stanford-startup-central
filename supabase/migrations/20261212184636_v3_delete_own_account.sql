-- v3 self-serve account deletion.
--
-- public.delete_own_account() deletes the caller's auth.users row; the existing
-- foreign keys cascade to profiles, the role profile tables, the owned startup,
-- its updates and the caller's follows. Storage objects are NOT covered by the
-- cascade: the Server Action (app/actions/account.ts deleteAccount) removes the
-- caller's resume and logo files with their own session first.
--
-- SECURITY DEFINER is required because authenticated can't delete from
-- auth.users. It only ever deletes auth.uid(), takes no arguments, and is
-- executable by authenticated only.

create or replace function public.delete_own_account()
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
  delete from auth.users where id = me;
end;
$$;

comment on function public.delete_own_account() is
  'Deletes the calling user (auth.uid()) and, by cascade, their profile rows, startup, updates and follows. Storage files are removed by the app first.';

revoke all on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;
