-- Follows: a signed-in user following a startup, to track its updates.
-- Private: only the follower can see, add or remove their own follows.
-- Founders never see who follows them; there is no policy that would show it.

create table public.follows (
  follower_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  startup_id uuid not null references public.startups (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, startup_id)
);

comment on table public.follows is 'Who follows which startup. Visible only to the follower.';

-- The primary key serves "my follows"; this one the startup side (and the cascade on delete).
create index follows_startup_id_idx on public.follows (startup_id);

-- Row level security
alter table public.follows enable row level security;

create policy "People can see their own follows"
  on public.follows for select
  to authenticated
  using ((select auth.uid()) = follower_id);

create policy "People can follow listed startups"
  on public.follows for insert
  to authenticated
  with check (
    (select auth.uid()) = follower_id
    and exists (select 1 from public.startups s where s.id = startup_id and s.listed)
  );

create policy "People can unfollow"
  on public.follows for delete
  to authenticated
  using ((select auth.uid()) = follower_id);

-- Grants: nothing for anon. follower_id comes from auth.uid(); clients only name the startup.
revoke all on table public.follows from anon, authenticated;
grant select, delete on table public.follows to authenticated;
grant insert (startup_id) on table public.follows to authenticated;
