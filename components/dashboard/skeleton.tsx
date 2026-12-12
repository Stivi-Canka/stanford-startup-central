import { Skeleton, SkeletonCard, SkeletonRow } from "@/components/paper/skeleton";
import { GRID_12 } from "@/lib/layout";
import { cn } from "@/lib/utils";

// Static loading skeleton while the dashboard resolves the viewer's session
// and account type (DESIGN.md: calm paper rule bars, no shimmer). Mirrors the
// 12-column DashboardWorkspace geometry (8-col tabs + workspace, 4-col aside).

/** One line of text at its line height, as a rule-coloured bar of the given width. */
export function SkeletonLine({ width, line = "h-5", className }: { width: string; line?: string; className?: string }) {
  return (
    <div className={cn("flex items-center", line, className)}>
      <div className={cn("h-3 max-w-full rounded-[1px] bg-rule", width)} />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading your dashboard" className={cn(GRID_12, "items-start gap-y-10 lg:gap-y-0")}>
      <div aria-hidden="true" className="col-span-4 min-w-0 sm:col-span-8 lg:col-span-8">
        <div className="mb-8 flex gap-6 border-b border-rule pb-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="space-y-2">
          <SkeletonRow variant="record" />
          <SkeletonRow variant="record" />
          <SkeletonRow variant="record" />
          <SkeletonRow variant="record" />
        </div>
      </div>
      <div aria-hidden="true" className="col-span-4 min-w-0 sm:col-span-8 lg:col-span-4">
        <SkeletonCard showMedia lines={2} showFooter />
      </div>
    </div>
  );
}
