import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FollowingSkeleton } from "@/components/dashboard/investor/skeletons";
import { FOLLOWING_PATH, InvestorHeader } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Following",
  description: "The startups you follow, newest first.",
};

// The investor dashboard's Following tab: the startups an investor follows,
// newest follow first, as folders with Unfollow. Investor accounts only;
// others go to /dashboard.
export default function FollowingPage() {
  return (
    <div className="flex flex-col gap-10">
      <InvestorHeader current="following" />
      <Suspense fallback={<FollowingSkeleton />}>
        <Following />
      </Suspense>
    </div>
  );
}

async function Following() {
  const viewer = await requireViewer(FOLLOWING_PATH);
  if (viewer.role !== "investor") redirect("/dashboard");
  return <FollowingView viewerId={viewer.id} retryHref={FOLLOWING_PATH} />;
}
