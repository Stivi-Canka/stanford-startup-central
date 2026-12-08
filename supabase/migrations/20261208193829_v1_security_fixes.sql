-- v1 security fixes from the pre-release review (additive: policies fixed in
-- place with ALTER POLICY, new checks, one new helper).
--
-- 1. Storage policies for startup-logos. In the first version, the
--    unqualified `name` inside `exists (select ... from public.startups s ...)`
--    resolved to the startup's name (s.name), not the object's path, so owners
--    couldn't manage their own logos and a startup renamed to "<its id>/x"
--    could reach every folder. Every reference is now `objects.name`. Uploads
--    must also match the app's file names exactly ("<startup id>/logo-<16 hex>.<ext>"),
--    and each account can hold at most 5 logo files at once (the app keeps 1;
--    replacing briefly needs 2).
-- 2. Database limits for what the app already enforces: names up to 80
--    characters, websites up to 2,048, and no control characters (newlines,
--    tabs, bidi controls) in names, one-liners or locations.

-- 1. Storage

-- How many logo files the signed-in account owns, including orphans whose
-- startup is gone (so deleting and re-creating a startup doesn't reset it).
-- SECURITY DEFINER because the caller's own SELECT policy can't see orphans.
create function private.own_logo_file_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
    from storage.objects o
   where o.bucket_id = 'startup-logos'
     and o.owner_id = (select auth.uid())::text
$$;

revoke all on function private.own_logo_file_count() from public, anon, authenticated;
-- Policies run as the caller: authenticated needs to reach this one function.
-- `private` isn't exposed through the Data API, and no other function in it is executable by them.
grant usage on schema private to authenticated;
grant execute on function private.own_logo_file_count() to authenticated;

alter policy "Startup owners can upload logos"
  on storage.objects
  to authenticated
  with check (
    bucket_id = 'startup-logos'
    and objects.name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/logo-[0-9a-f]{16}\.(png|jpg|webp)$'
    and (storage.foldername(objects.name))[1] in (
      select s.id::text from public.startups s where s.created_by = (select auth.uid())
    )
    and private.own_logo_file_count() < 5
  );

-- Needed to delete (the Storage API reads the row first). Owners only, their
-- folder only, so the public bucket can't be listed.
alter policy "Startup owners can see their logo files"
  on storage.objects
  to authenticated
  using (
    bucket_id = 'startup-logos'
    and (storage.foldername(objects.name))[1] in (
      select s.id::text from public.startups s where s.created_by = (select auth.uid())
    )
  );

alter policy "Startup owners can delete logos"
  on storage.objects
  to authenticated
  using (
    bucket_id = 'startup-logos'
    and (storage.foldername(objects.name))[1] in (
      select s.id::text from public.startups s where s.created_by = (select auth.uid())
    )
  );

-- 2. Limits
alter table public.startups
  add constraint startups_name_length check (char_length(name) <= 80 and name !~ '[[:cntrl:]]'),
  add constraint startups_one_liner_plain check (one_liner !~ '[[:cntrl:]]'),
  add constraint startups_location_plain check (location !~ '[[:cntrl:]]'),
  add constraint startups_website_length check (char_length(website) <= 2048);
