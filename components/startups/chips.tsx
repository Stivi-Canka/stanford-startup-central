import { sectorLabel, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";

// Small labels for startups, shared by the cards and the detail page. All
// colours pass WCAG AA on the dark cards, by night and by day.

/** The startup's stage (Idea, Pre-seed, Seed, Series A+), or nothing if not given. */
export function StageChip({ stage, className }: { stage: string | null; className?: string }) {
  const label = stageLabel(stage);
  if (!label) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full border border-amber-200/35 px-2.5 py-0.5 text-xs font-medium text-amber-100", className)}>
      {label}
    </span>
  );
}

/** One sector tag. */
export function SectorTag({ sector, className }: { sector: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md bg-white/[0.07] px-2 py-0.5 text-xs text-zinc-200", className)}>
      {sectorLabel(sector)}
    </span>
  );
}

/** The startup's sector tags, or nothing if none. */
export function SectorTags({ sectors, className }: { sectors: string[]; className?: string }) {
  if (!sectors.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Sectors">
      {sectors.map((s) => (
        <li key={s}>
          <SectorTag sector={s} />
        </li>
      ))}
    </ul>
  );
}

/** A small gold "Raising" badge, shown only when the startup says it's raising. */
export function RaisingBadge({ raising, className }: { raising: boolean | null; className?: string }) {
  if (!raising) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-amber-300/15 px-2.5 py-0.5 text-xs font-medium text-amber-200", className)}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-300" />
      Raising
    </span>
  );
}
