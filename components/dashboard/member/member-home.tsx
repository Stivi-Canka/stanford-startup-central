import { Suspense } from "react";
import { AccessBanner } from "@/components/access/access-banner";
import { listFollowedFolders } from "@/components/dashboard/investor/following-data";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { memberTabs } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { ROLES_HREF } from "@/lib/access";
import type { Viewer } from "@/lib/auth";

// The dashboard every account has: the startups it follows and their updates.
// It shows for accounts that hold no role yet, with what a chosen role is
// waiting on above the tabs' content.

export async function MemberAside({ viewer }: { viewer: Viewer }) {
  const follows = await listFollowedFolders(viewer.id);
  const count = follows.ok ? follows.data.length : null;
  return (
    <DashboardProfileCard
      viewer={viewer}
      meta={count !== null ? [{ label: "Following", value: count === 1 ? "1 startup" : `${count} startups` }] : undefined}
      links={[
        { href: ROLES_HREF, label: "Add a role" },
        { href: "/startups", label: "Browse startups" },
        { href: "/dashboard/account", label: "Settings" },
      ]}
    />
  );
}

export function MemberHome({ viewer }: { viewer: Viewer }) {
  return (
    <DashboardWorkspace
      tabs={memberTabs("following")}
      tabsLabel="Dashboard sections"
      main={
        <>
          <AccessBanner viewer={viewer} className="mb-8" />
          <Suspense fallback={<FollowingSkeleton />}>
            <FollowingView viewerId={viewer.id} retryHref="/dashboard" />
          </Suspense>
        </>
      }
      aside={
        <Suspense fallback={<InvestorAsideSkeleton />}>
          <MemberAside viewer={viewer} />
        </Suspense>
      }
    />
  );
}
