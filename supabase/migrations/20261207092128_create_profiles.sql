-- One profile per account, holding the account type chosen at sign-up:
-- general, founder or investor. People can read and change only their own.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'general'
    constraint profiles_role_valid check (role in ('general', 'founder', 'investor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per account: the account type (role) chosen at sign-up.';
comment on column public.profiles.role is 'general, founder or investor. Chosen at sign-up; the user can change it.';

-- Row level security
alter table public.profiles enable row level security;

create policy "People can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "People can create their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "People can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Grants: nothing for anon; authenticated may read, create (id, role) and
-- change only the role.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id, role) on table public.profiles to authenticated;
grant update (role) on table public.profiles to authenticated;

-- Keep updated_at current.
create function public.profiles_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.profiles_touch_updated_at();

-- Create the profile when an account is created, from the role passed at
-- sign-up (options.data.role); anything else becomes general.
create function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, role)
  values (new.id, case when chosen in ('general', 'founder', 'investor') then chosen else 'general' end)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

-- Only the triggers call these functions.
revoke execute on function public.profiles_touch_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user_profile() from public, anon, authenticated;

-- Existing accounts get a profile too (from their sign-up role if any, else general).
insert into public.profiles (id, role)
select u.id,
       case when u.raw_user_meta_data ->> 'role' in ('general', 'founder', 'investor')
            then u.raw_user_meta_data ->> 'role' else 'general' end
from auth.users u
on conflict (id) do nothing;
