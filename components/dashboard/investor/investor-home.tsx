import { Suspense } from "react";
import { listFollowedFolders } from "@/components/dashboard/investor/following-data";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { investorTabs } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { getOwnInvestorProfile, type Viewer } from "@/lib/auth";
import { investorTypeLabel } from "@/lib/profiles";

// The investor's dashboard, rendered by /dashboard for investor accounts:
// shared 12-column workspace (8-col Following / Feed tabs + 4-col ProfileCard
// aside with investor profile details and Edit profile / Settings links).

export async function InvestorAside({ viewer }: { viewer: Viewer }) {
  const [profile, follows] = await Promise.all([
    getOwnInvestorProfile(viewer.id),
    listFollowedFolders(viewer.id),
  ]);

  const investorType = investorTypeLabel(profile?.investor_type);
  const firm = profile?.firm_name?.trim() || null;
  const count = follows.ok ? follows.data.length : null;

  const meta = [
    investorType ? { label: "Type", value: investorType } : null,
    firm ? { label: "Firm", value: firm } : null,
    count !== null ? { label: "Following", value: count === 1 ? "1 startup" : `${count} startups` } : null,
  ].filter((row): row is { label: string; value: string } => row !== null);

  return (
    <DashboardProfileCard
      viewer={viewer}
      meta={meta.length > 0 ? meta : undefined}
      links={[
        { href: "/dashboard/profile", label: "Edit profile" },
        { href: "/startups", label: "Browse startups" },
        { href: "/dashboard/account", label: "Settings" },
      ]}
    />
  );
}

export function InvestorHome({ viewer }: { viewer: Viewer }) {
  return (
    <DashboardWorkspace
      tabs={investorTabs("following")}
      tabsLabel="Investor dashboard"
      main={
        <Suspense fallback={<FollowingSkeleton />}>
          <FollowingView viewerId={viewer.id} retryHref="/dashboard" />
        </Suspense>
      }
      aside={
        <Suspense fallback={<InvestorAsideSkeleton />}>
          <InvestorAside viewer={viewer} />
        </Suspense>
      }
    />
  );
}
