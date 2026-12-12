"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useId, useTransition } from "react";
import { setNewPassword, type AccountFormState } from "@/app/actions/account";
import { PasswordInput } from "@/components/auth/password-input";
import { PASSWORD_HINT, PASSWORD_MIN } from "@/components/auth/passwords";
import { AUTH_HINT, authButtonClass, authErrorClass } from "@/components/auth/styles";
import { LABEL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

const INITIAL: AccountFormState = { status: "idle" };

/**
 * New password + confirmation, saved on the server (Server Action), then on
 * to the dashboard. Shown only to a signed-in visitor: after a reset link
 * (/auth/confirm signs them in) or from their account.
 */
export function UpdatePasswordForm() {
  const [state, formAction, pending] = useActionState(setNewPassword, INITIAL);
  const [, startTransition] = useTransition();
  const hintId = useId();
  const errorId = useId();
  const error = state.status === "error" ? state.message : null;
  const passwordInvalid = error && state.field !== "confirm";
  const confirmInvalid = error && state.field !== "password";

  // With JavaScript, submit in a transition so a failed attempt keeps what was
  // typed (a plain form action resets the fields). Without it, the form posts.
  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // The button stays focusable while saving (aria-disabled), so ignore repeats.
    if (pending) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form noValidate action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <label htmlFor="password" className={cn(LABEL, "mb-1.5 block")}>
          New password
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          aria-invalid={passwordInvalid ? true : undefined}
          aria-describedby={passwordInvalid ? `${hintId} ${errorId}` : hintId}
        />
        <p id={hintId} className={cn(AUTH_HINT, "mt-1.5")}>
          {PASSWORD_HINT}
        </p>
      </div>
      <div>
        <label htmlFor="confirm" className={cn(LABEL, "mb-1.5 block")}>
          Confirm new password
        </label>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          aria-invalid={confirmInvalid ? true : undefined}
          aria-describedby={confirmInvalid ? errorId : undefined}
        />
      </div>
      <p id={errorId} aria-live="polite" className={authErrorClass(error)}>
        {error}
      </p>
      <button
        type="submit"
        className={authButtonClass()}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
      >
        {pending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
