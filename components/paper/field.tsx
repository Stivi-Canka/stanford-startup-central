import { Check } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS, LABEL, META } from "./tokens";

// Inputs and forms (DESIGN.md §6.4): mono labels above, white fields with a
// 1px field border, hints, counters and errors linked with aria-describedby.

/** A single-line input: 40px (44 on touch), 1px field border, 6px radius. */
export const INPUT =
  "block h-10 w-full rounded-md border border-field bg-paper-sheet px-3 text-[15px] text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 focus-visible:border-ink aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:opacity-45 [@media(pointer:coarse)]:h-11 " +
  FOCUS;

/** A textarea: like the input, at least 144px tall, resizes vertically. */
export const TEXTAREA =
  "block min-h-36 w-full resize-y rounded-md border border-field bg-paper-sheet px-3 py-3 text-[15px] leading-[22px] text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 focus-visible:border-ink aria-[invalid=true]:border-danger " +
  FOCUS;

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(INPUT, className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(TEXTAREA, className)} {...props} />;
  },
);

/** What a field's control needs to be wired to its label, hint, counter and error. */
export type ControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

/**
 * A labelled field. Renders the label, the control (from `children`, given the
 * ids to wire), then the hint or error and the counter on one line.
 */
export function Field({
  id,
  label,
  hint,
  error,
  count,
  max,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  /** With `max`: shows "count / max", red past the limit. */
  count?: number;
  max?: number;
  className?: string;
  children: (control: ControlProps) => React.ReactNode;
}) {
  const errorId = `${id}-error`;
  const hintId = hint && !error ? `${id}-hint` : null;
  const countId = max !== undefined ? `${id}-count` : null;
  const describedBy = [error ? errorId : null, hintId, countId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className={cn(LABEL, "mb-1.5 block")}>
        {label}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      <div className={cn("flex items-start justify-between gap-4", (hint || error || countId) && "mt-1.5")}>
        <div className="min-w-0">
          {/* The live region is always there, so a new error inside it is announced. */}
          <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", !error && "hidden")}>
            {error}
          </p>
          {hintId && (
            <p id={hintId} className={META}>
              {hint}
            </p>
          )}
        </div>
        {countId && count !== undefined && max !== undefined && <CharCount id={countId} count={count} max={max} />}
      </div>
    </div>
  );
}

/** "42 / 140" in mono; red past the limit. Referenced by the field's aria-describedby, not a live region. */
export function CharCount({ id, count, max }: { id?: string; count: number; max: number }) {
  const over = count > max;
  return (
    <p id={id} className={cn(META, "shrink-0 tabular-nums", over && "text-danger")}>
      {count.toLocaleString("en-US")} / {max.toLocaleString("en-US")}
      <span className="sr-only"> characters</span>
    </p>
  );
}

/**
 * Choice chips: real checkboxes drawn as 36px chips; chosen ones are inked
 * with a check. `limit` disables the unchosen ones once that many are chosen.
 */
export function ChoiceChips<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  limit,
  hint,
  className,
}: {
  name: string;
  legend: string;
  options: readonly { value: T; label: string }[];
  value: readonly T[];
  onChange?: (next: T[]) => void;
  limit?: number;
  hint?: string;
  className?: string;
}) {
  const full = limit !== undefined && value.length >= limit;
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <fieldset className={className} aria-describedby={hintId}>
      <legend className={cn(LABEL, "mb-1.5")}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value.includes(option.value);
          const disabled = !checked && full;
          return (
            <label
              key={option.value}
              className={cn(
                "relative inline-flex h-9 cursor-pointer select-none items-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition-colors duration-120 ease-out has-[:focus-visible]:[outline-style:solid] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-ink [@media(pointer:coarse)]:h-11",
                checked
                  ? "border-ink bg-ink text-paper-board"
                  : "border-field bg-paper-sheet text-ink hover:border-ink-2",
                disabled && "cursor-not-allowed opacity-45 hover:border-field",
              )}
            >
              <input
                type="checkbox"
                name={name}
                value={option.value}
                checked={checked}
                disabled={disabled}
                onChange={(event) =>
                  onChange?.(
                    event.target.checked ? [...value, option.value] : value.filter((v) => v !== option.value),
                  )
                }
                className="sr-only"
              />
              {checked && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5" strokeWidth={2} />}
              {option.label}
            </label>
          );
        })}
      </div>
      {hint && (
        <p id={hintId} className={cn(META, "mt-1.5")}>
          {hint}
        </p>
      )}
    </fieldset>
  );
}
