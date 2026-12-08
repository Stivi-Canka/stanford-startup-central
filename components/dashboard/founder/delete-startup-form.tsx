"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteStartup } from "@/app/dashboard/startup/actions";
import { APP_BUTTON, APP_INPUT_LINE, APP_LABEL, AppSection } from "@/components/app/ui";
import { FieldError, describedBy, submitWithoutReset, useHydrated } from "@/components/dashboard/founder/fields";
import { oneLine, type ActionState } from "@/components/dashboard/founder/startup-model";
import { cn } from "@/lib/utils";

// The edit page's danger zone: delete the startup after typing its name. The
// button stays disabled until the name matches (the server checks again).

const initialState: ActionState = { status: "idle" };

export function DeleteStartupForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState(deleteStartup, initialState);
  const hydrated = useHydrated();
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const shownName = oneLine(name);
  const matches = oneLine(typed) === shownName;
  const hintId = "delete-startup-hint";
  const errorId = "delete-startup-error";

  useEffect(() => {
    if (state.status === "error") inputRef.current?.focus();
  }, [state]);

  return (
    <AppSection id="delete-startup" title="Delete startup" className="border-app-danger/40" bodyClassName="pt-7">
      <form action={formAction} onSubmit={submitWithoutReset(formAction)} noValidate className="grid max-w-xl gap-5">
        <p id={hintId} className="text-sm leading-relaxed text-app-muted">
          This deletes {shownName}, its updates and its logo, and removes it from everyone&apos;s follows. It can&apos;t be undone.
        </p>
        <div className="grid gap-2">
          <label htmlFor="delete-startup-name" className={APP_LABEL}>
            Type <span className="font-mono text-app-text">{shownName}</span> to confirm
          </label>
          <input
            ref={inputRef}
            id="delete-startup-name"
            name="confirm_name"
            autoComplete="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-invalid={state.status === "error" ? true : undefined}
            aria-describedby={describedBy(hintId, state.status === "error" && errorId)}
            className={cn(APP_INPUT_LINE, "max-w-md")}
          />
          <FieldError id={errorId}>{state.status === "error" ? state.message : undefined}</FieldError>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            // Without JavaScript the button stays on, and the server checks the name.
            disabled={pending || (hydrated && !matches)}
            className={cn(APP_BUTTON.danger, "[@media(pointer:coarse)]:h-11")}
          >
            {pending ? "Deleting…" : "Delete startup"}
          </button>
          <p role="status" aria-live="polite" className="text-sm text-app-muted">
            {pending ? "Deleting your startup…" : ""}
          </p>
        </div>
      </form>
    </AppSection>
  );
}
