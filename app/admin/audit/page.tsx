import type { Metadata } from "next";
import { Suspense } from "react";
import { ADMIN_PATHS, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { AdminPagination, parsePage } from "@/components/admin/admin-table";
import { FilterLinks } from "@/components/admin/audit-filters";
import { AuditLog, type AuditRow } from "@/components/admin/audit-log";
import { EmptyState } from "@/components/paper/empty";
import { H2, META, TABULAR } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

// /admin/audit: paginated admin_audit_logs (admins read through RLS),
// optionally filtered with an allowlisted ?action= and paginated via ?page=.

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const PAGE_SIZE = 50;

/**
 * The filters. Writes are recorded by trigger as "<op> <table>" with the
 * table as target kind, so table filters match the target kind; the others
 * match the action's first word ("moderate hide_startup", "view audit log").
 */
const FILTERS = [
  { key: "investor_applications", label: "Investors", match: { kind: "investor_applications" } },
  { key: "accounts", label: "Accounts", match: { kind: "accounts" } },
  { key: "events", label: "Events", match: { kind: "events" } },
  { key: "event_applications", label: "Applications", match: { kind: "event_applications" } },
  { key: "event_application_reviews", label: "Reviews", match: { kind: "event_application_reviews" } },
  { key: "startup_drafts", label: "Draft dossiers", match: { kind: "startup_drafts" } },
  { key: "moderate", label: "Moderation", match: { prefix: "moderate" } },
  { key: "claim", label: "Claims", match: { prefix: "claim" } },
  { key: "view", label: "Page views", match: { prefix: "view" } },
  { key: "read", label: "Data reads", match: { prefix: "read" } },
] as const;
type Filter = (typeof FILTERS)[number];

type SearchParams = Promise<{ action?: string | string[]; page?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="audit" title="Audit log" filters={11} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const rawAction = Array.isArray(params.action) ? params.action[0] : params.action;
  const filter: Filter | null = FILTERS.find((f) => f.key === rawAction) ?? null;
  const requestedPage = parsePage(params.page);
  await recordAdminView("view audit log");

  const supabase = await createClient();
  const buildQuery = (page: number) => {
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let query = supabase
      .from("admin_audit_logs")
      .select("id, actor_id, action, target_kind, target_id, details, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (filter) {
      query =
        "kind" in filter.match
          ? query.eq("target_kind", filter.match.kind)
          : query.like("action", `${filter.match.prefix} %`);
    }
    return query;
  };

  let { data, count, error } = await buildQuery(requestedPage);
  let page = requestedPage;
  // A page past the end: PostgREST answers 416 (PGRST103) when the offset is
  // beyond the exact count, or returns no rows. Find the last page and load it.
  if (requestedPage > 1 && (error?.code === "PGRST103" || (!error && !data?.length))) {
    let head = supabase.from("admin_audit_logs").select("id", { count: "exact", head: true });
    if (filter) {
      head = "kind" in filter.match ? head.eq("target_kind", filter.match.kind) : head.like("action", `${filter.match.prefix} %`);
    }
    const total = await head;
    page = Math.max(1, Math.ceil((total.count ?? 0) / PAGE_SIZE));
    ({ data, count, error } = await buildQuery(page));
  }
  const totalItems = count ?? (data?.length ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  if (error) console.error("Loading the audit log failed:", error.code, error.message);
  const rows: AuditRow[] = data ?? [];

  const hrefForPage = (p: number) => {
    const sp = new URLSearchParams();
    if (filter) sp.set("action", filter.key);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${ADMIN_PATHS.audit}?${qs}` : ADMIN_PATHS.audit;
  };

  return (
    <>
      <AdminTabs current="audit" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className={H2}>Audit log</h2>
          {!error && (
            <p className={cn(META, TABULAR, "mt-1")}>
              {totalItems === 1 ? "1 entry" : `${totalItems.toLocaleString("en-US")} entries`}
            </p>
          )}
        </div>
      </div>
      <FilterLinks
        label="Filter the audit log"
        className="mb-6"
        links={[
          { href: ADMIN_PATHS.audit, label: "All", current: filter === null },
          ...FILTERS.map((f) => ({
            href: `${ADMIN_PATHS.audit}?action=${f.key}`,
            label: f.label,
            current: filter?.key === f.key,
          })),
        ]}
      />
      {error ? (
        <EmptyState art="none" title="Audit log unavailable" message="Reload the page to try again." />
      ) : (
        <>
          <AuditLog rows={rows} adminId={admin.id} filtered={filter !== null} />
          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={PAGE_SIZE}
            hrefForPage={hrefForPage}
          />
        </>
      )}
    </>
  );
}
