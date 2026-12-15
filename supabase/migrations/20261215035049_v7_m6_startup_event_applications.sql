-- Founders apply to events once per startup, so every teammate sees that
-- application's status, and the whole team hears the decision.

-- The caller's startup's event applications (status only, never the snapshot,
-- answers or who sent it).
create or replace function public.startup_event_applications()
returns table (
  application_id uuid,
  event_id uuid,
  event_title text,
  status text,
  created_at timestamptz,
  status_changed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.event_id, a.event_title, a.status, a.created_at, a.status_changed_at
  from public.event_applications a
  where a.as_role = 'founder'
    and a.startup_id is not null
    and private.is_startup_member(a.startup_id)
  order by a.created_at desc;
$$;
revoke all on function public.startup_event_applications() from public, anon, authenticated;
grant execute on function public.startup_event_applications() to authenticated;

-- Event decisions reach the applicant, and for a startup's application every teammate.
create or replace function private.event_applications_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status and new.status in ('accepted', 'waitlisted', 'not_selected') then
    insert into public.notifications (user_id, kind, event_application_id)
    select r.user_id, 'event_status', new.id
    from (
      select new.applicant_id as user_id
      union
      select m.user_id from public.startup_members m
      where new.as_role = 'founder' and new.startup_id is not null and m.startup_id = new.startup_id
    ) r
    where private.wants_in_app(r.user_id, 'intros');
  end if;
  return null;
end;
$$;
