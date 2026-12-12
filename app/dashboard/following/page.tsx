import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { FOLLOWING_PATH, investorTabs } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { getViewer, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Following",
  description: "The startups you follow, newest first.",
};

// The investor dashboard's Following tab inside MastheadPage + 12-column
// DashboardWorkspace. Investor accounts only; others go to /dashboard.
export default function FollowingPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabs={investorTabs("following")}
        tabsLabel="Investor dashboard"
        main={
          <Suspense fallback={<FollowingSkeleton />}>
            <Following />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <FollowingAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Following() {
  const viewer = await requireViewer(FOLLOWING_PATH);
  if (viewer.role !== "investor") redirect("/dashboard");
  return <FollowingView viewerId={viewer.id} retryHref={FOLLOWING_PATH} />;
}

async function FollowingAside() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "investor") return null;
  return <InvestorAside viewer={viewer} />;
}
