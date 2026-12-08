"use client";

import { useActionState, useId, useTransition } from "react";
import { setNewPassword, type AccountFormState } from "@/app/actions/account";
import { PasswordInput } from "@/components/auth/password-input";
import { PASSWORD_HINT, PASSWORD_MIN } from "@/components/auth/passwords";
import { AUTH_BUTTON, AUTH_HINT, authErrorClass } from "@/components/auth/styles";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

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
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid gap-2">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          aria-invalid={passwordInvalid ? true : undefined}
          aria-describedby={passwordInvalid ? `${hintId} ${errorId}` : hintId}
        />
        <p id={hintId} className={AUTH_HINT}>
          {PASSWORD_HINT}
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirm">Confirm new password</Label>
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
      <Button type="submit" className={AUTH_BUTTON} aria-disabled={pending || undefined}>
        {pending ? "Saving..." : "Save new password"}
      </Button>
    </form>
  );
}
