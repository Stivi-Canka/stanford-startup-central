import { PAPER, PRESSBOARD } from "@/components/archive/tokens";
import { DOSSIER_EMBLEM_SIZE } from "@/components/startups/dossier";
import { cn } from "@/lib/utils";

const BLOCK = "block rounded-sm bg-white/[0.07]";
const INK = "block rounded-sm bg-[#1a1c22]/[0.1]";

/**
 * A dossier while it loads: the same tab, cover, record column and paper
 * sheet as <Dossier>, with still placeholder blocks.
 */
export function DossierSkeleton({ variant, className }: { variant: "page" | "overlay"; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading startup</span>
      <div aria-hidden="true">
        <div className={cn("relative h-8", variant === "overlay" && "max-sm:hidden")}>
          <div
            className="absolute bottom-0 left-4 h-8 w-[min(50%,18rem)] sm:left-6"
            style={{ clipPath: "polygon(0 100%, 12px 3px, 15px 0, calc(100% - 15px) 0, calc(100% - 12px) 3px, 100% 100%)", backgroundColor: "#1c2438" }}
          />
        </div>
        <div className="overflow-hidden rounded-[4px]">
          <div className={cn("px-5 pb-7 pt-7 sm:px-8 sm:pt-8", variant === "overlay" && "pr-16 sm:pr-20")} style={{ ...PRESSBOARD, backgroundColor: "#1c2438" }}>
            <div className="flex items-start gap-4 sm:gap-6">
              <span className="block shrink-0 rounded-lg bg-white/[0.05]" style={{ width: DOSSIER_EMBLEM_SIZE, height: DOSSIER_EMBLEM_SIZE }} />
              <div className="min-w-0 flex-1 pt-1">
                <span className={cn(BLOCK, "h-8 w-1/2")} />
                <span className={cn(BLOCK, "mt-4 h-3 w-48")} />
              </div>
            </div>
            <span className={cn(BLOCK, "mt-6 h-4 w-11/12")} />
            <div className="mt-6 flex gap-3">
              <span className="block h-10 w-28 rounded-[3px] bg-white/[0.08]" />
              <span className="block h-10 w-[8.75rem] rounded-[3px] bg-white/[0.05]" />
            </div>
          </div>
          <div className="grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
            <div className="order-2 grid grid-cols-2 gap-x-6 gap-y-5 px-5 py-7 sm:px-8 md:order-1 md:grid-cols-1 md:px-6" style={{ backgroundColor: "#182033" }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <span className={cn(BLOCK, "h-2.5 w-14")} />
                  <span className={cn(BLOCK, "mt-2.5 h-3.5 w-24")} />
                </div>
              ))}
            </div>
            <div className="order-1 p-2.5 sm:p-4 md:order-2" style={{ backgroundColor: "#151b2b" }}>
              <div className={cn(PAPER, "px-5 pb-8 pt-6 sm:px-8")}>
                <span className={cn(INK, "h-5 w-24")} />
                {[0, 1].map((i) => (
                  <div key={i} className="mt-8">
                    <span className={cn(INK, "h-2.5 w-20")} />
                    <span className={cn(INK, "mt-2.5 h-4 w-1/2")} />
                    <span className={cn(INK, "mt-3 h-3.5 w-full")} />
                    <span className={cn(INK, "mt-2 h-3.5 w-4/5")} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
