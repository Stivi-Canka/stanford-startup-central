import { Check } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { BIG_NUMBER, LABEL, LINK, META, SMALL, TABULAR, TOUCH_LINK } from "./tokens";

// Profile completeness meter (DESIGN.md §6.6): Schibsted Grotesk tabular %
// readout (never Doto), paper track with gold fill bar, and optional checklist
// links pointing directly to missing profile fields.

export type MeterChecklistItem = {
  id?: string;
  label: string;
  done: boolean;
  /** Optional link to finish an incomplete item (e.g. "/dashboard/profile#resume"). */
  href?: string;
};

export type MeterProps = {
  /** Completion percentage (0–100; clamped and rounded). */
  value: number;
  /** Mono label shown above the bar. Default: "Profile completeness". */
  label?: string;
  /** Optional mono summary line under the track, e.g. "4 of 6" (omit once complete: the 100% says it). */
  summary?: string;
  /** Optional checklist items; incomplete items with `href` render as links. */
  items?: readonly MeterChecklistItem[];
  /** Show only incomplete checklist items. Default: false. */
  hideCompleted?: boolean;
  /** Slightly tighter sizing when nested inside ProfileCard. Default: false. */
  compact?: boolean;
  className?: string;
};

export function Meter({
  value,
  label = "Profile completeness",
  summary,
  items,
  hideCompleted = false,
  compact = false,
  className,
}: MeterProps) {
  const pct = Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : 0)));
  // A finished meter collapses to its summary: a list of struck-through steps is dead weight.
  const visibleItems = pct >= 100 ? [] : (items ?? []).filter((item) => (hideCompleted ? !item.done : true));

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={LABEL}>{label}</span>
        <span
          aria-hidden="true"
          className={cn(
            compact
              ? cn("font-sans text-[24px] font-bold leading-none tracking-[-0.02em] text-ink", TABULAR)
              : BIG_NUMBER,
            "shrink-0",
          )}
        >
          {pct}%
        </span>
      </div>

      <div
        role="meter"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${pct}%`}
        className="mt-2 h-1.5 w-full overflow-hidden rounded-paper bg-paper-back"
      >
        <div
          className="h-full bg-gold transition-[width] duration-200 ease-out motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>

      {summary && <p className={cn(META, "mt-2", TABULAR)}>{summary}</p>}

      {visibleItems.length > 0 && (
        // On touch each item is a 44px row, so the rows sit flush instead of 8px apart.
        <ul className="mt-3.5 space-y-2 border-t border-rule pt-3 [@media(pointer:coarse)]:space-y-0 [@media(pointer:coarse)]:pt-0">
          {visibleItems.map((item) => (
            <li key={item.id ?? item.label} className={cn(SMALL, "flex items-center gap-2 [@media(pointer:coarse)]:min-h-11")}>
              {item.done ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-ok" strokeWidth={1.5} />
                  <span className="min-w-0 text-ink-3 line-through decoration-rule-strong">
                    {item.label}
                    <span className="sr-only"> (completed)</span>
                  </span>
                </>
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className="mx-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-rule-strong"
                  />
                  {item.href ? (
                    <Link href={item.href} className={cn(LINK, SMALL, TOUCH_LINK, "min-w-0")}>
                      {item.label}
                    </Link>
                  ) : (
                    <span className="min-w-0 text-ink">{item.label}</span>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Alias for `Meter` when callers prefer an explicit name. */
export const CompletenessMeter = Meter;
