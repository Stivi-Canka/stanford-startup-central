"use client";

import { startTransition, useEffect, useId, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Plus, X } from "lucide-react";
import { APP_BUTTON, APP_ERROR, APP_FIELD_BORDER, APP_HINT, APP_INPUT_LINE, APP_LABEL } from "@/components/app/ui";
import { MAX_FOUNDERS } from "@/lib/startups";
import { cn } from "@/lib/utils";
import type { FounderRow, FounderRowErrors } from "@/components/dashboard/founder/startup-model";

// Form building blocks for the founder dashboard, in the app system
// (DESIGN.md §2.5): labelled fields with linked hints and errors, choice
// groups drawn as terminal-style ( ) and [ ] marks, and the founders list.

const noop = () => () => {};

/** False on the server and during hydration, true once React runs in the browser. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * A submit handler that runs a useActionState action without React's
 * automatic form reset, so fields keep what was typed whatever comes back.
 * The form still has `action={formAction}`, which posts normally before
 * JavaScript loads.
 */
export function submitWithoutReset(formAction: (payload: FormData) => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };
}

/** After a failed submit, move focus to the first field marked invalid. */
export function useFocusFirstError(formRef: RefObject<HTMLFormElement | null>, state: { status: string }) {
  useEffect(() => {
    if (state.status !== "error") return;
    const invalid = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:not([hidden] *)");
    invalid?.focus();
  }, [formRef, state]);
}

/** Joins ids for aria-describedby, skipping empty ones. */
export const describedBy = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

export function FieldError({ id, children }: { id: string; children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className={APP_ERROR}>
      {children}
    </p>
  );
}

