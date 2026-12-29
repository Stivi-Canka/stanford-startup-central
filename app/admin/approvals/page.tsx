import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoadError } from "@/components/admin/load-error";
import { ADMIN_PATHS, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { APPROVALS_HEADING_ID, parsePage } from "@/components/admin/admin-table";
import { FilterLinks } from "@/components/admin/audit-filters";
import { InvestorQueue, type InvestorApplicationItem } from "@/components/admin/investor-queue";
import { H2, META, TABULAR } from "@/components/paper/tokens";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

// /admin/approvals: investor applications (public.admin_investor_queue, admins
// with two-factor only, recorded in the audit log), pending ones by default,
// ?all=1 for every application.

export const metadata: Metadata = { title: "Approvals | Admin", robots: { index: false, follow: false } };

type SearchParams = Promise<{ all?: string | string[]; page?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="approvals" title="Approvals" filters={2} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin(ADMIN_PATHS.approvals);
  const params = await searchParams;
  const includeDecided = (Array.isArray(params.all) ? params.all[0] : params.all) === "1";

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_investor_queue", { include_decided: includeDecided });
  if (error) console.error("Loading the investor queue failed:", error.code, error.message);
  const items: InvestorApplicationItem[] = (data ?? []).map((row) => ({
    id: row.application_id,
    email: row.email,
    name: row.display_name,
    verified: row.stanford_verified,
    attempt: row.attempt,
    firm: row.firm_name,
    title: row.title,
    type: row.investor_type,
    linkedin: row.linkedin_url,
    website: row.website,
    status: row.status,
    reason: row.reason,
    createdAt: row.created_at,
    decidedAt: row.decided_at,
  }));
  const pending = items.filter((item) => item.status === "pending").length;

  return (
    <>
      <AdminTabs current="approvals" />
      <div className="mb-6">
        <h2 id={APPROVALS_HEADING_ID} className={H2}>Approvals</h2>
        {!error && (
          <p className={cn(META, TABULAR, "mt-1")}>
            {pending === 1 ? "1 investor waiting" : `${pending.toLocaleString("en-US")} investors waiting`}
          </p>
        )}
      </div>
      <FilterLinks
        label="Filter applications"
        className="mb-6"
        links={[
          { href: ADMIN_PATHS.approvals, label: "Waiting", current: !includeDecided },
          { href: `${ADMIN_PATHS.approvals}?all=1`, label: "All applications", current: includeDecided },
        ]}
      />
      {error ? (
        <AdminLoadError title="Couldn't load applications" />
      ) : (
        <InvestorQueue items={items} includeDecided={includeDecided} page={parsePage(params.page)} />
      )}
    </>
  );
}
