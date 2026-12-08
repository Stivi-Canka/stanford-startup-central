import { DOSSIER_PAPER } from "@/components/catalogue/styles";
import { DOSSIER_EMBLEM_SIZE } from "@/components/startups/dossier";
import { cn } from "@/lib/utils";

const BLOCK = "block rounded-sm bg-white/[0.06]";

/**
 * A dossier while it loads: the same sheet, tab, header, record column and
 * timeline as <Dossier>, with still placeholder blocks.
 */
export function DossierSkeleton({ variant, className }: { variant: "page" | "overlay"; className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        "relative rounded-md shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/[0.06]",
        DOSSIER_PAPER,
        variant === "overlay" ? "sm:mt-7" : "mt-7",
        className,
      )}
    >
      <span className="sr-only">Loading startup</span>
      <div aria-hidden="true">
        <span
          className={cn(
            DOSSIER_PAPER,
            "absolute -top-7 left-5 flex h-7 w-36 items-start rounded-t-md px-3 pt-[9px] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] sm:left-8",
            variant === "overlay" && "max-sm:hidden",
          )}
        >
          <span className={cn(BLOCK, "h-2.5 w-full")} />
        </span>
        <div className={cn("px-5 pt-7 sm:px-8 sm:pt-9", variant === "overlay" && "pr-16 sm:pr-20")}>
          <div className="flex items-start gap-4 sm:gap-6">
            <span className="block shrink-0 rounded-md bg-white/[0.05]" style={{ width: DOSSIER_EMBLEM_SIZE, height: DOSSIER_EMBLEM_SIZE }} />
            <div className="min-w-0 flex-1 pt-2">
              <span className={cn(BLOCK, "h-8 w-1/2 bg-white/[0.08]")} />
              <span className={cn(BLOCK, "mt-4 h-4 w-11/12")} />
              <span className={cn(BLOCK, "mt-2 h-4 w-2/3")} />
            </div>
          </div>
          <div className="mt-7 flex gap-3">
            <span className="block h-10 w-28 rounded-md bg-white/[0.08]" />
            <span className="block h-10 w-[8.75rem] rounded-md bg-white/[0.05]" />
          </div>
        </div>
        <div className="mt-8 border-t border-white/[0.08] md:grid md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 py-7 sm:px-8 md:grid-cols-1 md:border-r md:border-white/[0.08] md:pr-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i}>
                <span className={cn(BLOCK, "h-2.5 w-14")} />
                <span className={cn(BLOCK, "mt-2.5 h-3.5 w-24")} />
              </div>
            ))}
          </div>
          <div className="px-5 py-7 sm:px-8 md:pl-8">
            <span className={cn(BLOCK, "h-5 w-24 bg-white/[0.08]")} />
            <div className="mt-6 space-y-9 border-l border-white/10 pl-6">
              {[0, 1].map((i) => (
                <div key={i}>
                  <span className={cn(BLOCK, "h-2.5 w-20")} />
                  <span className={cn(BLOCK, "mt-2.5 h-4 w-1/2 bg-white/[0.08]")} />
                  <span className={cn(BLOCK, "mt-3 h-3.5 w-full")} />
                  <span className={cn(BLOCK, "mt-2 h-3.5 w-4/5")} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
