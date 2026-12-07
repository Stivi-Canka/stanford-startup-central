-- Optional details for startups: stage, sectors, location, founded year,
-- team size, founders and whether they're raising. Name and one-liner stay
-- required. Rules here are mirrored in lib/startups.ts; keep them in step.

alter table public.startups
  add column stage text
    constraint startups_stage_valid check (stage in ('idea', 'pre_seed', 'seed', 'series_a_plus')),
  add column sectors text[] not null default '{}'
    constraint startups_sectors_valid check (
      cardinality(sectors) <= 3
      and array_position(sectors, null) is null
      and sectors <@ array['ai', 'climate', 'health', 'fintech', 'consumer', 'enterprise',
                           'hardware', 'deep_tech', 'education', 'other']::text[]
    ),
  add column location text
    constraint startups_location_valid check (btrim(location) <> '' and char_length(location) <= 80),
  add column founded_year smallint
    constraint startups_founded_year_valid check (founded_year between 1900 and 2100),
  add column team_size integer
    constraint startups_team_size_valid check (team_size between 1 and 100000),
  add column founders jsonb not null default '[]'::jsonb
    constraint startups_founders_valid check (
      jsonb_typeof(founders) = 'array'
      and jsonb_array_length(founders) <= 8
      and not jsonb_path_exists(founders,
        '$[*] ? (@.type() != "object" || !(exists(@.name)) || @.name.type() != "string" || !(@.name like_regex "\\S") || !(@.name like_regex "^.{1,80}$" flag "s") || (exists(@.program) && (@.program.type() != "string" || !(@.program like_regex "^.{0,80}$" flag "s"))))')
    ),
  add column raising boolean;

comment on column public.startups.stage is 'idea, pre_seed, seed or series_a_plus; null if not given.';
comment on column public.startups.sectors is 'Up to 3 of: ai, climate, health, fintech, consumer, enterprise, hardware, deep_tech, education, other.';
comment on column public.startups.location is 'Where the team is based, as entered.';
comment on column public.startups.founded_year is 'Year founded.';
comment on column public.startups.team_size is 'Number of people on the team.';
comment on column public.startups.founders is 'Up to 8 founders: [{"name": "...", "program": "Stanford program and year, as entered"}].';
comment on column public.startups.raising is 'Whether the startup is raising now; null if not given.';

-- RLS is already on, and the existing policies (anyone reads; owners insert,
-- update and delete their own) cover the new columns. Reads are granted on the
-- whole table, so they include the new columns. Inserts and updates are
-- granted per column: add the new editable ones.
grant insert (stage, sectors, location, founded_year, team_size, founders, raising)
  on table public.startups to authenticated;
grant update (stage, sectors, location, founded_year, team_size, founders, raising)
  on table public.startups to authenticated;
