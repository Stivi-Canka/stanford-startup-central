import { DOSSIER_MARK_SIZE, DOSSIER_SHEET } from "@/components/paper/dossier";
import { Skeleton, SkeletonRow, SkeletonText } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";

/** A dossier while it loads: the same white sheet with calm static rule bars. No shimmer. */
export function DossierSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" className={cn(DOSSIER_SHEET, className)}>
      <span className="sr-only">Loading startup</span>
      <div aria-hidden="true">
        <div className="flex items-start gap-4 sm:gap-6">
          <span
            className="block shrink-0 rounded-paper bg-rule-strong/55 max-sm:!h-16 max-sm:!w-16"
            style={{ width: DOSSIER_MARK_SIZE, height: DOSSIER_MARK_SIZE }}
          />
          <div className="min-w-0 flex-1 pt-1.5">
            <Skeleton className="h-7 w-1/2" />
            <SkeletonText lines={2} lastLineWidth="78%" lineHeight="md" className="mt-3.5 max-w-[44ch]" />
          </div>
        </div>
        <div className="mt-5 flex gap-2 sm:mt-6 sm:gap-3">
          <Skeleton radius="control" tone="strong" className="h-9 w-24" />
          <Skeleton radius="control" className="h-9 w-28" />
        </div>
        <div className="mt-6 grid border-t border-rule sm:mt-8 lg:grid-cols-2 lg:gap-x-8">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonRow key={i} variant="record" />
          ))}
        </div>
        <Skeleton className="mt-8 h-5 sm:mt-10 w-28" />
      </div>
    </div>
  );
}
