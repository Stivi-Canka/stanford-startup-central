import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FeedSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { FEED_PATH } from "@/components/dashboard/investor/states";
import { FeedView } from "@/components/dashboard/investor/views";
import { SharedAside } from "@/components/dashboard/shared-aside";
import { ViewerTabs } from "@/components/dashboard/viewer-tabs";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { requireViewer } from "@/lib/auth";
import { parseCursor } from "@/lib/follows-server";

export const metadata: Metadata = {
  title: "Feed",
  description: "Progress updates from the startups you follow, newest first.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Updates from the startups an account follows, newest first, on every kind of
// dashboard.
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
            <SharedAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Feed({ searchParams }: { searchParams: SearchParams }) {
  const viewer = await requireViewer(FEED_PATH);
  const { before: rawBefore } = await searchParams;
  let before: string | null = null;
  if (rawBefore !== undefined) {
    before = parseCursor(rawBefore);
    // Not a cursor this page made: start again from the newest.
    if (!before) redirect(FEED_PATH);
  }

  return <FeedView viewerId={viewer.id} before={before} />;
}
