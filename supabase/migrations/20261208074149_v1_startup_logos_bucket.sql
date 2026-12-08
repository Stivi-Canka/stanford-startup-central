-- Startup logos: a public bucket, so logos load by URL without signing.
-- PNG, JPEG or WebP only (no SVG), at most 1 MB. Files live under the
-- startup's id ("<startup id>/<file>"); only that startup's owner can add,
-- see the listing of, or delete files in its folder. Nobody can overwrite a
-- file (no UPDATE policy): a new logo is a new file, and the old one is removed.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('startup-logos', 'startup-logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp']);

create policy "Startup owners can upload logos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'startup-logos'
    and array_length(storage.foldername(name), 1) = 1
    and lower(storage.extension(name)) in ('png', 'jpg', 'webp')
    and exists (
      select 1 from public.startups s
       where s.id::text = (storage.foldername(name))[1] and s.created_by = (select auth.uid())
    )
  );

-- Needed to delete (the Storage API reads the row first). Owners only, their folder only,
-- so the public bucket can't be listed.
create policy "Startup owners can see their logo files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'startup-logos'
    and exists (
      select 1 from public.startups s
       where s.id::text = (storage.foldername(name))[1] and s.created_by = (select auth.uid())
    )
  );

create policy "Startup owners can delete logos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'startup-logos'
    and exists (
      select 1 from public.startups s
       where s.id::text = (storage.foldername(name))[1] and s.created_by = (select auth.uid())
    )
  );
