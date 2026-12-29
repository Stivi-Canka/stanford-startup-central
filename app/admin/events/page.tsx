import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { AdminLoadError } from "@/components/admin/load-error";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { AdminPagination, clampPage, parsePage, TABLE, TABLE_SHELL, TBODY, PHONE_ONLY, TD, TH, THEAD, TR } from "@/components/admin/admin-table";
import { formatEventRange } from "@/components/events/format";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { StatusTag } from "@/components/paper/marks";
import { H2, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { applicationsOpen, EVENT_COLUMNS, eventKindLabel, eventRolesLabel } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Events | Admin", robots: { index: false, follow: false } };

const PAGE_SIZE = 25;
const MAX_EVENTS = 200;

type SearchParams = Promise<{ page?: string | string[] }>;

// /admin/events: every event (admins read drafts too), newest start first,
// rendered in a unified operations table with URL pagination.
export default function AdminEventsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="events" title="Events" />}>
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
      return countError ? null : (count ?? 0);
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
        {/* With no events yet, the empty state below carries this action. */}
        {events.length > 0 && (
          <Link href="/admin/events/new" className={buttonClass({ size: "sm" })}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            New event
          </Link>
        )}
      </div>

      {error ? (
        <AdminLoadError title="Couldn't load events" />
      ) : events.length === 0 ? (
        <EmptyState
          art="none"
          title="No events yet"
          message="Events stay drafts until published."
          action={
            <Link href="/admin/events/new" className={buttonClass({ size: "sm" })}>
              <Plus aria-hidden="true" strokeWidth={1.5} />
              New event
            </Link>
          }
        />
      ) : (
        <>
          <div className={TABLE_SHELL}>
            <table role="table" className={TABLE}>
              <thead role="rowgroup" className={THEAD}>
                <tr role="row">
                  <th role="columnheader" scope="col" className={TH}>
                    Event
                  </th>
                  <th role="columnheader" scope="col" className={TH}>
                    Schedule
                  </th>
                  <th role="columnheader" scope="col" className={TH}>
                    Status
                  </th>
                  <th role="columnheader" scope="col" className={TH}>
                    Applications
                  </th>
                  <th role="columnheader" scope="col" className={cn(TH, "sm:text-right")}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup" className={TBODY}>
                {pageEvents.map((e, i) => {
                  const open = applicationsOpen(e, now);
                  const count = counts[i];
                  return (
                    <tr role="row" key={e.id} className={TR}>
                      <td role="cell" className={TD}>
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
                      <td role="cell" className={cn(TD, "min-w-44 text-ink-2")}>{formatEventRange(e.starts_at, e.ends_at)}</td>
                      <td role="cell" className={TD}>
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
                      <td role="cell" className={cn(TD, TABULAR, "whitespace-nowrap")}>
                        {count === null ? (
                          <span className="text-danger">Unavailable</span>
                        ) : (
                          <span className="font-semibold text-ink">{count.toLocaleString("en-US")}</span>
                        )}
                        {e.capacity != null && (
                          <span className={cn(SMALL, "text-ink-3")}> / {e.capacity.toLocaleString("en-US")}</span>
                        )}
                        <span className={cn("text-ink-2", PHONE_ONLY)}> {count === 1 && e.capacity == null ? "application" : "applications"}</span>
                      </td>
                      <td role="cell" className={cn(TD, "whitespace-nowrap sm:text-right")}>
                        <div className="inline-flex items-center sm:justify-end gap-2">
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
