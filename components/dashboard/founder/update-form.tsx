"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { postUpdate, saveUpdate } from "@/app/dashboard/startup/updates/actions";
import { APP_BUTTON, APP_INPUT_LINE, APP_TEXTAREA, CharCount } from "@/components/app/ui";
import { Field, FormStatus, describedBy, submitWithoutReset, useFocusFirstError } from "@/components/dashboard/founder/fields";
import { normalizeBody, type UpdateFormState, type UpdateValues } from "@/components/dashboard/founder/update-model";
import { charLength } from "@/lib/startups";
import { UPDATE_BODY_MAX, UPDATE_TITLE_MAX } from "@/lib/updates";
import { cn } from "@/lib/utils";

// Posting a new progress update, or editing one. Plain text: line breaks are
// kept, nothing else is formatted. Counters follow the database's limits.

const initialState: UpdateFormState = { status: "idle" };

const titleLength = (value: string) => charLength(value.replace(/\s+/g, " ").trim());
const bodyLength = (value: string) => charLength(normalizeBody(value));

export function UpdateForm({
  mode,
  updateId,
  initialValues,
}: {
  mode: "new" | "edit";
  /** The update being edited (edit mode). */
  updateId?: string;
  initialValues?: UpdateValues;
}) {
  const [state, formAction, pending] = useActionState(mode === "new" ? postUpdate : saveUpdate, initialState);
  const values = state.values ?? initialValues ?? { title: "", body: "" };
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [lengths, setLengths] = useState(() => ({ title: titleLength(values.title), body: bodyLength(values.body) }));
  const errors = state.status === "error" ? (state.errors ?? {}) : {};

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      aria-busy={pending || undefined}
      className="grid max-w-2xl gap-6"
    >
      {updateId && <input type="hidden" name="update_id" value={updateId} />}
      <Field
        label="Title"
        htmlFor="update-title"
        counter={<CharCount id="update-title-count" count={lengths.title} max={UPDATE_TITLE_MAX} />}
        error={errors.title}
        errorId="update-title-error"
      >
        <input
          id="update-title"
          name="title"
          defaultValue={values.title}
          required
          autoComplete="off"
          placeholder="Closed our first pilot"
          onChange={(e) => setLengths((l) => ({ ...l, title: titleLength(e.target.value) }))}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describedBy("update-title-count", errors.title && "update-title-error")}
          className={APP_INPUT_LINE}
        />
      </Field>

      <Field
        label="Update"
        htmlFor="update-body"
        counter={<CharCount id="update-body-count" count={lengths.body} max={UPDATE_BODY_MAX} />}
        hint="Plain text. Line breaks are kept; there's no other formatting."
        hintId="update-body-hint"
        error={errors.body}
        errorId="update-body-error"
      >
        <textarea
          id="update-body"
          name="body"
          defaultValue={values.body}
          required
          rows={10}
          onChange={(e) => setLengths((l) => ({ ...l, body: bodyLength(e.target.value) }))}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy("update-body-count", "update-body-hint", errors.body && "update-body-error")}
          className={cn(APP_TEXTAREA, "min-h-64 resize-y")}
        />
      </Field>

      <div className="flex flex-col gap-4 border-t border-app-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <FormStatus pending={pending} pendingText={mode === "new" ? "Posting your update…" : "Saving the update…"} state={state} />
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Link href="/dashboard/startup/updates" className={cn(APP_BUTTON.ghost, "[@media(pointer:coarse)]:h-11")}>
            Cancel
          </Link>
          <button type="submit" disabled={pending} className={cn(APP_BUTTON.primary, "[@media(pointer:coarse)]:h-11")}>
            {pending ? (mode === "new" ? "Posting…" : "Saving…") : mode === "new" ? "Post update" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
