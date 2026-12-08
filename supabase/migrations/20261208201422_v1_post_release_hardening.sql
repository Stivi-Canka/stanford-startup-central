-- After the v1 release (nothing deployed reads or writes these any more):
--
-- 1. The account type is founder or investor, or unset (null). Older
--    "general" accounts become unset and pick a type on their first dashboard
--    visit. No rows are deleted.
-- 2. Account ids stay out of the public API where nothing needs them:
--    startup_updates.author_id and milestones.created_by are no longer
--    readable by anon or authenticated. (startups.created_by stays readable:
--    other tables' policies and the app's "my startup" queries read it.)

-- 1. Account types
update public.profiles set role = null where role = 'general';

alter table public.profiles drop constraint profiles_role_valid;
alter table public.profiles
  add constraint profiles_role_valid check (role in ('founder', 'investor'));

comment on column public.profiles.role is
  'founder or investor; null until chosen. Picks the dashboard; never used for authorization.';

-- 2. Account ids
revoke select on table public.startup_updates from anon, authenticated;
grant select (id, startup_id, title, body, created_at, updated_at) on table public.startup_updates to anon, authenticated;

revoke select on table public.milestones from anon, authenticated;
grant select (id, startup_id, kind, title, details, happened_on, created_at) on table public.milestones to anon, authenticated;
