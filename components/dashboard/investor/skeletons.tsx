import { cn } from "@/lib/utils";

// Static loading states for the investor pages (DESIGN.md §2.6: no shimmer),
// drawn with the same geometry as what they stand in for: the frame of an
// AppSection with its label in the top border, and rows divided by 1px lines.

const BLOCK = "rounded-sm bg-app-raised";

function Frame({ rows, children, className }: { rows: number; children: (i: number) => React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative rounded-[4px] bg-app-surface shadow-[inset_0_1px_0_rgb(255_255_255/0.09)]", className)}>
      <div className="border-b border-app-line px-4 py-3 sm:px-5">
        <div className={cn(BLOCK, "h-3 w-28")} />
      </div>
      <div className="divide-y divide-app-line pt-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i}>{children(i)}</div>
        ))}
      </div>
    </div>
  );
}

/** Stands in for an UpdateEntry. */
function EntryBlock({ excerpt, i }: { excerpt?: boolean; i: number }) {
  return (
    <div className="grid gap-x-6 gap-y-2 px-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)] sm:px-5">
      <div className="flex h-6 items-center">
        <div className={cn(BLOCK, "h-3 w-20")} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <div className={cn(BLOCK, "h-6 w-6")} />
          <div className={cn(BLOCK, "h-3.5", i % 2 ? "w-24" : "w-32")} />
        </div>
        <div className={cn(BLOCK, "mt-3.5 h-4", i % 2 ? "w-1/2" : "w-2/3")} />
        <div className="mt-3 space-y-2">
          <div className="h-3 w-full max-w-prose rounded-sm bg-app-surface" />
          <div className="h-3 w-5/6 max-w-prose rounded-sm bg-app-surface" />
          {!excerpt && <div className="h-3 w-2/5 rounded-sm bg-app-surface" />}
        </div>
      </div>
    </div>
  );
}

/** The investor's dashboard home: four tiles, then the latest updates. */
export function InvestorHomeSkeleton() {
  return (
    <div role="status" aria-label="Loading your startups">
      <div aria-hidden="true">
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-app-line bg-app-line min-[420px]:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-[132px] bg-app-surface" />
          ))}
        </div>
        <Frame rows={3} className="mt-12">
          {(i) => <EntryBlock excerpt i={i} />}
        </Frame>
      </div>
    </div>
  );
}

/** /dashboard/feed: a page of updates. */
export function FeedSkeleton() {
  return (
    <div role="status" aria-label="Loading updates">
      <div aria-hidden="true">
        <Frame rows={3}>{(i) => <EntryBlock i={i} />}</Frame>
      </div>
    </div>
  );
}

/** /dashboard/following: rows of followed startups. */
export function FollowingSkeleton() {
  return (
    <div role="status" aria-label="Loading the startups you follow">
      <div aria-hidden="true">
        <Frame rows={3}>
          {(i) => (
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:px-5">
              <div className={cn(BLOCK, "h-10 w-10")} />
              <div className="min-w-0">
                <div className={cn(BLOCK, "mt-1 h-4", i % 2 ? "w-28" : "w-40")} />
                <div className="mt-2.5 h-3 w-3/4 rounded-sm bg-app-surface" />
                <div className="mt-4 border-l border-app-line pl-3">
                  <div className="h-3 w-36 rounded-sm bg-app-surface" />
                  <div className={cn(BLOCK, "mt-2 h-3.5", i % 2 ? "w-1/3" : "w-1/2")} />
                </div>
              </div>
              <div className={cn(BLOCK, "col-start-2 h-9 w-24 sm:col-start-3 sm:row-start-1")} />
            </div>
          )}
        </Frame>
      </div>
    </div>
  );
}
