-- v2 profiles: add 'student' as a third account type alongside 'founder' and
-- 'investor', and update the sign-up trigger to accept all three roles.
--
-- The role remains a UI/dashboard preference only; it is never used for
-- authorization (all RLS policies check ownership via auth.uid()).

alter table public.profiles drop constraint profiles_role_valid;
alter table public.profiles
  add constraint profiles_role_valid check (role in ('student', 'founder', 'investor'));

comment on column public.profiles.role is
  'student, founder or investor; null until chosen. Picks the dashboard and onboarding flow; never used for authorization.';

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, role)
  values (new.id, case when chosen in ('student', 'founder', 'investor') then chosen else null end)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user_profile() from public, anon, authenticated;
