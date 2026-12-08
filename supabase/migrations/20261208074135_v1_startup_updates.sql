-- Progress updates that founders post on their startup: a title and a body.
-- Anyone can read the updates of a listed startup (owners also their unlisted
-- one's); only the startup's owner can post, edit or delete them. Posting an
-- update moves the startup up in "recently updated". Rules are mirrored in lib/updates.ts.

create table public.startup_updates (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null
    constraint startup_updates_title_valid check (btrim(title) <> '' and char_length(title) <= 120),
  body text not null
    constraint startup_updates_body_valid check (btrim(body) <> '' and char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.startup_updates is 'Progress updates on a startup, newest first on its dossier and in followers'' feeds.';
comment on column public.startup_updates.author_id is 'Who posted it (the startup''s owner); set from auth.uid().';

-- A startup's timeline, and a feed across the startups someone follows.
create index startup_updates_startup_created_idx on public.startup_updates (startup_id, created_at desc);
create index startup_updates_author_id_idx on public.startup_updates (author_id);

-- Row level security
alter table public.startup_updates enable row level security;

create policy "Anyone can read updates of visible startups"
  on public.startup_updates for select
  to anon, authenticated
  using (exists (
    select 1 from public.startups s
     where s.id = startup_id and (s.listed or s.created_by = (select auth.uid()))
  ));

create policy "Startup owners can post updates"
  on public.startup_updates for insert
  to authenticated
  with check (
    (select auth.uid()) = author_id
    and exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid()))
  );

create policy "Startup owners can edit updates"
  on public.startup_updates for update
  to authenticated
  using (exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid())))
  with check (exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid())));

create policy "Startup owners can delete updates"
  on public.startup_updates for delete
  to authenticated
  using (exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid())));

-- Grants: start from nothing, then allow exactly what the policies expect.
-- Clients can't set id, author_id or the timestamps, or move an update to another startup.
revoke all on table public.startup_updates from anon, authenticated;
grant select on table public.startup_updates to anon, authenticated;
grant insert (startup_id, title, body) on table public.startup_updates to authenticated;
grant update (title, body) on table public.startup_updates to authenticated;
grant delete on table public.startup_updates to authenticated;

create trigger startup_updates_touch_updated_at
  before update on public.startup_updates
  for each row execute function private.touch_updated_at();

-- Posting an update bumps the startup's updated_at. SECURITY DEFINER because
-- owners can't write updated_at themselves (it isn't granted to them).
create function private.startup_updates_bump_startup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.startups set updated_at = now() where id = new.startup_id;
  return null;
end;
$$;

create trigger startup_updates_bump_startup
  after insert on public.startup_updates
  for each row execute function private.startup_updates_bump_startup();

revoke all on function private.startup_updates_bump_startup() from public, anon, authenticated;

-- Each startup's latest update, for lists. security_invoker, so the caller's
-- RLS applies exactly as on the table.
create view public.startup_latest_updates
  with (security_invoker = true) as
  select distinct on (u.startup_id) u.id, u.startup_id, u.title, u.body, u.created_at
    from public.startup_updates u
   order by u.startup_id, u.created_at desc, u.id desc;

comment on view public.startup_latest_updates is 'The newest update of each startup the caller can see.';

revoke all on table public.startup_latest_updates from anon, authenticated;
grant select on table public.startup_latest_updates to anon, authenticated;
