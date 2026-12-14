import { BadgeCheck } from "lucide-react";
import { STAGES, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The Print's marks (DESIGN.md): the stage track, the solid gold Raising
// label, and a quiet paper tag for inline statuses ("Soon", "Draft", "Hidden").
// Plain components: identical on server and client. In forced colours (Windows
// High Contrast) the track keeps its inked and empty segments and the Raising
// label keeps an edge, in the system's colours.

/**
 * The stage as four segments (Idea, Pre-seed, Seed, Series A+), inked up to
 * the current stage, then the stage's name: bold on folders and lists, in the
 * record's value face in the dossier. The segments are decorative; the name
 * carries the meaning. Nothing for an unknown stage.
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
              "forced-colors:[forced-color-adjust:none]",
              i <= level
                ? "bg-ink forced-colors:bg-[CanvasText]"
                : "bg-rule-strong/60 forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
            )}
          />
        ))}
      </span>
      <span className={cn("text-ink", large ? "text-[15px] leading-[22px]" : "text-[13px] font-semibold leading-4")}>
        {label && <span className="sr-only">{label}</span>}
        {name}
      </span>
    </span>
  );
}

/** "Raising": solid gold with ink type, in mono. Never outlined (except in forced colours, where the fill is lost), no icon. */
export function RaisingLabel({ label = "Raising", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-paper bg-gold px-1.5 py-0.5 font-mono text-[11px] font-medium leading-4 text-ink forced-colors:border forced-colors:border-[CanvasText] forced-colors:px-[5px] forced-colors:py-px",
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

/**
 * Stanford-verified badge (DESIGN.md §6.11): quiet ink check on paper-sheet
 * with a hairline border (never gold; gold is reserved for Raising).
 */
export function VerifiedBadge({
  compact = false,
  className,
}: {
  /** Compact shows "Verified" visibly while keeping the full "Stanford-verified" accessible label. */
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      title="Confirmed Stanford email address"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-paper border border-rule-strong bg-paper-sheet px-1.5 py-px font-mono text-[11px] font-medium leading-4 text-ink",
        className,
      )}
    >
      <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={1.5} />
      {compact ? (
        <>
          <span aria-hidden="true">Verified</span>
          <span className="sr-only">Stanford-verified</span>
        </>
      ) : (
        <span>Stanford-verified</span>
      )}
    </span>
  );
}

/** Subtle mono "Hiring" stamp shown automatically on startups with open roles. */
export function HiringBadge({ className }: { className?: string }) {
  return (
    <PaperTag tone="default" className={cn("text-ink", className)}>
      Hiring
    </PaperTag>
  );
}
