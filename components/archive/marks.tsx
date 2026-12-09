import { STAGES, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { MONO } from "./tokens";

// The Archive's two marks: the stage track and the Raising label.

/**
 * The stage as a track of four segments (Idea, Pre-seed, Seed, Series A+),
 * filled in gold up to the current stage, with the stage's name in bold
 * beside it. The segments are decorative; the name carries the meaning.
 * `size`: "sm" on folders and lists, "lg" in the dossier near the name.
 * `tone`: "dark" on pressboard, "paper" on the sheet. Renders nothing for an
 * unknown or missing stage.
 */
export function StageTrack({
  stage,
  size = "sm",
  tone = "dark",
  label,
  className,
}: {
  stage: string | null;
  size?: "sm" | "lg";
  tone?: "dark" | "paper";
  /** Screen-reader text before the name, e.g. "Stage: ". */
  label?: string;
  className?: string;
}) {
  const name = stageLabel(stage);
  if (!name) return null;
  const level = STAGES.findIndex((s) => s.value === stage);
  const on = tone === "dark" ? "bg-[#e8c062]" : "bg-[#8a5a14]";
  const off = tone === "dark" ? "bg-white/[0.16]" : "bg-[#1a1c22]/[0.14]";
  return (
    <span className={cn("inline-flex items-center", size === "lg" ? "gap-3" : "gap-2", className)}>
      <span aria-hidden="true" className={cn("flex items-center", size === "lg" ? "gap-1" : "gap-[3px]")}>
        {STAGES.map((s, i) => (
          <span
            key={s.value}
            className={cn(size === "lg" ? "h-2 w-10 rounded-[2px]" : "h-[5px] w-4 rounded-[1px]", i <= level ? on : off)}
          />
        ))}
      </span>
      <span
        className={cn(
          "font-semibold",
          size === "lg" ? "text-base" : "text-xs",
          tone === "dark" ? "text-[#efe6d2]" : "text-[#1a1c22]",
        )}
      >
        {label && <span className="sr-only">{label}</span>}
        {name}
      </span>
    </span>
  );
}

/** "Raising": a solid gold label with dark text, in the mono face. */
export function RaisingLabel({ label = "Raising", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        MONO,
        "inline-flex shrink-0 items-center rounded-[2px] bg-[#e8c062] px-1.5 py-px text-[11px] font-semibold leading-4 text-[#1a1c22]",
        className,
      )}
    >
      {label}
    </span>
  );
}
