import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { formatEventDates } from "@/components/admin/event-time";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { PaperTag } from "@/components/paper/marks";
import { H2, H3, LINK, META } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { applicationsOpen, EVENT_COLUMNS, eventKindLabel, eventRolesLabel } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// /admin/events: every event (admins read drafts too), newest start first,
// with its state and how many applications it has.
export default function AdminEventsPage() {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton />}>
        <Content />
      </Suspense>
    </AdminPage>
  );
}

const MAX_EVENTS = 200;

async function Content() {
  await requireAdmin();
  await recordAdminView("view events");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .order("starts_at", { ascending: false })
    .limit(MAX_EVENTS);
  if (error) console.error("Loading events failed:", error.code, error.message);
  const events = data ?? [];

  // One head count per event (no rows are read).
  const counts = await Promise.all(
    events.map(async (e) => {
      const { count, error: countError } = await supabase
        .from("event_applications")
        .select("id", { count: "exact", head: true })
        .eq("event_id", e.id);
      if (countError) console.error("Counting applications failed:", countError.code, countError.message);
      return count ?? 0;
    }),
  );
  // createClient() has awaited io(), so reading the clock is safe here.
  const now = Date.now();
  const published = events.filter((e) => e.published).length;

  return (
    <>
      <AdminTabs current="events" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className={H2}>Events</h2>
          <p className="mt-1 text-[15px] leading-[22px] text-ink-2">Demo Days, dinners, panels and site visits, with their applications.</p>
          {!error && (
            <p className={cn(META, "mt-1")}>
              {events.length.toLocaleString("en-US")} {events.length === 1 ? "event" : "events"} · {published.toLocaleString("en-US")} published
            </p>
          )}
        </div>
        <Link href="/admin/events/new" className={buttonClass()}>
          <Plus aria-hidden="true" strokeWidth={1.5} />
          New event
        </Link>
      </div>

      {error ? (
        <p role="alert" className="text-[15px] leading-[22px] text-danger">
          Couldn&apos;t load the events. Refresh the page to try again.
        </p>
      ) : events.length === 0 ? (
        <EmptyState
          title="No events yet"
          message="Create the first one. It stays a draft until you publish it."
          action={
            <Link href="/admin/events/new" className={buttonClass({ variant: "secondary" })}>
              New event
            </Link>
          }
        />
      ) : (
        <ul className="border-t border-rule">
          {events.map((e, i) => {
            const open = applicationsOpen(e, now);
            const count = counts[i];
            return (
              <li key={e.id} className="grid gap-x-8 gap-y-3 border-b border-rule py-5 lg:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <h3 className={cn(H3, "[overflow-wrap:anywhere]")}>
                    <Link href={`/admin/events/${e.id}`} className={LINK}>
                      {e.title}
                    </Link>
                  </h3>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm leading-5 text-ink-2">
                    <span className="font-semibold text-ink">{eventKindLabel(e.kind)}</span>
                    <span>{formatEventDates(e.starts_at, e.ends_at)}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <PaperTag tone={e.published ? "ok" : "muted"}>{e.published ? "Published" : "Draft"}</PaperTag>
                    <PaperTag tone={open ? "ok" : "muted"}>{open ? "Applications open" : "Applications closed"}</PaperTag>
                    <span className={META}>Open to {eventRolesLabel(e.eligible_roles).toLowerCase()}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 lg:justify-end">
                  <p className="text-sm leading-5 text-ink-2">
                    <span className="font-mono tabular-nums text-ink">{count.toLocaleString("en-US")}</span>{" "}
                    {count === 1 ? "application" : "applications"}
                    {e.capacity != null && <span className="text-ink-3"> for {e.capacity.toLocaleString("en-US")} places</span>}
                  </p>
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/events/${e.id}`} className={buttonClass({ variant: "secondary", size: "xs" })}>
                      Edit<span className="sr-only"> {e.title}</span>
                    </Link>
                    <Link href={`/admin/events/${e.id}/applications`} className={buttonClass({ variant: "secondary", size: "xs" })}>
                      Applications<span className="sr-only"> to {e.title}</span>
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {events.length === MAX_EVENTS && (
        <p className={cn(META, "mt-4")}>Showing the {MAX_EVENTS} latest events.</p>
      )}
    </>
  );
}
