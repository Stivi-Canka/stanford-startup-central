-- Startups directory: anyone can read, signed-in users can add,
-- and people can edit or delete only their own.

create table public.startups (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint startups_name_not_blank check (btrim(name) <> ''),
  one_liner text not null
    constraint startups_one_liner_length check (btrim(one_liner) <> '' and char_length(one_liner) <= 140),
  website text
    constraint startups_website_url check (website ~* '^https?://[^\s/?#]+\.[^\s/?#]+\S*$'),
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete cascade
);

comment on table public.startups is 'Startups listed on /startups.';
comment on column public.startups.created_by is 'The user who added the startup; set from auth.uid().';

create index startups_created_at_idx on public.startups (created_at desc);
create index startups_created_by_idx on public.startups (created_by);

-- Row level security
alter table public.startups enable row level security;

create policy "Anyone can read startups"
  on public.startups for select
  to anon, authenticated
  using (true);

create policy "Signed-in users can add startups as themselves"
  on public.startups for insert
  to authenticated
  with check ((select auth.uid()) = created_by);

create policy "Owners can update their startups"
  on public.startups for update
  to authenticated
  using ((select auth.uid()) = created_by)
  with check ((select auth.uid()) = created_by);

create policy "Owners can delete their startups"
  on public.startups for delete
  to authenticated
  using ((select auth.uid()) = created_by);

-- Grants: start from nothing (the schema's default privileges include TRUNCATE),
-- then allow exactly what the policies above expect. Inserts and updates are
-- limited to the editable columns, so clients can't set id, created_at or created_by.
revoke all on table public.startups from anon, authenticated;
grant select on table public.startups to anon, authenticated;
grant insert (name, one_liner, website) on table public.startups to authenticated;
grant update (name, one_liner, website) on table public.startups to authenticated;
grant delete on table public.startups to authenticated;
