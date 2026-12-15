import type { Metadata } from "next";
import { Suspense } from "react";
import { ADMIN_PATHS, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { FilterLinks } from "@/components/admin/audit-filters";
import { AuditLog, type AuditRow } from "@/components/admin/audit-log";
import { EmptyState } from "@/components/paper/empty";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

// /admin/audit: the newest 200 entries of admin_audit_logs (admins read it
// through RLS), optionally filtered with an allowlisted ?action=.

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const LIMIT = 200;

/**
 * The filters. Writes are recorded by trigger as "<op> <table>" with the
 * table as target kind, so table filters match the target kind; the others
 * match the action's first word ("moderate hide_startup", "view audit log").
 */
const FILTERS = [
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

type SearchParams = Promise<{ action?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage context="Audit log">
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const filter: Filter | null = FILTERS.find((f) => f.key === params.action) ?? null;
  await recordAdminView("view audit log");

  const supabase = await createClient();
  let query = supabase
    .from("admin_audit_logs")
    .select("id, actor_id, action, target_kind, target_id, details, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMIT);
  if (filter) {
    query = "kind" in filter.match ? query.eq("target_kind", filter.match.kind) : query.like("action", `${filter.match.prefix} %`);
  }
  const { data, error } = await query;
  if (error) console.error("Loading the audit log failed:", error.code, error.message);
  const rows: AuditRow[] = data ?? [];

  return (
    <>
      <AdminTabs current="audit" />
      {!error && (
        <p className="mb-4 font-mono text-xs leading-4 text-ink-2">
          {rows.length >= LIMIT ? `Newest ${LIMIT} entries` : rows.length === 1 ? "1 entry" : `${rows.length} entries`}
        </p>
      )}
      <FilterLinks
        label="Filter the audit log"
        className="mb-6"
        links={[
          { href: ADMIN_PATHS.audit, label: "Everything", current: filter === null },
          ...FILTERS.map((f) => ({
            href: `${ADMIN_PATHS.audit}?action=${f.key}`,
            label: f.label,
            current: filter?.key === f.key,
          })),
        ]}
      />
      {error ? (
        <EmptyState title="The audit log didn't load" message="Reload the page to try again." />
      ) : (
        <AuditLog rows={rows} adminId={admin.id} filtered={filter !== null} />
      )}
    </>
  );
}
