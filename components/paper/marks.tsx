import { STAGES, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The Print's marks (DESIGN.md): the stage track, the solid gold Raising
// label, and a quiet paper tag for inline statuses ("Soon", "Draft", "Hidden").
// Plain components: identical on server and client.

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
    <span className={cn("inline-flex flex-wrap items-center", large ? "gap-x-3 gap-y-1" : "gap-x-2 gap-y-1", className)}>
      <span aria-hidden="true" className={cn("flex shrink-0 items-center", large ? "gap-1" : "gap-[3px]")}>
        {STAGES.map((s, i) => (
          <span
            key={s.value}
            className={cn(
              "block shrink-0 rounded-[1px]",
              large ? "h-1.5 w-4 sm:w-6" : "h-[5px] w-4",
              i <= level ? "bg-ink" : "bg-rule-strong/60",
            )}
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
        "inline-flex shrink-0 items-center rounded-paper bg-gold px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-4 text-ink",
        className,
      )}
    >
      {label}
    </span>
  );
}

export type PaperTagTone = "default" | "muted" | "ok" | "danger";

const TAG_TONES: Record<PaperTagTone, string> = {
  default: "border-rule-strong bg-paper-sheet text-ink-2",
  muted: "border-rule bg-paper-wash text-ink-3",
  ok: "border-ok/40 bg-paper-sheet text-ok",
  danger: "border-danger/40 bg-paper-sheet text-danger",
};

/** Small mono status stamp on paper (sentence case, hairline border, 2px radius). */
export function PaperTag({
  tone = "default",
  className,
  children,
}: {
  tone?: PaperTagTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-paper border px-1.5 py-px font-mono text-[11px] font-medium leading-4",
        TAG_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
