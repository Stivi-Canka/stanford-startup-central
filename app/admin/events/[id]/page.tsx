import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLoadError } from "@/components/admin/load-error";
import { AdminBackLink, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { EventDelete } from "@/components/admin/event-delete";
import { EventForm } from "@/components/admin/event-form";
import { formatEventRange } from "@/components/events/format";
import { buttonClass } from "@/components/paper/button";
import { H2, LABEL, SMALL } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { EVENT_COLUMNS, eventKindLabel, parseQuestions } from "@/lib/events";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit event | Admin", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

// /admin/events/<id>: edit an event, open its applications, or delete it.
export default function EditEventPage({ params }: Props) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="events" shape="form" back />}>
        <Content params={params} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const eventId = id.toLowerCase();
  await recordAdminView("view event", "events", eventId);

  const supabase = await createClient();
  const [{ data: event, error }, { count, error: countError }] = await Promise.all([
    supabase.from("events").select(EVENT_COLUMNS).eq("id", eventId).maybeSingle(),
    supabase.from("event_applications").select("id", { count: "exact", head: true }).eq("event_id", eventId),
  ]);
  if (error) console.error("Loading the event failed:", error.code, error.message);
  if (countError) console.error("Counting applications failed:", countError.code, countError.message);
  if (error) {
    return (
      <>
        <AdminTabs current="events" />
        <AdminLoadError title="Couldn't load this event" />
      </>
    );
  }
  if (!event) notFound();
  const applications = countError ? null : (count ?? 0);

  return (
    <>
      <AdminTabs current="events" />
      <AdminBackLink href="/admin/events">All events</AdminBackLink>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className={cn(H2, "[overflow-wrap:anywhere]")}>{event.title}</h2>
          <p className={cn(SMALL, "mt-1 flex flex-wrap items-baseline gap-x-4 text-ink-2")}>
            <span className={LABEL}>{eventKindLabel(event.kind)}</span>
            <span>{formatEventRange(event.starts_at, event.ends_at)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {event.published && (
            <Link href={`/events/${event.id}`} className={buttonClass({ variant: "quiet", size: "sm" })}>
              Public page
            </Link>
          )}
          <Link href={`/admin/events/${event.id}/applications`} className={buttonClass({ variant: "secondary", size: "sm" })}>
            Applications
            {applications !== null && (
              <span className="tabular-nums text-ink-2">{applications.toLocaleString("en-US")}</span>
            )}
          </Link>
        </div>
      </div>

      <EventForm
        event={{
          id: event.id,
          title: event.title,
          kind: event.kind,
          starts_at: event.starts_at,
          ends_at: event.ends_at,
          location: event.location,
          capacity: event.capacity,
          description: event.description,
          eligible_roles: event.eligible_roles,
          questions: parseQuestions(event.questions),
          applications_open: event.applications_open,
          applications_close_at: event.applications_close_at,
          published: event.published,
        }}
      />

      <EventDelete
        eventId={event.id}
        title={event.title}
        applicationCount={applications}
        className="mt-12 border-t border-rule pt-8"
      />
    </>
  );
}