/** A label, an optional "optional" mark and counter on the label row, the control, a hint and an error. */
export function Field({
  label,
  htmlFor,
  optional,
  counter,
  hint,
  hintId,
  error,
  errorId,
  children,
  className,
}: {
  label: React.ReactNode;
  htmlFor: string;
  optional?: boolean;
  counter?: React.ReactNode;
  hint?: React.ReactNode;
  hintId?: string;
  error?: string;
  errorId: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className={APP_LABEL}>
          {label}
          {optional && <span className="ml-2 font-mono text-xs font-normal text-app-faint">Optional</span>}
        </label>
        {counter}
      </div>
      {children}
      {hint && (
        <p id={hintId} className={APP_HINT}>
          {hint}
        </p>
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

/** One option of a ChoiceGroup: a bordered box with a mono mark, the real input hidden inside for keyboards and screen readers. */
const CHOICE = cn(
  "group relative inline-flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-sm border bg-app-surface px-3 text-sm text-app-muted transition-colors",
  APP_FIELD_BORDER,
  "hover:bg-app-raised hover:text-app-text [@media(pointer:coarse)]:min-h-11",
  "has-[:checked]:border-app-muted has-[:checked]:bg-app-raised has-[:checked]:text-app-text",
  "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-app-gold",
  "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-45 has-[:disabled]:hover:bg-app-surface has-[:disabled]:hover:text-app-muted",
);

/** The mark: ( ) and (•) for radios, [ ] and [x] for checkboxes. */
function ChoiceMark({ type, className }: { type: "radio" | "checkbox"; className?: string }) {
  const [off, on] = type === "radio" ? ["( )", "(•)"] : ["[ ]", "[x]"];
  return (
    <span aria-hidden="true" className={cn("whitespace-pre font-mono text-xs text-app-faint group-has-[:checked]:text-app-text", className)}>
      <span className="group-has-[:checked]:hidden">{off}</span>
      <span className="hidden group-has-[:checked]:inline">{on}</span>
    </span>
  );
}

export type ChoiceOption = { value: string; label: string; description?: string };

/**
 * Radios or checkboxes as a row of boxes. Uncontrolled unless `checked` is
 * given (a list of checked values), with `onChange` reporting the new list.
 */
export function ChoiceGroup({
  legend,
  name,
  type,
  options,
  defaultChecked,
  checked,
  onChange,
  disabled,
  optional,
  hint,
  error,
  idPrefix,
  layout = "row",
}: {
  legend: string;
  name: string;
  type: "radio" | "checkbox";
  options: readonly ChoiceOption[];
  defaultChecked?: string[];
  checked?: string[];
  onChange?: (next: string[]) => void;
  /** Disable an option (e.g. a fourth sector). */
  disabled?: (value: string) => boolean;
  optional?: boolean;
  hint?: React.ReactNode;
  error?: string;
  idPrefix: string;
  /** "row": boxes that wrap; "stack": full-width rows with descriptions. */
  layout?: "row" | "stack";
}) {
  const hintId = hint ? `${idPrefix}-hint` : undefined;
  const errorId = `${idPrefix}-error`;
  return (
    <fieldset aria-describedby={describedBy(hintId, error && errorId)} className="grid min-w-0 gap-2">
      <legend className={cn(APP_LABEL, "mb-2")}>
        {legend}
        {optional && <span className="ml-2 font-mono text-xs font-normal text-app-faint">Optional</span>}
      </legend>
      {hint && (
        <p id={hintId} className={cn(APP_HINT, "-mt-1 mb-1")} aria-live={type === "checkbox" ? "polite" : undefined}>
          {hint}
        </p>
      )}
      <div className={layout === "row" ? "flex flex-wrap gap-2" : "grid gap-2"}>
        {options.map((option) => {
          const isChecked = checked ? checked.includes(option.value) : undefined;
          return (
            <label key={option.value || "none"} className={cn(CHOICE, layout === "stack" && "flex items-start py-3")}>
              <input
                type={type}
                name={name}
                value={option.value}
                checked={isChecked}
                defaultChecked={checked ? undefined : defaultChecked?.includes(option.value)}
                disabled={disabled?.(option.value)}
                aria-invalid={error ? true : undefined}
                onChange={
                  onChange
                    ? (e) => {
                        const current = checked ?? [];
                        if (type === "radio") onChange([option.value]);
                        else onChange(e.target.checked ? [...current, option.value] : current.filter((v) => v !== option.value));
                      }
                    : undefined
                }
                className="sr-only"
              />
              <ChoiceMark type={type} className={layout === "stack" ? "mt-[3px]" : undefined} />
              {option.description ? (
                <span className="grid gap-1">
                  <span className="font-medium text-app-text">{option.label}</span>
                  <span className="text-sm text-app-muted">{option.description}</span>
                </span>
              ) : (
                <span>{option.label}</span>
              )}
            </label>
          );
        })}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}

/** A status line under a form: what's happening, what went wrong, or that it worked. Announced politely. */
export function FormStatus({
  pending,
  pendingText,
  state,
  className,
}: {
  pending: boolean;
  pendingText: string;
  state: { status: string; message?: string };
  className?: string;
}) {
  const text = pending ? pendingText : state.message;
  const tone = pending ? "text-app-muted" : state.status === "error" ? "text-app-danger" : state.status === "idle" ? "text-app-muted" : "text-app-ok";
  return (
    <p role="status" aria-live="polite" className={cn("min-h-5 text-sm transition-opacity duration-150", tone, !text && "opacity-0", className)}>
      {text && !pending && state.status !== "error" && state.status !== "idle" && (
        <span aria-hidden="true" className="mr-1.5 font-mono text-xs">
          ●
        </span>
      )}
      {text}
    </p>
  );
}

type Row = FounderRow & { key: number };

/** Spare empty rows offered without JavaScript, where "Add a founder" can't work. */
const NO_SCRIPT_SPARE_ROWS = 3;

/**
 * Drops empty rows at the end. A page posted without JavaScript echoes its
 * spare rows back; trimming them keeps the list from growing, and the rows
 * before them (the only ones that can have errors) keep their positions.
 */
function withoutTrailingBlanks(rows: FounderRow[]) {
  let end = rows.length;
  while (end > 0 && !rows[end - 1].name && !rows[end - 1].program) end--;
  return rows.slice(0, end);
}

/** One founder's two inputs, with their labels and errors. */
function FounderRowFields({
  idBase,
  dataKey,
  legend,
  defaults,
  rowError,
  action,
}: {
  idBase: string;
  /** Marks the name input, so focus can find it after rows change. */
  dataKey?: number;
  legend: string;
  defaults: FounderRow;
  rowError?: Partial<FounderRow>;
  action?: React.ReactNode;
}) {
  const nameId = `${idBase}-name`;
  const programId = `${idBase}-program`;
  return (
    <fieldset className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
      <legend className="sr-only">{legend}</legend>
      <div className="grid content-start gap-2">
        <label htmlFor={nameId} className={APP_LABEL}>
          Name
        </label>
        <input
          id={nameId}
          data-founder-key={dataKey}
          name="founder_name"
          defaultValue={defaults.name}
          autoComplete="off"
          aria-invalid={rowError?.name ? true : undefined}
          aria-describedby={rowError?.name ? `${nameId}-error` : undefined}
          className={APP_INPUT_LINE}
        />
        <FieldError id={`${nameId}-error`}>{rowError?.name}</FieldError>
      </div>
      <div className="grid content-start gap-2">
        <label htmlFor={programId} className={APP_LABEL}>
          Stanford program and year
        </label>
        <input
          id={programId}
          name="founder_program"
          defaultValue={defaults.program}
          autoComplete="off"
          placeholder="MBA '26"
          aria-invalid={rowError?.program ? true : undefined}
          aria-describedby={rowError?.program ? `${programId}-error` : undefined}
          className={APP_INPUT_LINE}
        />
        <FieldError id={`${programId}-error`}>{rowError?.program}</FieldError>
      </div>
      {action}
    </fieldset>
  );
}

/**
 * The founders list: a name and a "Stanford program and year" per row, up to
 * MAX_FOUNDERS. Adding a row focuses its name; removing one focuses the row
 * that took its place (or the one before, or "Add a founder"). Rows without a
 * name are left out when saved. Without JavaScript, a few spare rows are
 * offered instead (inside <noscript>, which React never renders in the browser).
 */
export function FoundersEditor({
  initial,
  rowErrors,
  error,
  idPrefix,
}: {
  initial: FounderRow[];
  rowErrors?: FounderRowErrors;
  error?: string;
  idPrefix: string;
}) {
  const hydrated = useHydrated();
  const [rows, setRows] = useState<Row[]>(() => {
    const start = withoutTrailingBlanks(initial);
    return (start.length > 0 ? start : [{ name: "", program: "" }]).map((r, i) => ({ ...r, key: i }));
  });
  const nextKey = useRef(rows.length);
  const focusTarget = useRef<number | "add" | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const hintId = useId();
  const errorId = `${idPrefix}-founders-error`;
  const full = rows.length >= MAX_FOUNDERS;
  const spare = Math.max(0, Math.min(NO_SCRIPT_SPARE_ROWS, MAX_FOUNDERS - rows.length));

  useEffect(() => {
    const target = focusTarget.current;
    if (target === null) return;
    focusTarget.current = null;
    if (target === "add") addRef.current?.focus();
    else listRef.current?.querySelector<HTMLInputElement>(`[data-founder-key="${target}"]`)?.focus();
  }, [rows]);

  function add() {
    const key = nextKey.current++;
    setRows([...rows, { name: "", program: "", key }]);
    focusTarget.current = key;
  }

  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index);
    // Keep at least one (empty) row, so there's always somewhere to type.
    if (next.length === 0) {
      const key = nextKey.current++;
      setRows([{ name: "", program: "", key }]);
      focusTarget.current = key;
      return;
    }
    setRows(next);
    focusTarget.current = (next[index] ?? next[index - 1])?.key ?? "add";
  }

  return (
    <fieldset aria-describedby={describedBy(hintId, error && errorId)} className="grid min-w-0 gap-3">
      <legend className={cn(APP_LABEL, "mb-1")}>
        Founders <span className="ml-2 font-mono text-xs font-normal text-app-faint">Optional</span>
      </legend>
      <p id={hintId} className={cn(APP_HINT, "-mt-1")}>
        Up to {MAX_FOUNDERS}. Rows without a name are left out.
      </p>
      <ul ref={listRef} className="grid gap-px overflow-hidden rounded-sm border border-app-line bg-app-line">
        {rows.map((row, i) => (
          <li key={row.key} className="bg-app-surface p-3 sm:p-4">
            <FounderRowFields
              idBase={`${idPrefix}-founder-${row.key}`}
              dataKey={row.key}
              legend={`Founder ${i + 1}`}
              defaults={row}
              rowError={rowErrors?.[i]}
              action={
                <button
                  type="button"
                  onClick={() => remove(i)}
                  disabled={!hydrated}
                  aria-label={`Remove founder ${i + 1}`}
                  className={cn(APP_BUTTON.ghost, "justify-self-start px-2.5 sm:mt-7 [@media(pointer:coarse)]:h-11")}
                >
                  <X aria-hidden="true" strokeWidth={1.5} />
                  <span className="sm:sr-only">Remove</span>
                </button>
              }
            />
          </li>
        ))}
      </ul>
      {spare > 0 && (
        <noscript>
          <ul className="grid gap-px overflow-hidden rounded-sm border border-app-line bg-app-line">
            {Array.from({ length: spare }, (_, n) => (
              <li key={n} className="bg-app-surface p-3 sm:p-4">
                <FounderRowFields
                  idBase={`${idPrefix}-founder-spare-${n}`}
                  legend={`Founder ${rows.length + n + 1}`}
                  defaults={{ name: "", program: "" }}
                />
              </li>
            ))}
          </ul>
        </noscript>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          ref={addRef}
          type="button"
          onClick={add}
          disabled={!hydrated || full}
          className={cn(APP_BUTTON.secondary, "[@media(pointer:coarse)]:h-11")}
        >
          <Plus aria-hidden="true" strokeWidth={1.5} />
          Add a founder
        </button>
        {full && <p className={APP_HINT}>That&apos;s the most a startup can list.</p>}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}
