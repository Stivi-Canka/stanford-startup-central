import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { FOLLOWING_PATH } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { SharedAside } from "@/components/dashboard/shared-aside";
import { ViewerTabs } from "@/components/dashboard/viewer-tabs";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Following",
  description: "The startups you follow, newest first.",
};

// The startups an account follows, on every kind of dashboard. Investors also
// keep notes on each.
export default function FollowingPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabsNode={<ViewerTabs current="following" />}
        main={
          <Suspense fallback={<FollowingSkeleton />}>
            <Following />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <SharedAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Following() {
  const viewer = await requireViewer(FOLLOWING_PATH);
  return <FollowingView viewerId={viewer.id} retryHref={FOLLOWING_PATH} notes={viewer.role === "investor"} />;
}
