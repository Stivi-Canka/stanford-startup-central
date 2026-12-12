import { Check } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { DOTO, LABEL, LINK, META } from "./tokens";

// Profile completeness meter (DESIGN.md): Doto big-number % readout, thin
// paper track with gold fill bar (the single accent), and optional checklist
// links pointing directly to missing profile items.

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
  /** Optional mono summary line under the track, e.g. "4 of 6 complete". */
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
            DOTO,
            // Black weight: at readout sizes Doto's bold dots antialias into pale rings.
            "shrink-0 font-black leading-none tabular-nums text-ink",
            compact ? "text-[32px]" : "text-[40px]",
          )}
        >
          {pct}
          {/* Doto has no clean percent sign: set it in mono, smaller, on the baseline. */}
          <span className="ml-0.5 font-mono text-base font-medium text-ink-2">%</span>
        </span>
      </div>

      <div
        role="meter"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${pct}%`}
        className="mt-2 h-2 w-full overflow-hidden rounded-paper border border-rule bg-paper-back"
      >
        <div
          className="h-full bg-gold transition-[width] duration-300 ease-paper motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>

      {summary && <p className={cn(META, "mt-2")}>{summary}</p>}

      {visibleItems.length > 0 && (
        <ul className="mt-3.5 space-y-2 border-t border-rule pt-3">
          {visibleItems.map((item) => (
            <li key={item.id ?? item.label} className="flex items-center gap-2 text-sm leading-5">
              {item.done ? (
                <>
                  <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ok" strokeWidth={1.5} />
                  <span className="min-w-0 text-ink-3 line-through decoration-rule-strong">
                    {item.label}
                    <span className="sr-only"> (completed)</span>
                  </span>
                </>
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-inset ring-field"
                  />
                  {item.href ? (
                    <Link href={item.href} className={cn(LINK, "min-w-0 text-sm leading-5")}>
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
