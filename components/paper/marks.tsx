import { BadgeCheck } from "lucide-react";
import { STAGES, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { STAMP } from "./tokens";

// Shared marks and status tags (DESIGN.md §3.3, §4, §6.11):
// - StageTrack: four-segment stage bar + stage label.
// - StatusTag (alias: Badge): ONE unified <= 13px mono status label
//   with consistent 2px paper radius, 1px border, and padding sitewide.
// - RaisingLabel, HiringBadge, VerifiedBadge: built on StatusTag so every badge
//   shares identical height, radius, padding, and typography.

export type StatusTagTone = "default" | "muted" | "ink" | "ok" | "danger" | "gold";

const STATUS_TAG_TONES: Record<StatusTagTone, string> = {
  default: "border-rule-strong bg-paper-sheet text-ink-2",
  muted: "border-rule bg-paper-wash text-ink-3",
  ink: "border-rule-strong bg-paper-sheet text-ink",
  ok: "border-ok/40 bg-paper-sheet text-ok",
  danger: "border-danger/40 bg-paper-sheet text-danger",
  gold: "border-transparent bg-gold text-ink forced-colors:border-[CanvasText]",
};

/** Class builder for the single unified status tag primitive (12/16 mono, 2px radius, 1px border). */
export function statusTagClass(tone: StatusTagTone = "default", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-paper border px-2 py-0.5",
    STAMP,
    STATUS_TAG_TONES[tone],
    className,
  );
}

export type StatusTagProps = {
  tone?: StatusTagTone;
  /** Optional leading icon (rendered at 14px / stroke 1.5). */
  icon?: React.ReactNode;
  title?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Single shared status and type label primitive sitewide (DESIGN.md §4, §6.11):
 * "Applications open", "Applications closed", "Hiring", "Listed", "Draft",
 * "Hidden", "Raising", role/event kind labels, etc. Strictly 12/16 IBM Plex
 * Mono (<= 13px) with uniform 2px paper radius, 1px border, and padding.
 */
export function StatusTag({ tone = "default", icon, title, className, children }: StatusTagProps) {
  return (
    <span title={title} className={statusTagClass(tone, className)}>
      {icon}
      {children}
    </span>
  );
}

/** Alias for `StatusTag`. */
export const Badge = StatusTag;

/**
 * Four-segment stage track (Idea, Pre-seed, Seed, Series A+), inked up to
 * the current stage, followed by the stage name. The segments are decorative;
 * the name carries the meaning. Renders nothing for an unknown stage.
 */
export function StageTrack({
  stage,
  size = "sm",
  label,
  className,
}: {
  stage: string | null;
  /** "sm" on folders and lists, "lg" in the dossier record. */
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
      <span className={cn("text-ink", large ? "text-base leading-6" : "text-sm font-semibold leading-5")}>
        {label && <span className="sr-only">{label}</span>}
        {name}
      </span>
    </span>
  );
}

/** "Raising": solid gold fill with ink text. Gold is reserved strictly for Raising. */
export function RaisingLabel({ label = "Raising", className }: { label?: string; className?: string }) {
  return (
    <StatusTag tone="gold" className={className}>
      {label}
    </StatusTag>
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
    <StatusTag
      tone="ink"
      title="Confirmed Stanford email address"
      icon={<BadgeCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={1.5} />}
      className={className}
    >
      {compact ? (
        <>
          <span aria-hidden="true">Verified</span>
          <span className="sr-only">Stanford-verified</span>
        </>
      ) : (
        <span>Stanford-verified</span>
      )}
    </StatusTag>
  );
}

/** "Approved investor": an admin checked who they are and where they invest (docs/permissions.md). */
export function ApprovedInvestorBadge({ className }: { className?: string }) {
  return (
    <StatusTag
      tone="ink"
      title="Reviewed by the Stanford Founders Club"
      icon={<BadgeCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={1.5} />}
      className={className}
    >
      Approved investor
    </StatusTag>
  );
}

/** Mono "Hiring" status tag shown automatically on startups with open roles. */
export function HiringBadge({ className }: { className?: string }) {
  return (
    <StatusTag tone="ink" className={className}>
      Hiring
    </StatusTag>
  );
}
