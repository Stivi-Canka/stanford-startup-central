import { Check } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS, FOCUS_WITHIN, LABEL, META } from "./tokens";

// Inputs and forms (DESIGN.md): mono labels above, white fields with a 1px
// field border and 6px control radius, hints, character/word counters, errors
// and confirmations linked with aria-describedby.

/** A single-line input: 40px (44 on touch), 1px field border, 6px control radius. */
export const INPUT =
  "block h-10 w-full rounded-control border border-field bg-paper-sheet px-3 text-base sm:text-[15px] text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 active:border-ink focus-visible:border-ink aria-[invalid=true]:border-danger data-[state=success]:border-ok read-only:border-rule-strong read-only:bg-paper-wash disabled:cursor-not-allowed disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 [@media(pointer:coarse)]:h-11 " +
  FOCUS;

/** A textarea: like the input, at least 144px tall, resizes vertically. */
export const TEXTAREA =
  "block min-h-36 w-full resize-y rounded-control border border-field bg-paper-sheet px-3 py-3 text-base sm:text-[15px] leading-[22px] text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 active:border-ink focus-visible:border-ink aria-[invalid=true]:border-danger data-[state=success]:border-ok read-only:border-rule-strong read-only:bg-paper-wash disabled:cursor-not-allowed disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 " +
  FOCUS;

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  /** Visual validation state when used standalone. */
  state?: "error" | "success";
  /** Busy/loading state. */
  loading?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, state, loading = false, disabled, "aria-invalid": ariaInvalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-invalid={state === "error" ? true : ariaInvalid}
      data-state={state === "success" ? "success" : undefined}
      className={cn(INPUT, className)}
      {...props}
    />
  );
});

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Visual validation state when used standalone. */
  state?: "error" | "success";
  /** Busy/loading state. */
  loading?: boolean;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, state, loading = false, disabled, "aria-invalid": ariaInvalid, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-invalid={state === "error" ? true : ariaInvalid}
      data-state={state === "success" ? "success" : undefined}
      className={cn(TEXTAREA, className)}
      {...props}
    />
  );
});

/** What a field's control needs to be wired to its label, hint, counter, error and success state. */
export type ControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "data-state"?: "success";
};

/**
 * A labelled field. Renders the label, the control (from `children`, given the
 * ids to wire), then the hint, error or success note and the counter on one line.
 */
export function Field({
  id,
  label,
  tag,
  hint,
  error,
  success,
  count,
  max,
  countUnit = "characters",
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  /** Optional quiet mono tag right-aligned beside the label (e.g. "Optional"). */
  tag?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  /** Confirmed/valid message shown in `ok` tone when there is no error. */
  success?: string | null;
  /** With `max`: shows "count / max", red past the limit. */
  count?: number;
  max?: number;
  /** Unit announced for the counter. Default: "characters". */
  countUnit?: "characters" | "words";
  className?: string;
  children: (control: ControlProps) => React.ReactNode;
}) {
  const errorId = `${id}-error`;
  const successId = !error && success ? `${id}-success` : null;
  const hintId = hint && !error ? `${id}-hint` : null;
  const countId = max !== undefined ? `${id}-count` : null;
  const describedBy = [error ? errorId : null, successId, hintId, countId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className={cn(LABEL, "block")}>
          {label}
        </label>
        {tag && <span className={META}>{tag}</span>}
      </div>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "data-state": !error && success ? "success" : undefined,
      })}
      <div className={cn("flex items-start justify-between gap-4", (hint || error || success || countId) && "mt-1.5")}>
        <div className="min-w-0">
          {/* The live region is always there, so a new error inside it is announced. */}
          <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", !error && "hidden")}>
            {error}
          </p>
          {successId && (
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
        {countId && count !== undefined && max !== undefined && (
          <CharCount id={countId} count={count} max={max} unit={countUnit} />
        )}
      </div>
    </div>
  );
}

/** Count words in a plain text string (for live word-count fields such as startup descriptions). */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** "42 / 140" (or "120 / 200 words") in mono; red past the limit. Referenced by aria-describedby, not a live region. */
export function CharCount({
  id,
  count,
  max,
  unit = "characters",
}: {
  id?: string;
  count: number;
  max: number;
  unit?: "characters" | "words";
}) {
  const over = count > max;
  return (
    <p id={id} className={cn(META, "shrink-0 tabular-nums", over && "text-danger")}>
      {count.toLocaleString("en-US")} / {max.toLocaleString("en-US")}
      {unit === "words" ? " words" : <span className="sr-only"> characters</span>}
    </p>
  );
}

/**
 * Choice chips: real checkboxes drawn as 36px chips; chosen ones are inked
 * with a check. `limit` disables the unchosen ones once that many are chosen.
 * For arrow-key navigation, error/loading states and "Soon" tags, see `ChipGroup` in `chips.tsx`.
 */
export function ChoiceChips<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  limit,
  hint,
  error,
  className,
}: {
  name: string;
  legend: string;
  options: readonly { value: T; label: string; disabled?: boolean; soon?: boolean }[];
  value: readonly T[];
  onChange?: (next: T[]) => void;
  limit?: number;
  hint?: string;
  error?: string | null;
  className?: string;
}) {
  const soonValues = new Set(options.filter((o) => o.soon).map((o) => o.value));
  const cleanValue = value.filter((v) => !soonValues.has(v));
  const full = limit !== undefined && cleanValue.length >= limit;
  const errorId = `${name}-error`;
  const hintId = hint && !error ? `${name}-hint` : undefined;
  const describedBy = [error ? errorId : null, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset className={className} aria-describedby={describedBy}>
      <legend className={cn(LABEL, "mb-1.5")}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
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

          const checked = cleanValue.includes(option.value);
          const disabled = Boolean(option.disabled) || (!checked && full);
          return (
            <label
              key={option.value}
              className={cn(
                "relative inline-flex h-9 select-none items-center gap-1.5 rounded-control border px-3 text-sm font-semibold transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11",
                FOCUS_WITHIN,
                disabled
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
                type="checkbox"
                name={name}
                value={option.value}
                checked={checked}
                disabled={disabled}
                aria-invalid={error ? true : undefined}
                onChange={(event) =>
                  onChange?.(
                    event.target.checked
                      ? [...cleanValue, option.value]
                      : cleanValue.filter((v) => v !== option.value),
                  )
                }
                className="sr-only"
              />
              {checked && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />}
              {option.label}
            </label>
          );
        })}
      </div>
      <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", error ? "mt-1.5" : "hidden")}>
        {error}
      </p>
      {hintId && (
        <p id={hintId} className={cn(META, "mt-1.5")}>
          {hint}
        </p>
      )}
    </fieldset>
  );
}
