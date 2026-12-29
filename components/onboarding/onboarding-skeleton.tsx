import { Skeleton, SkeletonField } from "@/components/paper/skeleton";

/**
 * Loading state inside the onboarding card: the step line, title and first
 * fields. The account type (2 or 3 steps) isn't known yet, so the track is one
 * undivided bar rather than a guess.
 */
export function OnboardingSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading onboarding…</span>
      <div aria-hidden="true">
        <div className="mb-2 flex h-4 items-center">
          <Skeleton className="h-2.5 w-20" />
        </div>
        <Skeleton className="h-1.5 w-full" />
        <div className="mt-2 flex h-4 items-center">
          <Skeleton className="h-2.5 w-12" />
        </div>
        <div className="mt-6 flex h-10 items-center">
          <Skeleton tone="strong" className="h-6 w-52" />
        </div>
        <div className="mt-2 flex h-5 items-center">
          <Skeleton className="h-3 w-40" />
        </div>
        <div className="mt-6 space-y-5">
          <SkeletonField />
          <SkeletonField />
          <SkeletonField />
        </div>
        <div className="mt-6 flex justify-end border-t border-rule pt-5">
          <Skeleton radius="control" tone="strong" className="h-10 w-24 [@media(pointer:coarse)]:h-11" />
        </div>
      </div>
    </div>
  );
}
