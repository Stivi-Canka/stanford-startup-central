import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE, FOCUS, META } from "./tokens";

// Onboarding step progress indicator (DESIGN.md): reuses the horizontal
// segment rhythm of StageTrack (marks.tsx) — inked rectangular segments for
// completed and current steps, muted rule bars for upcoming steps, paired with
// a mono step readout and accessible aria-current="step".

export type StepItem = {
  id?: string;
  label: string;
  description?: string;
};

export type StepTrackProps = {
  steps: readonly StepItem[];
  /** 0-based index of the current active step. */
  current: number;
  /** Accessible landmark label. Default: "Progress". */
  ariaLabel?: string;
  /** Show step names below each bar. Default: true. */
  showLabels?: boolean;
  /** Optional handler to jump back to an already-completed step. */
  onStepSelect?: (index: number) => void;
  className?: string;
};

export function StepTrack({
  steps,
  current,
  ariaLabel = "Progress",
  showLabels = true,
  onStepSelect,
  className,
}: StepTrackProps) {
  if (steps.length === 0) return null;
  const active = Math.max(0, Math.min(current, steps.length - 1));
  const currentStep = steps[active];

  return (
    <nav aria-label={ariaLabel} className={cn("min-w-0", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-semibold leading-5 text-ink">
          {currentStep?.label}
        </span>
        <span className={cn(META, "shrink-0 tabular-nums")}>
          Step {active + 1} of {steps.length}
        </span>
      </div>

      <ol
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step, index) => {
          const state = index < active ? "completed" : index === active ? "current" : "upcoming";
          const canSelect = Boolean(onStepSelect && state === "completed");
          const bar = (
            <span
              aria-hidden="true"
              className={cn(
                "block h-1.5 w-full rounded-[1px] transition-colors duration-200 ease-paper motion-reduce:transition-none",
                state === "upcoming" ? "bg-rule-strong/60" : "bg-ink",
              )}
            />
          );

          const labelContent = showLabels && (
            <span
              className={cn(
                "mt-2 flex items-center gap-1 text-xs leading-4",
                state === "current"
                  ? "font-semibold text-ink"
                  : state === "completed"
                    ? "font-medium text-ink-2"
                    : "text-ink-3",
              )}
            >
              {state === "completed" && (
                <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={1.5} />
              )}
              <span className="truncate">{step.label}</span>
            </span>
          );

          const srStatus =
            state === "completed" ? " (completed)" : state === "current" ? " (current)" : " (upcoming)";

          return (
            <li
              key={step.id ?? `${step.label}-${index}`}
              aria-current={state === "current" ? "step" : undefined}
              className="min-w-0"
            >
              {canSelect ? (
                <button
                  type="button"
                  onClick={() => onStepSelect?.(index)}
                  className={cn(
                    "group block w-full rounded-paper text-left hover:opacity-80 active:opacity-65",
                    EASE,
                    FOCUS,
                  )}
                >
                  {bar}
                  {labelContent}
                  {!showLabels && <span className="sr-only">{step.label}</span>}
                  <span className="sr-only">{srStatus}</span>
                </button>
              ) : (
                <div className="min-w-0">
                  {bar}
                  {labelContent}
                  {!showLabels && <span className="sr-only">{step.label}</span>}
                  <span className="sr-only">{srStatus}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
