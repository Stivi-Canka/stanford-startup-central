"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type {
  MilestoneFormField,
  MilestoneFormState,
  MilestoneFormValues,
} from "@/app/startups/[id]/milestones/actions";
import { MILESTONE_MONTH_MIN } from "@/lib/milestones";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MILESTONE_DETAILS_MAX, MILESTONE_KINDS, MILESTONE_TITLE_MAX } from "@/lib/milestones";
import { charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The small form for one milestone, used to add one and to edit one in place.
// The Server Action does the real validation (app/startups/[id]/milestones/
// actions.ts); like the startup form, this keeps the founder's input on
// errors, links each message to its field and moves focus to the first one.

type MilestoneAction = (prev: MilestoneFormState, formData: FormData) => Promise<MilestoneFormState>;

const EMPTY_VALUES: MilestoneFormValues = { kind: "", month: "", title: "", details: "" };
const initialState: MilestoneFormState = { status: "idle" };

export const MILESTONE_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";
// Same field look as the startup form (components/startup-form.tsx).
const FIELD =
  "border-white/30 bg-white/[0.03] text-white placeholder:text-zinc-400 focus-visible:ring-amber-200/80 aria-[invalid=true]:border-red-400";
// Native <select> and <textarea>, styled like shadcn's Input.
const NATIVE =
  "w-full rounded-md border px-3 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";
const HINT = "text-sm text-zinc-400";
const ERROR = "text-sm text-red-300";

export function MilestoneForm({
  action,
  idPrefix,
  legend,
  mode,
  maxMonth,
  initialValues,
  disabled = false,
  onSuccess,
  onCancel,
  className,
}: {
  /** addMilestone or updateMilestone, with the ids bound. */
  action: MilestoneAction;
  /** Makes the fields' ids unique on the page, e.g. "milestone-new". */
  idPrefix: string;
  /** The fieldset's legend, e.g. "Add a milestone". */
  legend: string;
  mode: "add" | "edit";
  /** The latest month accepted ("2026-12"). */
  maxMonth: string;
  /** The milestone's current values, when editing. */
  initialValues?: MilestoneFormValues;
  /** For example when the journey is full. */
  disabled?: boolean;
  onSuccess?: (state: MilestoneFormState) => void;
  /** Shows a Cancel button (for editing in place). */
  onCancel?: () => void;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const values = state.values ?? initialValues ?? EMPTY_VALUES;
  const formRef = useRef<HTMLFormElement>(null);
  const kindRef = useRef<HTMLSelectElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  // The details' length, for the characters-left hint. React resets the form
  // after each submission, so it follows the values the server sent back.
  const [detailsLength, setDetailsLength] = useState(() => charLength(values.details));
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setDetailsLength(charLength(state.values?.details ?? initialValues?.details ?? ""));
  }

  // When editing in place, start in the form.
  useEffect(() => {
    if (mode === "edit") kindRef.current?.focus();
  }, [mode]);

  // After an error, take keyboard and screen reader users to the first problem.
  // After adding, go back to the top of the (now empty) form for the next one.
  const onSuccessRef = useRef(onSuccess);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
  });
  useEffect(() => {
    if (state.status === "error") {
      // No field to point at (say, a network error): back to the button, next to the message.
      const invalid = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']");
      (invalid ?? submitRef.current)?.focus();
    } else if (state.status === "success") {
      if (mode === "add") kindRef.current?.focus();
      onSuccessRef.current?.(state);
    }
  }, [state, mode]);

  const errors = state.errors ?? {};
  const id = (name: MilestoneFormField) => `${idPrefix}-${name}`;
  const errorId = (name: MilestoneFormField) => `${idPrefix}-${name}-error`;
  const describedBy = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  const invalid = (name: MilestoneFormField) => (errors[name] ? true : undefined);
  const error = (name: MilestoneFormField) =>
    errors[name] ? (
      <p id={errorId(name)} className={ERROR}>
        {errors[name]}
      </p>
    ) : null;

  const remaining = MILESTONE_DETAILS_MAX - detailsLength;
  const busy = pending || disabled;
  const statusText = pending ? (mode === "add" ? "Adding the milestone…" : "Saving…") : state.message;

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      aria-busy={pending || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && onCancel && !pending) {
          e.preventDefault();
          onCancel();
        }
      }}
      className={className}
    >
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <legend className={cn("mb-4 text-base font-semibold text-white", mode === "edit" && "sr-only")}>
          {legend}
        </legend>

        <div className="grid content-start gap-2">
          <Label htmlFor={id("kind")}>Kind</Label>
          <select
            ref={kindRef}
            id={id("kind")}
            name="kind"
            required
            defaultValue={values.kind}
            aria-invalid={invalid("kind")}
            aria-describedby={describedBy(errors.kind && errorId("kind"))}
            className={cn(NATIVE, FIELD, "h-9 bg-[#0b0e16] py-1 [color-scheme:dark]")}
          >
            <option value="" disabled>
              Choose a kind
            </option>
            {MILESTONE_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
          {error("kind")}
        </div>

        <div className="grid content-start gap-2">
          <Label htmlFor={id("month")}>Month</Label>
          <Input
            id={id("month")}
            name="month"
            type="month"
            required
            min={MILESTONE_MONTH_MIN}
            max={maxMonth}
            // Browsers without a month picker show a text box: this tells people the format.
            placeholder="YYYY-MM"
            defaultValue={values.month}
            aria-invalid={invalid("month")}
            aria-describedby={describedBy(`${idPrefix}-month-hint`, errors.month && errorId("month"))}
            className={cn(FIELD, "[color-scheme:dark]")}
          />
          <p id={`${idPrefix}-month-hint`} className="sr-only">
            The month and year it happened, as YYYY-MM.
          </p>
          {error("month")}
        </div>

        <div className="grid content-start gap-2 sm:col-span-2">
          <Label htmlFor={id("title")}>Title</Label>
          <Input
            id={id("title")}
            name="title"
            required
            autoComplete="off"
            placeholder="Launched on campus"
            defaultValue={values.title}
            aria-invalid={invalid("title")}
            aria-describedby={describedBy(`${idPrefix}-title-hint`, errors.title && errorId("title"))}
            className={FIELD}
          />
          <p id={`${idPrefix}-title-hint`} className="sr-only">
            Up to {MILESTONE_TITLE_MAX} characters.
          </p>
          {error("title")}
        </div>

        <div className="grid content-start gap-2 sm:col-span-2">
          <Label htmlFor={id("details")}>
            Details <span className="font-normal text-zinc-400">(optional)</span>
          </Label>
          <textarea
            id={id("details")}
            name="details"
            rows={3}
            defaultValue={values.details}
            onChange={(e) => setDetailsLength(charLength(e.target.value))}
            aria-invalid={invalid("details")}
            aria-describedby={describedBy(`${idPrefix}-details-hint`, errors.details && errorId("details"))}
            className={cn(NATIVE, FIELD, "min-h-[4.5rem] resize-y py-2")}
          />
          <p id={`${idPrefix}-details-hint`} className={cn(HINT, remaining < 0 && "text-red-300")}>
            {remaining >= 0
              ? `${remaining} ${remaining === 1 ? "character" : "characters"} left`
              : `${-remaining} ${remaining === -1 ? "character" : "characters"} over the ${MILESTONE_DETAILS_MAX} limit`}
          </p>
          {error("details")}
        </div>
      </fieldset>

      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Button ref={submitRef} type="submit" disabled={busy} className={MILESTONE_FOCUS}>
            {pending ? (mode === "add" ? "Adding…" : "Saving…") : mode === "add" ? "Add milestone" : "Save"}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={onCancel}
              className={cn("text-zinc-300 hover:bg-white/10 hover:text-white", MILESTONE_FOCUS)}
            >
              Cancel
            </Button>
          )}
        </div>
        <p
          role="status"
          aria-live="polite"
          className={cn("text-sm", state.status === "error" ? "text-red-300" : "text-zinc-300")}
        >
          {statusText}
        </p>
      </div>
    </form>
  );
}
