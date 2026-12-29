import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { Suspense } from "react";
import { AdminLoadError } from "@/components/admin/load-error";
import { AdminBackLink, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { parsePage } from "@/components/admin/admin-table";
import {
  EventApplicationsTable,
  type AdminApplicationRow,
  type OtherReview,
  type OwnReview,
} from "@/components/admin/event-applications-table";
import { parseAnswers, parseEventSnapshot } from "@/components/admin/event-snapshot";
import { formatEventRange } from "@/components/events/format";
import { buttonClass } from "@/components/paper/button";
import { LoadFailed } from "@/components/paper/load-failed";
import { H2, LABEL, SMALL } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { eventKindLabel, isEventApplicationStatus, parseQuestions, type EventApplicationStatus } from "@/lib/events";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Applications | Admin", robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string | string[]; page?: string | string[] }>;
};

// /admin/events/<id>/applications: every application to an event, read
// through admin_event_applications() (admin-only, logged, gives emails and the
// review summary), with the viewer's own score and note on each and every
// other reviewer's, read only.
export default function EventApplicationsPage({ params, searchParams }: Props) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="events" back />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ params, searchParams }: Props) {
  const admin = await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const eventId = id.toLowerCase();
  const rawStatus = Array.isArray(query.status) ? query.status[0] : query.status;
  const status: EventApplicationStatus | null = isEventApplicationStatus(rawStatus) ? rawStatus : null;
  const page = parsePage(query.page);
  await recordAdminView("view event applications", "events", eventId);

  const supabase = await createClient();
  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, title, kind, starts_at, ends_at, capacity, questions")
    .eq("id", eventId)
    .maybeSingle();
  if (eventError) console.error("Loading the event failed:", eventError.code, eventError.message);
  if (eventError) {
    return (
      <>
        <AdminTabs current="events" />
        <AdminLoadError title="Couldn't load this event" />
      </>
    );
  }
  if (!event) notFound();

  const [{ data: rows, error }, { data: reviews, error: reviewsError }] = await Promise.all([
    supabase.rpc("admin_event_applications", { target_event_id: eventId }),
    supabase
      .from("event_application_reviews")
      .select("application_id, reviewer_id, score, note, updated_at, event_applications!inner(event_id)")
      .eq("event_applications.event_id", eventId)
      .order("created_at", { ascending: true }),
  ]);
  if (error) console.error("Loading event applications failed:", error.code, error.message);
  if (reviewsError) console.error("Loading reviews failed:", reviewsError.code, reviewsError.message);

  const applications: AdminApplicationRow[] = (rows ?? []).map((r) => ({
    id: r.application_id,
    email: r.email ?? "",
    asRole: r.as_role,
    status: isEventApplicationStatus(r.status) ? r.status : "submitted",
    createdAt: r.created_at,
    reviewCount: r.review_count ?? 0,
    averageScore: r.average_score == null ? null : Number(r.average_score),
    snapshot: parseEventSnapshot(r.applicant_snapshot),
    answers: parseAnswers(r.answers),
  }));
  // Every admin's review, grouped by application: the viewer's own (editable)
  // and everyone else's (read only).
  const ownReviews: Record<string, OwnReview> = {};
  const otherReviews: Record<string, OtherReview[]> = {};
  for (const r of reviews ?? []) {
    if (r.reviewer_id === admin.id) {
      ownReviews[r.application_id] = { score: r.score, note: r.note };
    } else {
      (otherReviews[r.application_id] ??= []).push({
        reviewerId: r.reviewer_id,
        score: r.score,
        note: r.note,
        updatedAt: r.updated_at,
      });
    }
  }

  return (
    <>
      <AdminTabs current="events" />
      <AdminBackLink href={`/admin/events/${event.id}`}>Edit event</AdminBackLink>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className={cn(LABEL, "mb-1 text-ink-2")}>Applications</p>
          <h2 className={cn(H2, "[overflow-wrap:anywhere]")}>{event.title}</h2>
          <p className={cn(SMALL, "mt-1 flex flex-wrap items-baseline gap-x-4 text-ink-2")}>
            <span className={LABEL}>{eventKindLabel(event.kind)}</span>
            <span>{formatEventRange(event.starts_at, event.ends_at)}</span>
          </p>
        </div>
        {/* A plain link: the route answers with a file download. Nothing to export until someone applies. */}
        {applications.length > 0 && (
          <a
            href={`/admin/events/${event.id}/export`}
            download
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            <Download aria-hidden="true" strokeWidth={1.5} />
            Export CSV
          </a>
        )}
      </div>

      {reviewsError && !error && (
        <LoadFailed className="mb-4">Couldn&apos;t load reviews. Try again before scoring.</LoadFailed>
      )}
      {error ? (
        <AdminLoadError title="Couldn't load applications" />
      ) : (
        <EventApplicationsTable
          eventId={event.id}
          capacity={event.capacity}
          questions={parseQuestions(event.questions)}
          applications={applications}
          ownReviews={ownReviews}
          otherReviews={otherReviews}
          status={status}
          page={page}
        />
      )}
    </>
  );
}
