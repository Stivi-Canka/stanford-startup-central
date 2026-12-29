import { AsideCardSkeleton } from "@/components/dashboard/skeleton";
import { StartupFolderSkeleton } from "@/components/paper/folder";
import { Skeleton, SkeletonRow } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";
import { FOLDER_GRID } from "./states";

// Loading states for the investor/student dashboard (DESIGN.md §6.12):
// composed from halftone dot-matrix Paper skeleton primitives matching the
// 8-col workspace and 4-col aside geometry.

/** Following: a 2-column row of folder frames inside the 8-col workspace. */
export function FollowingSkeleton() {
  return (
    <div role="status" aria-label="Loading the startups you follow">
      <ul aria-hidden="true" className={FOLDER_GRID}>
        {[0, 1].map((i) => (
          <li key={i} className={cn("flex flex-col", i === 1 && "max-sm:hidden")}>
            <StartupFolderSkeleton index={i} />
            <Skeleton radius="control" className="mt-4 h-8 w-[86px] [@media(pointer:coarse)]:h-11" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Feed: timeline rows matching FeedTimeline's 24px startup header and 112px date column. */
export function FeedSkeleton() {
  return (
    <div role="status" aria-label="Loading updates">
      <div aria-hidden="true" className="max-w-[880px] border-t border-rule">
        <SkeletonRow variant="list" showMedia />
        <SkeletonRow variant="list" showMedia />
        <SkeletonRow variant="list" showMedia />
      </div>
    </div>
  );
}

/** Aside ProfileCard placeholder while the viewer resolves. */
export function InvestorAsideSkeleton() {
  return (
    <div role="status" aria-label="Loading account summary">
      <AsideCardSkeleton rows={2} meter />
    </div>
  );
}
