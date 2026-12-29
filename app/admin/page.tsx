import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import type { AuditRow } from "@/components/admin/audit-log";
import { OverviewTiles, type OverviewCounts } from "@/components/admin/overview-tiles";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { EVENT_DEFAULT_HOURS } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";

// /admin: live operations counts (investors to approve, open reports, upcoming events, new
// applications, draft dossiers waiting), quick actions, and last 10 audit rows.

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="overview" shape="overview" title="Operations" />}>
        <Content />
      </Suspense>
    </AdminPage>
  );
}

async function Content() {
  const admin = await requireAdmin();
  await recordAdminView("view admin overview");

  const supabase = await createClient();
  // createClient() awaited io(): reading the clock is fine from here.
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  // The public rule (eventEndMs in lib/events.ts): upcoming until ends_at, or
  // EVENT_DEFAULT_HOURS after starts_at when there is no end time.
  const cutoffIso = new Date(nowMs - EVENT_DEFAULT_HOURS * 3_600_000).toISOString();
  const [investors, reports, events, applications, drafts, recentAudit] = await Promise.all([
    supabase.rpc("admin_investor_queue", { include_decided: false }),
    // Admins can't read reports directly; the queue RPC is the only way (and is audited).
    supabase.rpc("admin_report_queue", { include_closed: false }),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .or(`ends_at.gte.${nowIso},and(ends_at.is.null,starts_at.gte.${cutoffIso})`),
    supabase.from("event_applications").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase
      .from("startup_drafts")
      .select("id", { count: "exact", head: true })
      .is("claimed_at", null)
      .eq("archived", false),
    supabase
      .from("admin_audit_logs")
      .select("id, actor_id, action, target_kind, target_id, details, created_at")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(10),
  ]);
  for (const [what, r] of [
    ["investor queue", investors],
    ["report queue", reports],
    ["upcoming events", events],
    ["applications", applications],
    ["drafts", drafts],
    ["recent audit", recentAudit],
  ] as const) {
    if (r.error) console.error(`Admin overview: loading ${what} failed:`, r.error.code, r.error.message);
  }

  const counts: OverviewCounts = {
    // Both queues return at most 500 rows.
    investors: investors.error ? null : { value: investors.data?.length ?? 0, capped: (investors.data?.length ?? 0) >= 500 },
    reports: reports.error ? null : { value: reports.data?.length ?? 0, capped: (reports.data?.length ?? 0) >= 500 },
    events: events.error || events.count === null ? null : { value: events.count, capped: false },
    applications: applications.error || applications.count === null ? null : { value: applications.count, capped: false },
    drafts: drafts.error || drafts.count === null ? null : { value: drafts.count, capped: false },
  };
  const recentRows: AuditRow[] = recentAudit.data ?? [];

  return (
    <>
      <AdminTabs current="overview" />
      <OverviewTiles
        counts={counts}
        recentActivity={recentRows}
        recentError={Boolean(recentAudit.error)}
        adminId={admin.id}
      />
    </>
  );
}
