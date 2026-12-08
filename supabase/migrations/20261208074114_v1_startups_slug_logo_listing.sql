-- v1 startups: a URL slug, a logo, a listed/unlisted switch and updated_at.
-- One startup per founder account. Unlisted startups are visible only to
-- their owner (and so are their milestones). Rules are mirrored in lib/startups.ts.

-- Helpers that must not be reachable through the Data API live in `private`.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

alter table public.startups
  add column slug text,
  add column logo_path text,
  add column listed boolean not null default true,
  add column updated_at timestamptz not null default now();

comment on column public.startups.slug is 'URL name (/startups/<slug>), made from the name when the startup is added; it stays the same after a rename.';
comment on column public.startups.logo_path is 'Path of the logo in the startup-logos bucket: <startup id>/<file>.(png|jpg|webp); null shows the generated emblem.';
comment on column public.startups.listed is 'Listed startups are public; unlisted ones are visible only to their owner.';
comment on column public.startups.updated_at is 'Last change to the profile, or the last update posted.';

-- Existing rows: updated_at starts at created_at.
update public.startups set updated_at = created_at;

-- A slug from a name: lower case ASCII letters and digits joined by single
-- hyphens, at most 60 characters, "startup" if nothing is left.
create function private.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(
      btrim(left(btrim(regexp_replace(
        translate(lower(value),
          'àáâãäåāăąçćčďèéêëēėęěìíîïīįłñńňòóôõöøōőřśšşťùúûüūůűųýÿźżž',
          'aaaaaaaaacccdeeeeeeeeiiiiiilnnnoooooooorssstuuuuuuuuyyzzz'),
        '[^a-z0-9]+', '-', 'g'), '-'), 60), '-'),
      ''),
    'startup')
$$;

-- Give each new startup a unique slug. Words used by routes ("new", "edit")
-- and UUID-shaped slugs (legacy /startups/<id> links) get a suffix too.
-- SECURITY DEFINER so the uniqueness check also sees other people's unlisted startups.
create function private.startups_assign_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text := private.slugify(new.name);
  candidate text := base;
  n integer := 1;
begin
  while candidate in ('new', 'edit')
     or candidate ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or exists (select 1 from public.startups s where s.slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end;
$$;

create trigger startups_assign_slug
  before insert on public.startups
  for each row execute function private.startups_assign_slug();

-- Existing rows get slugs the same way (numbered in order added if two names clash).
with ranked as (
  select id, private.slugify(name) as base,
         row_number() over (partition by private.slugify(name) order by created_at, id) as n
  from public.startups
  where slug is null
)
update public.startups s
   set slug = case when r.n = 1 and r.base not in ('new', 'edit') then r.base else r.base || '-' || (r.n + 1) end
  from ranked r
 where r.id = s.id;

alter table public.startups
  alter column slug set not null,
  add constraint startups_slug_key unique (slug),
  add constraint startups_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 72),
  add constraint startups_logo_path_valid check (logo_path ~ ('^' || id::text || '/[a-z0-9_-]{1,64}\.(png|jpg|webp)$')),
  -- One startup per founder account; this also indexes created_by.
  add constraint startups_one_per_owner unique (created_by);

-- The unique constraint's index replaces the plain one on created_by.
drop index if exists public.startups_created_by_idx;

-- Keep updated_at current on every change.
create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger startups_touch_updated_at
  before update on public.startups
  for each row execute function private.touch_updated_at();

-- The catalogue: listed startups, newest or recently updated, by sector or stage.
create index startups_listed_created_idx on public.startups (created_at desc) where listed;
create index startups_listed_updated_idx on public.startups (updated_at desc) where listed;
create index startups_sectors_idx on public.startups using gin (sectors);
create index startups_stage_idx on public.startups (stage) where listed;

-- Reads: anyone sees listed startups; owners also see their own unlisted one.
-- (Replaces "Anyone can read startups" in the same transaction, so there's no gap.)
drop policy "Anyone can read startups" on public.startups;
create policy "Anyone can read listed startups, owners their own"
  on public.startups for select
  to anon, authenticated
  using (listed or (select auth.uid()) = created_by);

-- Owners may set listed when adding, and listed and logo_path when editing.
-- Slug, id, created_at, created_by and updated_at stay out of client hands.
grant insert (listed) on table public.startups to authenticated;
grant update (listed, logo_path) on table public.startups to authenticated;

-- Milestones follow their startup's visibility.
drop policy "Anyone can read milestones" on public.milestones;
create policy "Anyone can read milestones of visible startups"
  on public.milestones for select
  to anon, authenticated
  using (exists (
    select 1 from public.startups s
     where s.id = startup_id and (s.listed or s.created_by = (select auth.uid()))
  ));

revoke all on function private.slugify(text) from public, anon, authenticated;
revoke all on function private.startups_assign_slug() from public, anon, authenticated;
revoke all on function private.touch_updated_at() from public, anon, authenticated;
