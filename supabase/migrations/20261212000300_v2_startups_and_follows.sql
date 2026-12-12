-- v2 startups extensions: description (<= 200 words, <= 2000 chars), optional
-- https-only demo_url, looking_for connections (investors, students; Soon
-- options excluded), and structured founder metadata (role, affiliation,
-- linkedin alongside legacy program).
--
-- Follows note: existing RLS policies on public.follows (20261208074136) check
-- `(select auth.uid()) = follower_id` and `s.listed` without restricting on
-- `profiles.role`, so both student and investor accounts can follow listed
-- startups with zero changes to public.follows.

alter table public.startups
  add column description text
    constraint startups_description_valid
      check (
        btrim(description, E' \t\n\r') <> ''
        and char_length(description) <= 2000
        and regexp_replace(description, E'[\n\t]', '', 'g') !~ '[[:cntrl:]]'
        and cardinality(regexp_split_to_array(btrim(description, E' \t\n\r'), '\s+')) <= 200
      ),
  add column demo_url text
    constraint startups_demo_url_valid
      check (
        char_length(demo_url) <= 2048
        and demo_url !~ '[[:cntrl:]]'
        and demo_url ~* '^https://[^\s/?#]+\.[^\s/?#]+\S*$'
      ),
  add column looking_for text[] not null default '{}'
    constraint startups_looking_for_valid
      check (
        array_position(looking_for, null) is null
        and looking_for <@ array['investors', 'students']::text[]
      );

comment on column public.startups.description is 'Plain-text startup description, up to 200 words and 2000 characters.';
comment on column public.startups.demo_url is 'Optional HTTPS demo link shown on the public dossier.';
comment on column public.startups.looking_for is 'Active connection interests: investors and/or students (Soon options are not stored).';

-- Extend founders jsonb validation to cover structured role, affiliation, and
-- https-only LinkedIn URL while keeping backwards compatibility for legacy
-- program strings on existing rows.
alter table public.startups drop constraint startups_founders_valid;
alter table public.startups
  add constraint startups_founders_valid check (
    jsonb_typeof(founders) = 'array'
    and jsonb_array_length(founders) <= 8
    and not jsonb_path_exists(
      founders,
      '$[*] ? (
        @.type() != "object"
        || !(exists(@.name)) || @.name.type() != "string" || !(@.name like_regex "\\S") || !(@.name like_regex "^.{1,80}$" flag "s")
        || (exists(@.program) && (@.program.type() != "string" || !(@.program like_regex "^.{0,80}$" flag "s")))
        || (exists(@.role) && (@.role.type() != "string" || !(@.role like_regex "^(founder|cofounder|founding_team)$")))
        || (exists(@.affiliation) && (@.affiliation.type() != "string" || !(@.affiliation like_regex "^(undergrad|ms|phd|mba|alumni|faculty|other)$")))
        || (exists(@.linkedin) && (
          @.linkedin.type() != "string"
          || (@.linkedin like_regex "[[:cntrl:]]")
          || (@.linkedin like_regex ".{255}.{255}.{255}.{255}.{255}.{255}.{255}.{255}.{9}" flag "s")
          || !(@.linkedin like_regex "^https://([A-Za-z0-9-]+\\.)*linkedin\\.com/\\S+$" flag "i")
        ))
      )'
    )
  );

comment on column public.startups.founders is
  'Up to 8 founders: [{"name": "...", "role": "founder|cofounder|founding_team", "affiliation": "undergrad|ms|phd|mba|alumni|faculty|other", "linkedin": "https://...", "program": "legacy"}].';

-- Preserve column-level insert/update grants on public.startups and grant
-- explicit access for the three new editable public columns.
grant select (description, demo_url, looking_for) on table public.startups to anon, authenticated;
grant insert (description, demo_url, looking_for) on table public.startups to authenticated;
grant update (description, demo_url, looking_for) on table public.startups to authenticated;
