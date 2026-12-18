import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { AdminPagination, clampPage, parsePage, TABLE, TABLE_SHELL, TD, TH, THEAD, TR } from "@/components/admin/admin-table";
import { formatEventRange } from "@/components/events/format";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { StatusTag } from "@/components/paper/marks";
import { H2, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { applicationsOpen, EVENT_COLUMNS, eventKindLabel, eventRolesLabel } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const PAGE_SIZE = 25;
const MAX_EVENTS = 200;

type SearchParams = Promise<{ page?: string | string[] }>;

// /admin/events: every event (admins read drafts too), newest start first,
// rendered in a unified operations table with URL pagination.
export default function AdminEventsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const requestedPage = parsePage(params.page);
  await recordAdminView("view events");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .order("starts_at", { ascending: false })
    .limit(MAX_EVENTS);
  if (error) console.error("Loading events failed:", error.code, error.message);
  const events = data ?? [];
  const published = events.filter((e) => e.published).length;

  const { page, totalPages, start, end } = clampPage(requestedPage, events.length, PAGE_SIZE);
  const pageEvents = events.slice(start, end);

  // One head count per event on the current page (no rows are read).
  const counts = await Promise.all(
    pageEvents.map(async (e) => {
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

  const hrefForPage = (p: number) => (p > 1 ? `/admin/events?page=${p}` : "/admin/events");

  return (
    <>
      <AdminTabs current="events" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className={H2}>Events</h2>
          {!error && (
            <p className={cn(META, TABULAR, "mt-1")}>
              {events.length.toLocaleString("en-US")} {events.length === 1 ? "event" : "events"} ·{" "}
              {published.toLocaleString("en-US")} published
            </p>
          )}
        </div>
        <Link href="/admin/events/new" className={buttonClass({ size: "sm" })}>
          <Plus aria-hidden="true" strokeWidth={1.5} />
          New event
        </Link>
      </div>

      {error ? (
        <EmptyState art="none" title="Events unavailable" message="Reload the page to try again." />
      ) : events.length === 0 ? (
        <EmptyState
          art="none"
          title="No events yet"
          message="Events stay drafts until published."
          action={
            <Link href="/admin/events/new" className={buttonClass({ variant: "secondary", size: "sm" })}>
              New event
            </Link>
          }
        />
      ) : (
        <>
          <div className={TABLE_SHELL}>
            <table className={TABLE}>
              <thead className={THEAD}>
                <tr>
                  <th scope="col" className={TH}>
                    Event
                  </th>
                  <th scope="col" className={TH}>
                    Schedule
                  </th>
                  <th scope="col" className={TH}>
                    Status
                  </th>
                  <th scope="col" className={TH}>
                    Applications
                  </th>
                  <th scope="col" className={cn(TH, "text-right")}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageEvents.map((e, i) => {
                  const open = applicationsOpen(e, now);
                  const count = counts[i];
                  return (
                    <tr key={e.id} className={TR}>
                      <td className={TD}>
                        <div className="min-w-[180px] space-y-1">
                          <Link
                            href={`/admin/events/${e.id}`}
                            className={cn(LINK, "font-semibold [overflow-wrap:anywhere]")}
                          >
                            {e.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusTag tone="default">{eventKindLabel(e.kind)}</StatusTag>
                            <span className={META}>{eventRolesLabel(e.eligible_roles)}</span>
                          </div>
                        </div>
                      </td>
                      <td className={cn(TD, "min-w-44 text-ink-2")}>{formatEventRange(e.starts_at, e.ends_at)}</td>
                      <td className={TD}>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusTag tone={e.published ? "ok" : "muted"}>
                            {e.published ? "Published" : "Draft"}
                          </StatusTag>
                          {/* A draft already says applications can't open. */}
                          {e.published && (
                            <StatusTag tone={open ? "ok" : "muted"}>
                              {open ? "Applications open" : "Applications closed"}
                            </StatusTag>
                          )}
                        </div>
                      </td>
                      <td className={cn(TD, TABULAR, "whitespace-nowrap")}>
                        <span className="font-semibold text-ink">{count.toLocaleString("en-US")}</span>
                        {e.capacity != null && (
                          <span className={cn(SMALL, "text-ink-3")}> / {e.capacity.toLocaleString("en-US")}</span>
                        )}
                      </td>
                      <td className={cn(TD, "whitespace-nowrap text-right")}>
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/events/${e.id}`}
                            className={buttonClass({ variant: "secondary", size: "xs" })}
                          >
                            Edit<span className="sr-only"> {e.title}</span>
                          </Link>
                          <Link
                            href={`/admin/events/${e.id}/applications`}
                            className={buttonClass({ variant: "secondary", size: "xs" })}
                          >
                            Applications<span className="sr-only"> to {e.title}</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalItems={events.length}
            pageSize={PAGE_SIZE}
            hrefForPage={hrefForPage}
          />
          {events.length === MAX_EVENTS && (
            <p className={cn(META, TABULAR, "mt-3")}>Showing the {MAX_EVENTS} latest events.</p>
          )}
        </>
      )}
    </>
  );
}
