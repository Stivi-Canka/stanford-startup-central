-- One read policy instead of two (the performance advisor's
-- multiple_permissive_policies): the same rows stay readable.
drop policy "Admins read investor applications" on public.investor_applications;
alter policy "People see their own investor applications" on public.investor_applications
  using ((select auth.uid()) = user_id or (select private.is_admin_aal2()));
