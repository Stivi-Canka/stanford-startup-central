import { DOSSIER_MARK_SIZE, DOSSIER_SHEET } from "@/components/paper/dossier";
import { cn } from "@/lib/utils";

const BAR = "block rounded-[1px] bg-rule/70";

/** A dossier while it loads: the same white sheet with still rule bars. No shimmer. */
export function DossierSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" className={cn(DOSSIER_SHEET, className)}>
      <span className="sr-only">Loading startup</span>
      <div aria-hidden="true">
        <div className="flex items-start gap-4 sm:gap-6">
          <span className="block shrink-0 rounded-[2px] bg-rule/50" style={{ width: DOSSIER_MARK_SIZE, height: DOSSIER_MARK_SIZE }} />
          <div className="min-w-0 flex-1 pt-2">
            <span className={cn(BAR, "h-7 w-1/2")} />
            <span className={cn(BAR, "mt-4 h-3.5 w-4/5")} />
          </div>
        </div>
        <div className="mt-6 flex gap-3 sm:pl-[112px]">
          <span className="block h-9 w-24 rounded-md bg-rule/50" />
          <span className="block h-9 w-28 rounded-md bg-rule/30" />
        </div>
        <div className="mt-10 grid border-t border-rule lg:grid-cols-2 lg:gap-x-10">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-4 border-b border-rule py-4 sm:grid-cols-[112px_minmax(0,1fr)]">
              <span className={cn(BAR, "h-2.5 w-14")} />
              <span className={cn(BAR, "h-3 w-2/3")} />
            </div>
          ))}
        </div>
        <span className={cn(BAR, "mt-12 h-5 w-28")} />
      </div>
    </div>
  );
}
