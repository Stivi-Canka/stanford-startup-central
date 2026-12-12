"use client";

import { Check } from "lucide-react";
import { useId, type Ref } from "react";
import { cn } from "@/lib/utils";
import { FOCUS_WITHIN, LABEL, META } from "./tokens";

// Generalized N-option selectable radio card list (DESIGN.md). Extends the
// RoleChoice pattern cleanly to 2, 3, or more options with titles,
// descriptions, optional icons, and disabled / "Soon" options. Works inside
// plain <form> elements without JavaScript (native radio inputs submit `name`).

export type ChoiceIcon = React.ComponentType<{
  className?: string;
  strokeWidth?: number;
  "aria-hidden"?: boolean;
}>;

export type ChoiceOption<T extends string = string> = {
  value: T;
  title: string;
  description?: string;
  icon?: ChoiceIcon;
  /** Disables this option so it cannot be chosen. */
  disabled?: boolean;
  /** Renders a subtle "Soon" tag; non-interactive and never selectable or submitted. */
  soon?: boolean;
};

export type ChoiceListProps<T extends string = string> = {
  name?: string;
  legend: React.ReactNode;
  /** Keep the legend for screen readers only when a visible heading names the group. */
  hideLegend?: boolean;
  options: readonly ChoiceOption<T>[];
  /** Controlled selected value, or null for none. */
  value?: T | null;
  /** Uncontrolled initial value for plain forms. */
  defaultValue?: T | null;
  onChange?: (value: T) => void;
  /** Grid columns. "auto" uses 2 cols for 2 options, 3 cols on sm+ for 3, 2 cols on sm+ for 4+. */
  columns?: "auto" | 1 | 2 | 3;
  hint?: React.ReactNode;
  error?: string | null;
  disabled?: boolean;
  /** Attached to the first interactive radio so forms can focus the group on error. */
  firstInputRef?: Ref<HTMLInputElement>;
  className?: string;
};

function gridClass(columns: "auto" | 1 | 2 | 3, count: number) {
  if (columns === 1) return "grid-cols-1";
  if (columns === 2) return "grid-cols-1 sm:grid-cols-2";
  if (columns === 3) return "grid-cols-1 sm:grid-cols-3";
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-2";
  if (count === 3) return "grid-cols-1 sm:grid-cols-3";
  return "grid-cols-1 sm:grid-cols-2";
}

