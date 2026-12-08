import { STAGES, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";

/**
 * A startup's stage as its label after a small four-dot meter (one dot per
 * stage, filled up to this one), so stages compare at a glance across the
 * grid. The dots are decorative; the label carries the meaning. Renders
 * nothing for an unknown or missing stage.
 */
export function StageMeter({ stage, className }: { stage: string | null; className?: string }) {
  const label = stageLabel(stage);
  if (!label) return null;
  const level = STAGES.findIndex((s) => s.value === stage);
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        {STAGES.map((s, i) => (
          <span
            key={s.value}
            className={cn("h-[5px] w-[5px] rounded-full", i <= level ? "bg-[#d9c3a0]" : "bg-white/[0.14]")}
          />
        ))}
      </span>
      {label}
    </span>
  );
}
