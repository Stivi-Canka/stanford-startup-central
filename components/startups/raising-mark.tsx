import { cn } from "@/lib/utils";

/** The small gold "Raising" mark (mosaic gold, DESIGN.md §1.2): a dot and the word. */
export function RaisingMark({ label = "Raising", className }: { label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-[#e8c062]", className)}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#e8c062] shadow-[0_0_6px_rgb(232_192_98/0.6)]" />
      {label}
    </span>
  );
}
