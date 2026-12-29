import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLookup } from "@/components/admin/account-lookup";
import { ADMIN_PATHS, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { H2, SMALL } from "@/components/paper/tokens";
import { requireAdmin } from "@/lib/admin";
import { cn } from "@/lib/utils";

// /admin/accounts: find one account by its exact email, and reset its
// two-factor when someone lost their authenticator. Both are audited.

export const metadata: Metadata = { title: "Accounts | Admin", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="accounts" title="Accounts" shape="lookup" />}>
        <Content />
      </Suspense>
    </AdminPage>
  );
}

async function Content() {
  const admin = await requireAdmin(ADMIN_PATHS.accounts);
  return (
    <>
      <AdminTabs current="accounts" />
      <div className="mb-6">
        <h2 className={H2}>Accounts</h2>
        <p className={cn(SMALL, "mt-1 text-ink-2")}>Look someone up to reset their two-factor.</p>
      </div>
      <AccountLookup adminId={admin.id} />
    </>
  );
}
