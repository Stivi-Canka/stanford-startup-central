import type { Metadata } from "next";
import { Suspense } from "react";
import { ADMIN_PATHS, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { FilterLinks } from "@/components/admin/audit-filters";
import { ModerationQueue, type ReportItem } from "@/components/admin/moderation-queue";
import { EmptyState } from "@/components/paper/empty";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

// /admin/moderation: the report queue (public.admin_report_queue, admins only,
// recorded in the audit log), open reports by default, ?all=1 for every report.

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

type SearchParams = Promise<{ all?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage context="Reports from members">
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const includeClosed = params.all === "1";
  await recordAdminView("view moderation queue");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_report_queue", { include_closed: includeClosed });
  if (error) console.error("Loading the report queue failed:", error.code, error.message);

  // The left joins can leave the target's columns null (deleted content).
  const reports: ReportItem[] = (data ?? []).map((r) => ({
    id: r.report_id,
    targetKind: r.target_kind,
    reason: r.reason,
    note: r.note?.trim() || null,
    status: r.status,
    createdAt: r.created_at,
    sameTarget: Math.max(1, r.same_target_reports ?? 1),
    startup:
      r.startup_id != null
        ? { name: r.startup_name ?? "", slug: r.startup_slug ?? "", listed: Boolean(r.startup_listed), hidden: Boolean(r.startup_hidden) }
        : null,
    update:
      r.update_id != null
        ? { title: r.update_title ?? "", body: r.update_body ?? "", hidden: Boolean(r.update_hidden) }
        : null,
    intro: r.intro_request_id != null ? { kind: r.intro_kind ?? "intro", note: r.intro_note?.trim() || null } : null,
  }));
  const openCount = reports.filter((r) => r.status === "open").length;

  return (
    <>
      <AdminTabs current="moderation" />
      {!error && (
        <p className="mb-4 font-mono text-xs leading-4 text-ink-2">
          {openCount === 1 ? "1 open report" : `${openCount.toLocaleString("en-US")} open reports`}
        </p>
      )}
      <FilterLinks
        label="Which reports"
        className="mb-6"
        links={[
          { href: ADMIN_PATHS.moderation, label: "Open reports", current: !includeClosed },
          { href: `${ADMIN_PATHS.moderation}?all=1`, label: "All reports", current: includeClosed },
        ]}
      />
      {error ? (
        <EmptyState title="The reports didn't load" message="Reload the page to try again." />
      ) : (
        <ModerationQueue reports={reports} includeClosed={includeClosed} />
      )}
    </>
  );
}
