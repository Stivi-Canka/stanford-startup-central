import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { EventDelete } from "@/components/admin/event-delete";
import { EventForm } from "@/components/admin/event-form";
import { formatEventDates } from "@/components/admin/event-time";
import { buttonClass } from "@/components/paper/button";
import { GRID_12, H2 } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { EVENT_COLUMNS, eventKindLabel, parseQuestions } from "@/lib/events";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

// /admin/events/<id>: edit an event, open its applications, or delete it.
export default function EditEventPage({ params }: Props) {
  return (
    <AdminPage context="Edit event">
      <Suspense fallback={<AdminSkeleton />}>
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
  const [{ data: event, error }, { count }] = await Promise.all([
    supabase.from("events").select(EVENT_COLUMNS).eq("id", eventId).maybeSingle(),
    supabase.from("event_applications").select("id", { count: "exact", head: true }).eq("event_id", eventId),
  ]);
  if (error) console.error("Loading the event failed:", error.code, error.message);
  if (!event) notFound();
  const applications = count ?? 0;

  return (
    <>
      <AdminTabs current="events" />
      <Link href="/admin/events" className={buttonClass({ variant: "quiet", size: "sm", className: "-ml-3.5 mb-4" })}>
        <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
        All events
      </Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className={cn(H2, "[overflow-wrap:anywhere]")}>{event.title}</h2>
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm leading-5 text-ink-2">
            <span className="font-semibold text-ink">{eventKindLabel(event.kind)}</span>
            <span>{formatEventDates(event.starts_at, event.ends_at)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {event.published && (
            <Link href={`/events/${event.id}`} className={buttonClass({ variant: "quiet", size: "sm" })}>
              Public page
              <ArrowUpRight aria-hidden="true" strokeWidth={1.5} />
            </Link>
          )}
          <Link href={`/admin/events/${event.id}/applications`} className={buttonClass({ variant: "secondary", size: "sm" })}>
            Applications
            <span className="font-mono text-xs font-normal tabular-nums">{applications.toLocaleString("en-US")}</span>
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

      <div className={cn(GRID_12, "mt-12 border-t border-rule pt-8")}>
        <EventDelete
          eventId={event.id}
          title={event.title}
          applicationCount={applications}
          className="col-span-4 sm:col-span-8 lg:col-span-8 lg:col-start-5"
        />
      </div>
    </>
  );
}
