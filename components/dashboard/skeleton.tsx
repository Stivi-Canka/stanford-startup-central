import { cn } from "@/lib/utils";

// The dashboard while the session loads (DESIGN.md §6.9: rule bars, no
// shimmer). The account type isn't known yet, so it draws only what every
// dashboard starts with: a heading and the first lines under it.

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
    <div role="status" aria-label="Loading">
      <div aria-hidden="true">
        <div className="flex h-[34px] items-center sm:h-10">
          <div className="h-7 w-64 max-w-full rounded-[1px] bg-rule" />
        </div>
        <SkeletonLine width="w-80" className="mt-4" />
        <SkeletonLine width="w-56" className="mt-1" />
      </div>
    </div>
  );
}