export function ChoiceList<T extends string = string>({
  name,
  legend,
  hideLegend = false,
  options,
  value,
  defaultValue,
  onChange,
  columns = "auto",
  hint,
  error,
  disabled = false,
  firstInputRef,
  className,
}: ChoiceListProps<T>) {
  const id = useId();
  const groupName = name ?? id;
  const errorId = `${id}-error`;
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const controlled = value !== undefined;
  const stacked = columns === 1;

  // Find the first interactive option so firstInputRef never lands on a disabled/soon card.
  const firstInteractiveIndex = options.findIndex((opt) => !opt.soon && !opt.disabled && !disabled);

  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled} aria-describedby={hintId}>
      <legend className={cn(LABEL, "mb-1.5", hideLegend && "sr-only")}>{legend}</legend>
      <p id={errorId} aria-live="polite" className={error ? "mb-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>

      <div className={cn("grid gap-3", gridClass(columns, options.length))}>
        {options.map((option, index) => {
          const labelId = `${id}-${option.value}-label`;
          const descriptionId = option.description ? `${id}-${option.value}-description` : undefined;
          const Icon = option.icon;
          const isSoon = Boolean(option.soon);
          const isDisabled = disabled || Boolean(option.disabled) || isSoon;

          if (isSoon) {
            return (
              <div
                key={option.value}
                aria-disabled="true"
                className={cn(
                  "relative flex min-w-0 cursor-not-allowed select-none rounded-paper border border-dashed border-rule-strong bg-paper-board/60 p-4 text-ink-3",
                  stacked ? "items-start gap-3" : "flex-col gap-1 pb-3.5",
                )}
              >
                {stacked ? (
                  <>
                    {Icon && <Icon aria-hidden={true} className="mt-0.5 h-5 w-5 shrink-0 text-ink-3" strokeWidth={1.5} />}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="text-[15px] font-semibold leading-[22px] text-ink-3">{option.title}</span>
                        <span className="rounded-paper border border-rule bg-paper-wash px-1.5 py-px font-mono text-[11px] font-medium leading-4 text-ink-3">
                          Soon
                        </span>
                      </span>
                      {option.description && (
                        <span className="mt-0.5 block text-sm leading-5 text-ink-3">{option.description}</span>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="mb-2 flex items-start justify-between gap-2">
                      {Icon ? <Icon aria-hidden={true} className="h-5 w-5 text-ink-3" strokeWidth={1.5} /> : <span />}
                      <span className="rounded-paper border border-rule bg-paper-wash px-1.5 py-px font-mono text-[11px] font-medium leading-4 text-ink-3">
                        Soon
                      </span>
                    </span>
                    <span className="text-[15px] font-semibold leading-[22px] text-ink-3">{option.title}</span>
                    {option.description && <span className="text-sm leading-5 text-ink-3">{option.description}</span>}
                  </>
                )}
              </div>
            );
          }

          const described = [descriptionId, error ? errorId : null].filter(Boolean).join(" ") || undefined;

          return (
            <label
              key={option.value}
              className={cn(
                "group relative flex min-w-0 select-none rounded-paper border bg-paper-board p-4 transition-colors duration-120 ease-out",
                stacked ? "items-start gap-3" : "flex-col gap-1 pb-3.5",
                FOCUS_WITHIN,
                isDisabled
                  ? "cursor-not-allowed border-dashed border-rule-strong bg-paper-wash text-ink-3"
                  : cn(
                      "cursor-pointer hover:border-field hover:bg-paper-sheet active:bg-paper-wash",
                      "has-[:checked]:border-ink has-[:checked]:bg-paper-sheet has-[:checked]:shadow-[inset_0_0_0_1px_var(--ink)]",
                      error ? "border-danger" : "border-rule-strong",
                    ),
              )}
            >
              <input
                ref={index === firstInteractiveIndex ? firstInputRef : undefined}
                type="radio"
                name={groupName}
                value={option.value}
                disabled={isDisabled}
                {...(controlled
                  ? { checked: value === option.value, onChange: () => onChange?.(option.value) }
                  : { defaultChecked: defaultValue === option.value, onChange: () => onChange?.(option.value) })}
                aria-labelledby={labelId}
                aria-describedby={described}
                className="sr-only"
              />

              {stacked ? (
                <>
                  {Icon && (
                    <Icon
                      aria-hidden={true}
                      className={cn(
                        "mt-0.5 h-5 w-5 shrink-0",
                        isDisabled ? "text-ink-3" : "text-ink-2 group-has-[:checked]:text-ink",
                      )}
                      strokeWidth={1.5}
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span
                      id={labelId}
                      className={cn("block text-[15px] font-semibold leading-[22px]", isDisabled ? "text-ink-3" : "text-ink")}
                    >
                      {option.title}
                    </span>
                    {option.description && (
                      <span
                        id={descriptionId}
                        className={cn("mt-0.5 block text-sm leading-5", isDisabled ? "text-ink-3" : "text-ink-2")}
                      >
                        {option.description}
                      </span>
                    )}
                  </span>
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-ink opacity-0 transition-opacity duration-120 group-has-[:checked]:opacity-100"
                    strokeWidth={1.5}
                  />
                </>
              ) : (
                <>
                  <span className="mb-2 flex items-start justify-between gap-2">
                    {Icon ? (
                      <Icon
                        aria-hidden={true}
                        className={cn(
                          "h-5 w-5",
                          isDisabled ? "text-ink-3" : "text-ink-2 group-has-[:checked]:text-ink",
                        )}
                        strokeWidth={1.5}
                      />
                    ) : (
                      <span />
                    )}
                    <Check
                      aria-hidden="true"
                      className="h-4 w-4 text-ink opacity-0 transition-opacity duration-120 group-has-[:checked]:opacity-100"
                      strokeWidth={1.5}
                    />
                  </span>
                  <span
                    id={labelId}
                    className={cn("text-[15px] font-semibold leading-[22px]", isDisabled ? "text-ink-3" : "text-ink")}
                  >
                    {option.title}
                  </span>
                  {option.description && (
                    <span
                      id={descriptionId}
                      className={cn("text-sm leading-5", isDisabled ? "text-ink-3" : "text-ink-2")}
                    >
                      {option.description}
                    </span>
                  )}
                </>
              )}
            </label>
          );
        })}
      </div>

      {hintId && (
        <p id={hintId} className={cn(META, "mt-1.5")}>
          {hint}
        </p>
      )}
    </fieldset>
  );
}
