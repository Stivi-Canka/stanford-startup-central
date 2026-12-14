import { DOSSIER_MARK_SIZE, DOSSIER_SHEET } from "@/components/paper/dossier";
import { Skeleton, SkeletonRow, SkeletonText } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";

/** A dossier while it loads: the same white sheet with halftone dot-matrix placeholders. */
export function DossierSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" className={cn(DOSSIER_SHEET, className)}>
      <span className="sr-only">Loading startup</span>
      <div aria-hidden="true">
        <div className="flex items-start gap-4 sm:gap-6">
          <Skeleton
            radius="paper"
            tone="strong"
            className="max-sm:!h-16 max-sm:!w-16"
            style={{ width: DOSSIER_MARK_SIZE, height: DOSSIER_MARK_SIZE }}
          />
          <div className="min-w-0 flex-1 pt-1">
            <Skeleton tone="strong" className="h-7 w-1/2 sm:h-9" />
            <SkeletonText lines={2} lastLineWidth="78%" lineHeight="md" className="mt-3 max-w-[44ch]" />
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
        <div className="mt-8 sm:mt-10">
          <Skeleton tone="strong" className="h-6 w-24" />
          <div className="mt-4 border-t border-rule">
            <SkeletonRow variant="list" showMedia={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
