"use client";

import { Check } from "lucide-react";
import { useId, type Ref } from "react";
import { cn } from "@/lib/utils";
import { StatusTag } from "./marks";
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

      <div className={cn("grid gap-2 sm:gap-3", gridClass(columns, options.length))}>
        {options.map((option, index) => {
          const labelId = `${id}-${option.value}-label`;
          const descriptionId = option.description ? `${id}-${option.value}-description` : undefined;
          const Icon = option.icon;
          const isSoon = Boolean(option.soon);
          const isDisabled = disabled || Boolean(option.disabled) || isSoon;

          const described = [descriptionId, error ? errorId : null].filter(Boolean).join(" ") || undefined;
          const Wrapper = isSoon ? "div" : "label";
          return (
            <Wrapper
              key={option.value}
              aria-disabled={isDisabled || undefined}
              className={cn(
                "group relative grid min-w-0 select-none grid-cols-[1fr_auto] items-start gap-x-2 gap-y-1 rounded-control border p-3 transition-colors duration-120 ease-out sm:p-4",
                !stacked && "sm:content-start sm:gap-y-3",
                FOCUS_WITHIN,
                isDisabled
                  ? "cursor-not-allowed border-dashed border-rule-strong bg-paper-wash text-ink-3"
                  : cn(
                      "cursor-pointer bg-paper-sheet text-ink hover:border-ink hover:bg-paper-wash active:bg-paper-back",
                      "has-[:checked]:border-ink has-[:checked]:shadow-[inset_0_0_0_1px_var(--ink)]",
                      error ? "border-danger" : "border-field",
                    ),
              )}
            >
              {!isSoon && (
                <input
                  ref={index === firstInteractiveIndex ? firstInputRef : undefined}
                  type="radio"
                  name={groupName}
                  value={option.value}
                  disabled={isDisabled}
                  {...(controlled ? { checked: value === option.value } : { defaultChecked: defaultValue === option.value })}
                  onChange={() => onChange?.(option.value)}
                  aria-labelledby={labelId}
                  aria-describedby={described}
                  className="sr-only"
                />
              )}
              <span className="flex min-w-0 items-center gap-2">
                {Icon && <Icon aria-hidden={true} className="h-4 w-4 shrink-0" strokeWidth={1.5} />}
                <span id={labelId} className="text-base font-semibold leading-6">{option.title}</span>
              </span>
              {isSoon ? (
                <StatusTag tone="muted">Soon</StatusTag>
              ) : (
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-[18px] w-[18px] place-items-center rounded-full border border-field group-has-[:checked]:border-ink group-has-[:checked]:bg-ink"
                >
                  <Check className="h-3.5 w-3.5 text-paper-sheet opacity-0 group-has-[:checked]:opacity-100" strokeWidth={1.5} />
                </span>
              )}
              {option.description && (
                <span id={descriptionId} className="col-span-full text-sm leading-5 text-ink-2">
                  {option.description}
                </span>
              )}
            </Wrapper>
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
