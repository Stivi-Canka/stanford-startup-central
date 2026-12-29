import { Check } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS, LABEL, META } from "./tokens";

// Inputs and forms (DESIGN.md): mono labels above, white fields with a 1px
// field border and 6px control radius, hints, character/word counters, errors
// and confirmations linked with aria-describedby.

/** A single-line input: 40px (44 on touch), 1px field border, 6px control radius. */
export const INPUT =
  "block h-10 w-full rounded-control border border-field bg-paper-sheet px-3 text-base text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 active:border-ink focus-visible:border-ink aria-[invalid=true]:border-danger data-[state=success]:border-ok read-only:border-rule-strong read-only:bg-paper-wash disabled:cursor-not-allowed disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 [@media(pointer:coarse)]:h-11 " +
  FOCUS;

/** A textarea: like the input, at least 144px tall, resizes vertically. */
export const TEXTAREA =
  "block min-h-36 w-full resize-y rounded-control border border-field bg-paper-sheet px-3 py-3 text-base leading-6 text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 active:border-ink focus-visible:border-ink aria-[invalid=true]:border-danger data-[state=success]:border-ok read-only:border-rule-strong read-only:bg-paper-wash disabled:cursor-not-allowed disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 " +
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
 * ids to wire), then the hint, error or success note. The counter takes the
 * tag's place beside the label once there's something to count, so an empty
 * field says nothing about limits and typing never moves the form.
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
  /** With `max`: shows "count / max" beside the label once count is above 0, red past the limit. */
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
  const counted = count !== undefined && max !== undefined && count > 0;
  const countId = counted ? `${id}-count` : null;
  const describedBy = [error ? errorId : null, successId, hintId, countId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className={cn(LABEL, "block")}>
          {label}
        </label>
        {counted ? (
          <CharCount id={`${id}-count`} count={count} max={max} unit={countUnit} />
        ) : (
          tag && <span className={META}>{tag}</span>
        )}
      </div>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "data-state": !error && success ? "success" : undefined,
      })}
      <div className={cn((hint || error || success) && "mt-1.5")}>
        {/* The live region is always there, so a new error inside it is announced. */}
        <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", !error && "hidden")}>
          {error}
        </p>
        {successId && (
          <p id={successId} aria-live="polite" className="flex items-center gap-1.5 text-sm leading-5 text-ok">
            <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{success}</span>
          </p>
        )}
        {hintId && (
          <p id={hintId} className={META}>
            {hint}
          </p>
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

/** "42 / 140" (or "120 / 200 words") in mono; red past the limit. Show it only above 0. Referenced by aria-describedby, not a live region. */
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
