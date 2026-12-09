import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FeedSkeleton } from "@/components/dashboard/investor/skeletons";
import { FEED_PATH, InvestorHeader } from "@/components/dashboard/investor/states";
import { FeedView } from "@/components/dashboard/investor/views";
import { requireViewer } from "@/lib/auth";
import { parseCursor } from "@/lib/follows-server";

export const metadata: Metadata = {
  title: "Feed",
  description: "Progress updates from the startups you follow, newest first.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The investor dashboard's Feed tab: updates from the startups an investor
// follows, newest first, 20 a page. "Show older" moves on with
// ?before=<created_at of the last update shown>. Investor accounts only;
// others go to /dashboard.
export default function FeedPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-10">
      <InvestorHeader current="feed" />
      <Suspense fallback={<FeedSkeleton />}>
        <Feed searchParams={searchParams} />
      </Suspense>
    </div>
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
