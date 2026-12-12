-- v2 private student resumes storage bucket (`resumes`).
--
-- Security design (mirrors 20261208193829_v1_security_fixes.sql):
-- - Private bucket (`public = false`), PDF only (`application/pdf`), max 5 MB.
-- - Immutable objects (no UPDATE policy): replacing a resume uploads a fresh
--   `<uid>/resume-<16 hex>.pdf` object, updates student_profiles, then deletes
--   the previous object.
-- - Every storage.objects policy explicitly qualifies `objects.name` and wraps
--   `(select auth.uid())` for InitPlan caching.
-- - Per-account object cap (< 5 files) enforced via SECURITY DEFINER helper
--   `private.own_resume_file_count()` with `set search_path = ''`.
-- - Owners download via short-lived (60s) signed URLs created server-side.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.own_resume_file_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
    from storage.objects o
   where o.bucket_id = 'resumes'
     and o.owner_id = (select auth.uid())::text
$$;

revoke all on function private.own_resume_file_count() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.own_resume_file_count() to authenticated;

create policy "Users can upload their own resumes"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and objects.name ~ ('^' || (select auth.uid())::text || '/resume-[0-9a-f]{16}\.pdf$')
    and private.own_resume_file_count() < 5
  );

create policy "Users can read their own resumes"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and objects.name ~ ('^' || (select auth.uid())::text || '/resume-[0-9a-f]{16}\.pdf$')
  );

create policy "Users can delete their own resumes"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and objects.name ~ ('^' || (select auth.uid())::text || '/resume-[0-9a-f]{16}\.pdf$')
  );
