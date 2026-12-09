import { StartupFolderSkeleton } from "@/components/paper/folder";
import { cn } from "@/lib/utils";
import { FOLDER_GRID } from "./states";

// Static loading states for the investor pages (no shimmer): the same
// geometry as what they stand in for, with rule bars in place of text.

const BAR = "rounded-[1px] bg-rule/80";

/** Following: a row of folder frames. */
export function FollowingSkeleton() {
  return (
    <div role="status" aria-label="Loading the startups you follow">
      <ul aria-hidden="true" className={FOLDER_GRID}>
        {[0, 1, 2].map((i) => (
          <li key={i} className={cn("flex flex-col", i === 2 && "max-lg:hidden", i === 1 && "max-sm:hidden")}>
            <StartupFolderSkeleton index={i} />
            <span className={cn(BAR, "mt-4 h-8 w-[86px] rounded-md bg-rule/60 [@media(pointer:coarse)]:h-11")} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Feed: rows of updates. */
export function FeedSkeleton() {
  return (
    <div role="status" aria-label="Loading updates">
      <ol aria-hidden="true" className="max-w-[880px] divide-y divide-rule border-y border-rule">
        {[0, 1, 2].map((i) => (
          <li key={i} className="py-6">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 shrink-0 rounded-[2px] bg-rule/60" />
              <span className={cn(BAR, "h-3.5", i % 2 ? "w-28" : "w-40")} />
              <span className={cn(BAR, "ml-auto h-3 w-20")} />
            </div>
            <div className={cn(BAR, "mt-5 h-4", i % 2 ? "w-1/2" : "w-2/3")} />
            <div className="mt-4 max-w-[66ch] space-y-3">
              <div className="h-3 w-full rounded-[1px] bg-rule/60" />
              <div className="h-3 w-5/6 rounded-[1px] bg-rule/60" />
              <div className="h-3 w-2/5 rounded-[1px] bg-rule/60" />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
