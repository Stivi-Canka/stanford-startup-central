import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { FeedSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { FEED_PATH } from "@/components/dashboard/investor/states";
import { FeedView } from "@/components/dashboard/investor/views";
import { StudentAside } from "@/components/dashboard/student/student-home";
import { ViewerTabs } from "@/components/dashboard/viewer-tabs";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { getViewer, hasProfileForRole, requireViewer } from "@/lib/auth";
import { parseCursor } from "@/lib/follows-server";

export const metadata: Metadata = {
  title: "Feed",
  description: "Progress updates from the startups you follow, newest first.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Feed tab shared by Student and Investor dashboards inside MastheadPage +
// 12-column DashboardWorkspace: updates from followed startups, newest first.
export default function FeedPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabsNode={<ViewerTabs current="feed" />}
        main={
          <Suspense fallback={<FeedSkeleton />}>
            <Feed searchParams={searchParams} />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <FeedAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Feed({ searchParams }: { searchParams: SearchParams }) {
  const viewer = await requireViewer(FEED_PATH);
  if (viewer.role !== "student" && viewer.role !== "investor") redirect("/dashboard");
  const onboarded = await hasProfileForRole(viewer.id, viewer.role);
  if (!onboarded) redirect("/onboarding");

  const { before: rawBefore } = await searchParams;
  let before: string | null = null;
  if (rawBefore !== undefined) {
    before = parseCursor(rawBefore);
    // Not a cursor this page made: start again from the newest.
    if (!before) redirect(FEED_PATH);
  }

  return <FeedView viewerId={viewer.id} before={before} />;
}

async function FeedAside() {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (viewer.role === "student") return <StudentAside viewer={viewer} />;
  if (viewer.role === "investor") return <InvestorAside viewer={viewer} />;
  return null;
}
