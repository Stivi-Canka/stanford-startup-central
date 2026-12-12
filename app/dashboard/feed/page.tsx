import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { FeedSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { FEED_PATH, investorTabs } from "@/components/dashboard/investor/states";
import { FeedView } from "@/components/dashboard/investor/views";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { getViewer, requireViewer } from "@/lib/auth";
import { parseCursor } from "@/lib/follows-server";

export const metadata: Metadata = {
  title: "Feed",
  description: "Progress updates from the startups you follow, newest first.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The investor dashboard's Feed tab inside MastheadPage + 12-column
// DashboardWorkspace: updates from followed startups, newest first, 20 a page.
export default function FeedPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabs={investorTabs("feed")}
        tabsLabel="Investor dashboard"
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
  if (viewer.role !== "investor") redirect("/dashboard");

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
  if (!viewer || viewer.role !== "investor") return null;
  return <InvestorAside viewer={viewer} />;
}
