import { STAGES, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The Print's two marks (DESIGN.md §6.12, §6.14): the stage track and the
// Raising label. Plain components: they render the same on the server and in
// client components (the editor's live folder).

/**
 * The stage as four segments (Idea, Pre-seed, Seed, Series A+), inked up to
 * the current stage, then the stage's name in bold. The segments are
 * decorative; the name carries the meaning. Nothing for an unknown stage.
 */
export function StageTrack({
  stage,
  size = "sm",
  label,
  className,
}: {
  stage: string | null;
  /** "sm" on folders and lists, "lg" in the dossier's record. */
  size?: "sm" | "lg";
  /** Screen-reader text before the name, e.g. "Stage: ". */
  label?: string;
  className?: string;
}) {
  const name = stageLabel(stage);
  if (!name) return null;
  const level = STAGES.findIndex((s) => s.value === stage);
  const large = size === "lg";
  return (
    <span className={cn("inline-flex items-center", large ? "gap-3" : "gap-2", className)}>
      <span aria-hidden="true" className={cn("flex items-center", large ? "gap-1" : "gap-[3px]")}>
        {STAGES.map((s, i) => (
          <span
            key={s.value}
            className={cn(large ? "h-2 w-7 rounded-[1px] sm:w-10" : "h-[5px] w-4 rounded-[1px]", i <= level ? "bg-ink" : "bg-rule")}
          />
        ))}
      </span>
      <span className={cn("font-semibold text-ink", large ? "text-base leading-6" : "text-[13px] leading-4")}>
        {label && <span className="sr-only">{label}</span>}
        {name}
      </span>
    </span>
  );
}

/** "Raising": solid gold with ink type, in mono. Never outlined, no icon. */
export function RaisingLabel({ label = "Raising", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[2px] bg-gold px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-4 text-ink",
        className,
      )}
    >
      {label}
    </span>
  );
}
