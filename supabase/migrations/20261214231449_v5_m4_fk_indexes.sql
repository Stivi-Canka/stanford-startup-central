-- Covering indexes for the Milestone 4 foreign keys (cascading deletes and joins).
create index intro_requests_responded_by_idx on public.intro_requests (responded_by);
create index notifications_intro_request_idx on public.notifications (intro_request_id);
create index notifications_startup_idx on public.notifications (startup_id);
create index reports_intro_request_idx on public.reports (intro_request_id);
create index reports_startup_idx on public.reports (startup_id);
create index reports_update_idx on public.reports (update_id);
create index startup_blocks_blocked_user_idx on public.startup_blocks (blocked_user_id);
create index startup_blocks_created_by_idx on public.startup_blocks (created_by);
create index startup_invites_created_by_idx on public.startup_invites (created_by);
create index startup_invites_used_by_idx on public.startup_invites (used_by);
