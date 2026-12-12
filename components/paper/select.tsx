import { Check, ChevronDown, Loader2 } from "lucide-react";
import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";
import { FOCUS, LABEL, META } from "./tokens";

// Native styled <select> matching field.tsx inputs (DESIGN.md): 40px (44 on
// touch), 1px field border, 6px control radius, white sheet background, custom
// Lucide chevron at stroke 1.5. Usable either inside <Field> or standalone
// with its own label, hint, error and success props.

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/** Class string for a native <select> matching INPUT in field.tsx. */
export const SELECT =
  "block h-10 w-full appearance-none rounded-control border border-field bg-paper-sheet pl-3 pr-9 text-base sm:text-[15px] text-ink transition-colors duration-120 ease-out hover:border-ink-2 active:border-ink focus-visible:border-ink aria-[invalid=true]:border-danger data-[state=success]:border-ok disabled:cursor-not-allowed disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 [@media(pointer:coarse)]:h-11 " +
  FOCUS;

export type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  /** Optional field label (mono 12/16). When set, wraps the select in a labelled field block. */
  label?: React.ReactNode;
  /** Optional quiet mono tag right-aligned beside the label (e.g. "Optional"). */
  tag?: React.ReactNode;
  /** Helper copy shown under the control when there is no error. */
  hint?: React.ReactNode;
  /** Validation error message, announced politely and linked via aria-describedby. */
  error?: string | null;
  /** Confirmed/valid feedback state (true for border only, or a short message). */
  success?: string | boolean | null;
  /** Declarative options list (alternative to JSX <option> children). */
  options?: readonly SelectOption[];
  /** Optional empty-value placeholder option rendered first. */
  placeholder?: string;
  /** Whether the placeholder option is disabled once another option is chosen. Default: true. */
  placeholderDisabled?: boolean;
  /** Busy/loading state: disables interaction and replaces the chevron with a spinner. */
  loading?: boolean;
  /** Class applied directly to the <select> element when rendered with a wrapper. */
  selectClassName?: string;
  children?: React.ReactNode;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id: idProp,
    label,
    tag,
    hint,
    error,
    success,
    options,
    placeholder,
    placeholderDisabled = true,
    loading = false,
    disabled,
    value,
    className,
    selectClassName,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    children,
    ...props
  },
  ref,
) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const hasWrapper = Boolean(label || hint || error || typeof success === "string" || tag);
  const errorId = `${id}-error`;
  const hintId = hint && !error ? `${id}-hint` : null;
  const successMessage = !error && typeof success === "string" && success ? success : null;
  const successId = successMessage ? `${id}-success` : null;
  const describedBy =
    [ariaDescribedBy, error ? errorId : null, successId, hintId].filter(Boolean).join(" ") || undefined;
  const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === "true";
  const isSuccess = !invalid && Boolean(success);
  const isEmptyControlled = placeholder !== undefined && value !== undefined && value === "";
  const isDisabled = Boolean(disabled || loading);

  const control = (
    <div className={cn("relative", !hasWrapper && className)}>
      <select
        ref={ref}
        id={id}
        value={value}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        data-state={isSuccess ? "success" : undefined}
        className={cn(SELECT, isEmptyControlled && "text-ink-3", selectClassName)}
        {...props}
      >
        {placeholder !== undefined && (
          <option value="" disabled={placeholderDisabled}>
            {placeholder}
          </option>
        )}
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 right-3 flex items-center",
          isDisabled ? "text-ink-3" : "text-ink-2",
        )}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" strokeWidth={1.5} />
        ) : (
          <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
        )}
      </span>
    </div>
  );

  if (!hasWrapper) return control;

  return (
    <div className={className}>
      {(label || tag) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          {label && (
            <label htmlFor={id} className={cn(LABEL, "block")}>
              {label}
            </label>
          )}
          {tag && <span className={META}>{tag}</span>}
        </div>
      )}
      {control}
      <div className={cn("min-w-0", (hint || error || successMessage) && "mt-1.5")}>
        <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", !error && "hidden")}>
          {error}
        </p>
        {successMessage && (
          <p id={successId ?? undefined} aria-live="polite" className="flex items-center gap-1.5 text-sm leading-5 text-ok">
            <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span>{successMessage}</span>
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
});
