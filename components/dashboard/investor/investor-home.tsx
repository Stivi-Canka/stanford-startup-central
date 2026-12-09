import { Suspense } from "react";
import { FollowingSkeleton } from "@/components/dashboard/investor/skeletons";
import { InvestorHeader } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import type { Viewer } from "@/lib/auth";

// The investor's dashboard, rendered by /dashboard for investor accounts: the
// title, the Following / Feed tabs, and the Following tab's folders (the same
// view as /dashboard/following).

export function InvestorHome({ viewer }: { viewer: Viewer }) {
  return (
    <div className="flex flex-col gap-10">
      <InvestorHeader current="following" />
      <Suspense fallback={<FollowingSkeleton />}>
        <FollowingView viewerId={viewer.id} retryHref="/dashboard" />
      </Suspense>
    </div>
  );
}
