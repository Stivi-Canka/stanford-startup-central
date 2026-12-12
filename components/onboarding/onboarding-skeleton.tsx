import { Skeleton, SkeletonText } from "@/components/paper/skeleton";

/** Static paper loading state inside CardPage while viewer/profile streams in. */
export function OnboardingSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading onboarding</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-1.5 w-full" tone="strong" />
            <Skeleton className="h-1.5 w-full" />
            <Skeleton className="h-1.5 w-full" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          <Skeleton className="h-7 w-48" />
          <SkeletonText lines={1} lastLineWidth="75%" />
        </div>
        <div className="space-y-5 pt-2">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton radius="control" className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton radius="control" className="h-10 w-full" />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <Skeleton radius="control" tone="strong" className="h-10 w-28" />
        </div>
      </div>
    </div>
  );
}
