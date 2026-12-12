"use client";

import { Check, Loader2 } from "lucide-react";
import { useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS_WITHIN, LABEL, META } from "./tokens";

// Multi-select chip group (DESIGN.md): real checkboxes drawn as 36px chips
// (44px on touch), 6px control radius. Supports arrow-key navigation across
// enabled options, selection limits, error/success/loading states, and
// disabled "Soon" options that are non-interactive and never included in
// selected values.

export type ChipOption<T extends string = string> = {
  value: T;
  label: string;
  /** Disables this option so it cannot be toggled. */
  disabled?: boolean;
  /** Renders a subtle "Soon" tag; non-interactive and never included in selected values. */
  soon?: boolean;
};

export type ChipGroupProps<T extends string = string> = {
  /** Form field name (submitted only for checked, enabled options). */
  name?: string;
  legend: React.ReactNode;
  /** Keep the legend for screen readers only when a visible heading names the group. */
  hideLegend?: boolean;
  options: readonly ChipOption<T>[];
  /** Currently selected option values. Any "soon" values are ignored. */
  value: readonly T[];
  onChange?: (next: T[]) => void;
  /** Maximum number of selectable chips; disables unchosen chips once reached. */
  limit?: number;
  disabled?: boolean;
  loading?: boolean;
  hint?: React.ReactNode;
  error?: string | null;
  success?: string | null;
  className?: string;
};

export function ChipGroup<T extends string = string>({
  name,
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
  limit,
  disabled = false,
  loading = false,
  hint,
  error,
  success,
  className,
}: ChipGroupProps<T>) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const successId = !error && success ? `${id}-success` : undefined;
  const describedBy = [error ? errorId : null, successId, hintId].filter(Boolean).join(" ") || undefined;

  const inputRefs = useRef<Map<T, HTMLInputElement>>(new Map());

  const soonValues = new Set(options.filter((o) => o.soon).map((o) => o.value));
  const selected = value.filter((v) => !soonValues.has(v));
  const full = limit !== undefined && selected.length >= limit;
  const groupDisabled = disabled || loading;

  function toggle(optionValue: T, nextChecked: boolean) {
    if (groupDisabled || soonValues.has(optionValue)) return;
    if (nextChecked) {
      if (selected.includes(optionValue)) return;
      if (limit !== undefined && selected.length >= limit) return;
      onChange?.([...selected, optionValue]);
    } else {
      onChange?.(selected.filter((v) => v !== optionValue));
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;

    const enabledInputs = options
      .filter((opt) => !opt.soon && !opt.disabled && !groupDisabled && (selected.includes(opt.value) || !full))
      .map((opt) => inputRefs.current.get(opt.value))
      .filter((el): el is HTMLInputElement => Boolean(el && !el.disabled));

    if (enabledInputs.length === 0) return;
    const currentIndex = enabledInputs.findIndex((el) => el === document.activeElement);
    if (currentIndex === -1) return;

    event.preventDefault();
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % enabledInputs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + enabledInputs.length) % enabledInputs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = enabledInputs.length - 1;
    }
    enabledInputs[nextIndex]?.focus();
  }

  return (
    <fieldset
      className={cn("min-w-0", className)}
      disabled={groupDisabled}
      aria-busy={loading || undefined}
      aria-describedby={describedBy}
    >
      <legend className={cn("mb-1.5 flex w-full items-baseline justify-between gap-2", hideLegend && "sr-only")}>
        <span className={LABEL}>{legend}</span>
        <span className="inline-flex items-center gap-2">
          {loading && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 text-ink-3 motion-safe:animate-spin" strokeWidth={1.5} />}
          {limit !== undefined && (
            <span className={cn(META, "tabular-nums")}>
              {selected.length} / {limit}
            </span>
          )}
        </span>
      </legend>

      <div role="group" onKeyDown={handleKeyDown} className="flex flex-wrap gap-2">
        {options.map((option) => {
          if (option.soon) {
            return (
              <span
                key={option.value}
                aria-disabled="true"
                className="inline-flex h-9 cursor-not-allowed select-none items-center gap-1.5 rounded-control border border-dashed border-rule-strong bg-paper-board/60 px-3 text-sm font-medium text-ink-3 [@media(pointer:coarse)]:h-11"
              >
                <span>{option.label}</span>
                <span className="rounded-paper border border-rule bg-paper-wash px-1.5 py-px font-mono text-[11px] font-medium leading-4 text-ink-3">
                  Soon
                </span>
              </span>
            );
          }

          const checked = selected.includes(option.value);
          const itemDisabled = groupDisabled || Boolean(option.disabled) || (!checked && full);

          return (
            <label
              key={option.value}
              className={cn(
                "relative inline-flex h-9 select-none items-center gap-1.5 rounded-control border px-3 text-sm font-semibold transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11",
                FOCUS_WITHIN,
                itemDisabled
                  ? "cursor-not-allowed border-dashed border-rule-strong bg-paper-wash text-ink-3"
                  : checked
                    ? "cursor-pointer border-ink bg-ink text-paper-board hover:bg-ink-hover active:bg-ink-pressed"
                    : cn(
                        "cursor-pointer bg-paper-sheet text-ink hover:border-ink-2 hover:bg-paper-wash active:bg-paper-back",
                        error ? "border-danger" : "border-field",
                      ),
              )}
            >
              <input
                ref={(node) => {
                  if (node) inputRefs.current.set(option.value, node);
                  else inputRefs.current.delete(option.value);
                }}
                type="checkbox"
                name={name}
                value={option.value}
                checked={checked}
                disabled={itemDisabled}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => toggle(option.value, event.target.checked)}
                className="sr-only"
              />
              {checked && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />}
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>

      <div className={cn("min-w-0", (hint || error || success) && "mt-1.5")}>
        <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", !error && "hidden")}>
          {error}
        </p>
        {!error && success && (
          <p id={successId} aria-live="polite" className="flex items-center gap-1.5 text-sm leading-5 text-ok">
            <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span>{success}</span>
          </p>
        )}
        {hintId && (
          <p id={hintId} className={META}>
            {hint}
          </p>
        )}
      </div>
    </fieldset>
  );
}
