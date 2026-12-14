import { Skeleton, SkeletonCard, SkeletonRow } from "@/components/paper/skeleton";
import { GRID_12 } from "@/lib/layout";
import { cn } from "@/lib/utils";

// Loading skeleton while the dashboard resolves the viewer's session and
// account type (DESIGN.md §6.12). Mirrors the 12-column DashboardWorkspace
// geometry (8-col tabs + workspace, 4-col aside) to avoid layout shift.

/** One line of text at its line height, as a halftone dot bar of the given width. */
export function SkeletonLine({ width, line = "h-5", className }: { width: string; line?: string; className?: string }) {
  return (
    <div className={cn("flex items-center", line, className)}>
      <Skeleton className={cn("h-3 max-w-full", width)} />
    </div>
  );
}

export function DashboardSkeleton({ profile = false }: { profile?: boolean }) {
  return (
    <div
      role="status"
      aria-label={profile ? "Loading your profile" : "Loading your dashboard"}
      className={cn(GRID_12, "items-start gap-y-10 lg:gap-y-0")}
    >
      <div aria-hidden="true" className="col-span-4 min-w-0 sm:col-span-8 lg:col-span-8">
        {profile ? (
          <div className="space-y-5 lg:rounded-paper lg:border lg:border-rule-strong lg:bg-paper-board lg:p-5">
            <Skeleton tone="strong" className="h-7 w-48" />
            <Skeleton className="h-4 w-2/3" />
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton radius="control" className="h-10 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="mb-8 flex h-10 items-center gap-6 border-b border-rule">
              <Skeleton tone="strong" className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div>
              {[0, 1, 2, 3].map((key) => (
                <SkeletonRow key={key} variant="record" />
              ))}
            </div>
          </>
        )}
      </div>
      <div aria-hidden="true" className="col-span-4 min-w-0 sm:col-span-8 lg:col-span-4">
        <SkeletonCard showMedia lines={2} showFooter />
      </div>
    </div>
  );
}
