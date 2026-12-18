import { Suspense } from "react";
import { listFollowedFolders } from "@/components/dashboard/investor/following-data";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { investorTabs } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { Meter } from "@/components/paper/meter";
import { getOwnInvestorProfile, type Viewer } from "@/lib/auth";
import { investorCheckSizeLabel, investorCompleteness, investorTypeLabel } from "@/lib/profiles";

// The investor's dashboard, rendered by /dashboard for investor accounts:
// shared 12-column workspace (8-col Following / Feed tabs + 4-col ProfileCard
// aside with investor profile details, completeness Meter, and Edit profile /
// Browse startups / Settings links).

export async function InvestorAside({ viewer }: { viewer: Viewer }) {
  const [profile, follows] = await Promise.all([
    getOwnInvestorProfile(viewer.id),
    listFollowedFolders(viewer.id),
  ]);

  const completeness = investorCompleteness(profile);
  const investorType = investorTypeLabel(profile?.investor_type);
  const firm = profile?.firm_name?.trim() || null;
  const checkSize = investorCheckSizeLabel(profile?.check_size);
  const count = follows.ok ? follows.data.length : null;
  const multiRole = viewer.roles.length > 1;
  const meterItems = multiRole
    ? completeness.items.map((item) => ({
        ...item,
        href: item.href.replace("/dashboard/profile#", "/dashboard/profile?role=investor#"),
      }))
    : completeness.items;

  // Only what the card adds: the masthead line shows the firm, or the investor
  // type when there is no firm, so that row is left out here.
  const meta = [
    firm && investorType ? { label: "Type", value: investorType } : null,
    checkSize ? { label: "Check size", value: checkSize } : null,
    count !== null ? { label: "Following", value: count === 1 ? "1 startup" : `${count} startups` } : null,
  ].filter((row): row is { label: string; value: string } => row !== null);

  return (
    <DashboardProfileCard
      viewer={viewer}
      meta={meta.length > 0 ? meta : undefined}
      meter={
        <Meter
          value={completeness.percent}
          compact
          summary={
            completeness.completed === completeness.total
              ? undefined
              : `${completeness.completed} of ${completeness.total}`
          }
          items={meterItems}
          hideCompleted={completeness.completed < completeness.total}
        />
      }
      links={[
        { href: multiRole ? "/dashboard/profile?role=investor" : "/dashboard/profile", label: "Edit profile" },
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
      tabsLabel="Dashboard sections"
      main={
        <Suspense fallback={<FollowingSkeleton />}>
          <FollowingView viewerId={viewer.id} retryHref="/dashboard" notes />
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
