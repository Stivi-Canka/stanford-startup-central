"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import { changePassword, updateAccountType, updateDisplayName, type AccountFormState } from "@/app/actions/account";
import { APP_BUTTON, APP_ERROR, APP_HINT, APP_INPUT_LINE, APP_LABEL, CharCount } from "@/components/app/ui";
import { PasswordInput } from "@/components/auth/password-input";
import { PASSWORD_HINT, PASSWORD_MIN } from "@/components/auth/passwords";
import { RoleChoice } from "@/components/auth/role-choice";
import { DISPLAY_NAME_MAX, type Role } from "@/lib/profiles";
import { charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The Settings forms (DESIGN.md §2). Each one posts to a Server Action in
// app/actions/account.ts, so they work before JavaScript loads. With
// JavaScript, they submit in a transition instead of as a form action, so a
// failed save keeps what was typed (form actions reset the fields).

const INITIAL: AccountFormState = { status: "idle" };

/** Joins element ids for aria-describedby, skipping empty ones. */
const ids = (...values: (string | false | null | undefined)[]) => values.filter(Boolean).join(" ") || undefined;

function useSubmitInTransition(formAction: (data: FormData) => void) {
  const [, startTransition] = useTransition();
  return (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };
}

/**
 * "Saving…" while the form saves, then "Saved." (or the action's message),
 * announced politely. Replacing the result while saving makes the next one a
 * new announcement, even when it reads the same. Errors show next to their
 * field instead.
 */
function SavedNote({ state, pending }: { state: AccountFormState; pending: boolean }) {
  const text = pending ? "Saving…" : state.status === "ok" ? state.message : null;
  return (
    <p
      aria-live="polite"
      className={
        !text
          ? "sr-only"
          : pending
            ? "font-mono text-xs text-app-muted"
            : "font-mono text-xs text-app-ok motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
      }
    >
      {text}
    </p>
  );
}

export function AccountTypeForm({ current }: { current: Role | null }) {
  const [state, formAction, pending] = useActionState(updateAccountType, INITIAL);
  const onSubmit = useSubmitInTransition(formAction);

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-4">
      <RoleChoice
        variant="app"
        legend="Account type"
        hideLegend
        defaultValue={current}
        error={state.status === "error" ? state.message : null}
        disabled={pending}
      />
      <p className="max-w-prose text-sm text-app-muted">
        Switching only changes which dashboard you see. Your startup, its updates and the startups you follow all stay
        as they are. Nothing is deleted.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" className={APP_BUTTON.secondary} disabled={pending}>
          {pending ? "Saving…" : "Save account type"}
        </button>
        <SavedNote state={state} pending={pending} />
      </div>
    </form>
  );
}

export function DisplayNameForm({ current }: { current: string | null }) {
  const [state, formAction, pending] = useActionState(updateDisplayName, INITIAL);
  const onSubmit = useSubmitInTransition(formAction);
  const [value, setValue] = useState(current ?? "");
  const inputId = useId();
  const hintId = useId();
  const countId = useId();
  const errorId = useId();
  const error = state.status === "error" ? state.message : null;

  // Show the name as saved (trimmed, spaces collapsed).
  useEffect(() => {
    if (state.status === "ok" && state.value !== undefined) setValue(state.value);
  }, [state]);

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={inputId} className={APP_LABEL}>
            Display name
          </label>
          <CharCount id={countId} count={charLength(value)} max={DISPLAY_NAME_MAX} />
        </div>
        <input
          id={inputId}
          name="displayName"
          type="text"
          autoComplete="name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids(hintId, countId, error && errorId)}
          className={cn(APP_INPUT_LINE, "max-w-md")}
        />
        <p id={hintId} className={APP_HINT}>
          Optional. Leave it empty to remove it.
        </p>
        <p id={errorId} aria-live="polite" className={error ? APP_ERROR : "sr-only"}>
          {error}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" className={APP_BUTTON.secondary} disabled={pending}>
          {pending ? "Saving…" : "Save display name"}
        </button>
        <SavedNote state={state} pending={pending} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, INITIAL);
  const onSubmit = useSubmitInTransition(formAction);
  const formRef = useRef<HTMLFormElement>(null);
  const passwordId = useId();
  const confirmId = useId();
  const hintId = useId();
  const errorId = useId();
  const error = state.status === "error" ? state.message : null;
  const passwordInvalid = error && state.field !== "confirm";
  const confirmInvalid = error && state.field !== "password";

  // Clear both fields once the new password is saved.
  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    // noValidate: the server's messages show inline (linked to the field)
    // instead of the browser's bubble; it checks the same rules.
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid max-w-md gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor={passwordId} className={APP_LABEL}>
            New password
          </label>
          <PasswordInput
            id={passwordId}
            variant="app"
            name="password"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            aria-invalid={passwordInvalid ? true : undefined}
            aria-describedby={ids(hintId, passwordInvalid && errorId)}
          />
          <p id={hintId} className={APP_HINT}>
            {PASSWORD_HINT}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={confirmId} className={APP_LABEL}>
            Confirm new password
          </label>
          <PasswordInput
            id={confirmId}
            variant="app"
            name="confirm"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            aria-invalid={confirmInvalid ? true : undefined}
            aria-describedby={confirmInvalid ? errorId : undefined}
          />
        </div>
      </div>
      <p id={errorId} aria-live="polite" className={error ? APP_ERROR : "sr-only"}>
        {error}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" className={APP_BUTTON.secondary} disabled={pending}>
          {pending ? "Saving…" : "Change password"}
        </button>
        <SavedNote state={state} pending={pending} />
      </div>
    </form>
  );
}
