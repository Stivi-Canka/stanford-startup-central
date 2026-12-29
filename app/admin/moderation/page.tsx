import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoadError } from "@/components/admin/load-error";
import { ADMIN_PATHS, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { MODERATION_HEADING_ID, parsePage } from "@/components/admin/admin-table";
import { FilterLinks } from "@/components/admin/audit-filters";
import { ModerationQueue, type ReportItem } from "@/components/admin/moderation-queue";
import { H2, META, TABULAR } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

// /admin/moderation: the report queue (public.admin_report_queue, admins only,
// recorded in the audit log), open reports by default, ?all=1 for every report.

export const metadata: Metadata = { title: "Moderation | Admin", robots: { index: false, follow: false } };

type SearchParams = Promise<{ all?: string | string[]; page?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="moderation" title="Moderation" filters={2} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const rawAll = Array.isArray(params.all) ? params.all[0] : params.all;
  const includeClosed = rawAll === "1";
  const page = parsePage(params.page);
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
      <div className="mb-6">
        <h2 id={MODERATION_HEADING_ID} className={H2}>Moderation</h2>
        {!error && (
          <p className={cn(META, TABULAR, "mt-1")}>
            {openCount === 1 ? "1 open report" : `${openCount.toLocaleString("en-US")} open reports`}
            {includeClosed ? ` · ${reports.length.toLocaleString("en-US")} total` : ""}
          </p>
        )}
      </div>
      <FilterLinks
        label="Filter reports"
        className="mb-6"
        links={[
          { href: ADMIN_PATHS.moderation, label: "Open reports", current: !includeClosed },
          { href: `${ADMIN_PATHS.moderation}?all=1`, label: "All reports", current: includeClosed },
        ]}
      />
      {error ? (
        <AdminLoadError title="Couldn't load reports" />
      ) : (
        <ModerationQueue reports={reports} includeClosed={includeClosed} page={page} />
      )}
    </>
  );
}
