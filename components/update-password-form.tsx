"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { setNewPassword, type AccountFormState } from "@/app/actions/account";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength } from "@/components/auth/password-strength";
import { PASSWORD_HINT, PASSWORD_MIN, passwordProblem } from "@/components/auth/passwords";
import { authButtonClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";
import { Field } from "@/components/paper/field";
import { focusSubmit, useFocusFirstError, useServerForm } from "@/components/paper/form";
import { useOnHide } from "@/components/paper/use-on-hide";

const INITIAL: AccountFormState = { status: "idle" };
const failed = (message: string): AccountFormState => ({ status: "error", message });

/**
 * New password + confirmation, saved on the server (Server Action), then on
 * to the dashboard. Shown only to a signed-in visitor: after a reset link
 * (/auth/confirm signs them in) or from their account.
 */
export function UpdatePasswordForm() {
  const [state, formAction, pending] = useServerForm(setNewPassword, INITIAL, failed);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  useOnHide(() => {
    setPassword("");
    setConfirm("");
  });

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;
    if (state.status === "error") {
      const msg = state.message ?? "Couldn't change your password. Please try again.";
      if (state.field === "password") {
        setPasswordError(msg);
        setConfirmError(null);
        setFormError(null);
      } else if (state.field === "confirm") {
        setConfirmError(msg);
        setPasswordError(null);
        setFormError(null);
      } else {
        setPasswordError(null);
        setConfirmError(null);
        setFormError(msg);
      }
    }
  }, [state]);

  useFocusFirstError(formRef, state);

  function submitForm(form: HTMLFormElement) {
    if (pending) return;
    const problem = passwordProblem(password, confirm);
    if (problem) {
      setFormError(null);
      if (problem.field === "password") {
        setPasswordError(problem.message);
        setConfirmError(null);
        form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      } else {
        setPasswordError(null);
        setConfirmError(problem.message);
        form.querySelector<HTMLInputElement>('[name="confirm"]')?.focus();
      }
      return;
    }

    setPasswordError(null);
    setConfirmError(null);
    setFormError(null);
    const data = new FormData(form);
    startTransition(() => formAction(data));
  }

  // With JavaScript, submit in a transition so a failed attempt keeps what was
  // typed (a plain form action resets the fields). Without it, the form posts.
  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    submitForm(e.currentTarget);
  }

  return (
    <form ref={formRef} noValidate action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <Field id="password" label="New password" hint={PASSWORD_HINT} error={passwordError}>
          {(control) => (
            <PasswordInput
              {...control}
              name="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordError(null);
                setFormError(null);
                if (confirmError && e.target.value === confirm) setConfirmError(null);
              }}
              onBlur={() => {
                if (password.length > 0) {
                  const problem = passwordProblem(password);
                  if (problem) setPasswordError(problem.message);
                }
                if (confirm.length > 0 && confirm !== password) {
                  setConfirmError("Passwords don't match.");
                }
              }}
            />
          )}
        </Field>
        <PasswordStrength password={password} className="mt-2" />
      </div>

      <Field id="confirm" label="Confirm new password" error={confirmError}>
        {(control) => (
          <PasswordInput
            {...control}
            name="confirm"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setConfirmError(null);
              setFormError(null);
            }}
            onBlur={() => {
              if (confirm.length > 0 && confirm !== password) {
                setConfirmError("Passwords don't match.");
              }
            }}
          />
        )}
      </Field>

      {formError && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-sm leading-5 text-danger">{formError}</p>
          {!pending && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => {
                focusSubmit(formRef.current);
                if (formRef.current) submitForm(formRef.current);
              }}
            >
              Retry
            </Button>
          )}
        </div>
      )}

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
