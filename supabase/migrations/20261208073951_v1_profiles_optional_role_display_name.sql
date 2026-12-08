-- v1 profiles: the account type is founder or investor, and may be unset.
-- Older accounts (and anyone who signed up as "general") pick one on their
-- first dashboard visit. Adds an optional display name.
--
-- The role is a preference that decides which dashboard someone sees. It is
-- never used for authorization: every policy checks ownership (auth.uid()).
--
-- 'general' stays allowed by the check constraint until v1 is live, because the
-- site deployed today can still write it; the v1 app treats it as unset. A
-- follow-up migration after the release narrows the check to the two types.

alter table public.profiles
  alter column role drop not null,
  alter column role drop default,
  add column display_name text
    constraint profiles_display_name_valid check (btrim(display_name) <> '' and char_length(display_name) <= 80);

comment on column public.profiles.role is
  'founder or investor; null until chosen. Picks the dashboard; never used for authorization. (general is legacy and treated as unset.)';
comment on column public.profiles.display_name is 'Optional name, shown to the account holder in their dashboard.';

-- People can set their own display name (RLS limits them to their own row).
grant update (display_name) on table public.profiles to authenticated;

-- New accounts: keep the sign-up choice only when it is founder or investor.
-- It comes from sign-up metadata, which the user controls; that's fine for a
-- preference like this, and nothing authorizes on it.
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
  values (new.id, case when chosen in ('founder', 'investor') then chosen else null end)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user_profile() from public, anon, authenticated;
