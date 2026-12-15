import { FOLDER_GRID } from "@/components/dashboard/investor/states";
import { StartupFolderSkeleton } from "@/components/paper/folder";
import { Skeleton, SkeletonCard } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";

// Loading states for Opportunities, Matches and Discover (DESIGN.md §6.12):
// the section heading and intro line, then rows, cards or folders in their
// final geometry. Decorative inside one labelled status.

function HeadingPlaceholder() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-4 w-44" tone="strong" />
      <Skeleton className="mt-3 h-3.5 w-full max-w-[420px]" />
    </div>
  );
}

/** Opportunities: heading, three compact role rows. */
export function OpportunitiesSkeleton() {
  return (
    <div role="status" aria-label="Loading opportunities">
      <HeadingPlaceholder />
      <ul aria-hidden="true" className="mt-6 divide-y divide-rule border-y border-rule">
        {[0, 1, 2].map((i) => (
          <li key={i} className="flex items-start gap-3 py-4">
            <Skeleton radius="paper" tone="strong" className="h-10 w-10" />
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Matches: heading, two suggestion cards. */
export function MatchesSkeleton() {
  return (
    <div role="status" aria-label="Loading cofounder matches">
      <HeadingPlaceholder />
      <div aria-hidden="true" className="mt-6 space-y-4">
        <SkeletonCard showMedia lines={3} showFooter className="bg-paper-sheet" />
        <SkeletonCard showMedia lines={3} showFooter className="bg-paper-sheet max-sm:hidden" />
      </div>
    </div>
  );
}

/** Discover: heading, a row of folders. */
export function DiscoverSkeleton() {
  return (
    <div role="status" aria-label="Loading recommended startups">
      <HeadingPlaceholder />
      <ul aria-hidden="true" className={cn(FOLDER_GRID, "mt-6")}>
        {[0, 1].map((i) => (
          <li key={i} className={cn("flex flex-col", i === 1 && "max-sm:hidden")}>
            <StartupFolderSkeleton index={i} />
          </li>
        ))}
      </ul>
    </div>
  );
}
