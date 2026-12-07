-- A startup's journey: dated milestones (founded, first users, launched, ...).
-- Anyone can read them; only the founder who added the startup can add,
-- change or remove its milestones. Dates are kept to the month: happened_on
-- is always the first day of a month. Rules are mirrored in lib/milestones.ts.

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  kind text not null
    constraint milestones_kind_valid check (kind in ('founded', 'first_users', 'launched', 'revenue', 'raised', 'hire', 'award', 'other')),
  title text not null
    constraint milestones_title_valid check (btrim(title) <> '' and char_length(title) <= 80),
  details text
    constraint milestones_details_valid check (btrim(details) <> '' and char_length(details) <= 280),
  happened_on date not null
    constraint milestones_happened_on_valid check (
      extract(day from happened_on) = 1 and happened_on between date '1900-01-01' and date '2100-12-01'
    ),
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete cascade
);

comment on table public.milestones is 'Dated milestones on a startup''s journey, shown on /startups/[id].';
comment on column public.milestones.happened_on is 'The month it happened: always the first day of that month.';

create index milestones_startup_happened_idx on public.milestones (startup_id, happened_on desc);
create index milestones_created_by_idx on public.milestones (created_by);

-- Row level security
alter table public.milestones enable row level security;

create policy "Anyone can read milestones"
  on public.milestones for select
  to anon, authenticated
  using (true);

create policy "Startup owners can add milestones"
  on public.milestones for insert
  to authenticated
  with check (
    (select auth.uid()) = created_by
    and exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid()))
  );

create policy "Startup owners can update milestones"
  on public.milestones for update
  to authenticated
  using (exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid())))
  with check (exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid())));

create policy "Startup owners can delete milestones"
  on public.milestones for delete
  to authenticated
  using (exists (select 1 from public.startups s where s.id = startup_id and s.created_by = (select auth.uid())));

-- Grants: start from nothing, then allow exactly what the policies expect.
-- Clients can't set id, created_at or created_by, or move a milestone to another startup.
revoke all on table public.milestones from anon, authenticated;
grant select on table public.milestones to anon, authenticated;
grant insert (startup_id, kind, title, details, happened_on) on table public.milestones to authenticated;
grant update (kind, title, details, happened_on) on table public.milestones to authenticated;
grant delete on table public.milestones to authenticated;
