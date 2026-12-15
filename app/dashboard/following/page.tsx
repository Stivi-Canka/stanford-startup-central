import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { FOLLOWING_PATH } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { StudentAside } from "@/components/dashboard/student/student-home";
import { ViewerTabs } from "@/components/dashboard/viewer-tabs";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { getViewer, hasProfileForRole, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Following",
  description: "The startups you follow, newest first.",
};

// Following tab shared by Student and Investor dashboards inside MastheadPage
// + 12-column DashboardWorkspace. Founders and un-onboarded users are redirected.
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
            <FollowingAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Following() {
  const viewer = await requireViewer(FOLLOWING_PATH);
  if (viewer.role !== "student" && viewer.role !== "investor") redirect("/dashboard");
  const onboarded = await hasProfileForRole(viewer.id, viewer.role);
  if (!onboarded) redirect("/onboarding");
  return <FollowingView viewerId={viewer.id} retryHref={FOLLOWING_PATH} notes={viewer.role === "investor"} />;
}

async function FollowingAside() {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (viewer.role === "student") return <StudentAside viewer={viewer} />;
  if (viewer.role === "investor") return <InvestorAside viewer={viewer} />;
  return null;
}
