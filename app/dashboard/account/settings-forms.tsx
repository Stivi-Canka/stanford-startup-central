"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { changePassword, updateDisplayName, type AccountFormState } from "@/app/actions/account";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength } from "@/components/auth/password-strength";
import { PASSWORD_HINT, PASSWORD_MIN, passwordProblem } from "@/components/auth/passwords";
import { Field, Input } from "@/components/paper/field";
import { useFocusFirstError, useServerForm } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { DISPLAY_NAME_MAX, cleanSingleLine, hasControlCharacters } from "@/lib/profiles";
import { charLength } from "@/lib/startups";

// The Settings forms. Each one posts to a Server Action in
// app/actions/account.ts, so they work before JavaScript loads. With
// JavaScript, they submit in a transition instead of as a form action, so a
// failed save keeps what was typed, and share the unified SaveRow + unsaved
// changes warning pattern.

const INITIAL: AccountFormState = { status: "idle" };
const failed = (message: string): AccountFormState => ({ status: "error", message });

export function DisplayNameForm({ current }: { current: string | null }) {
  const router = useRouter();
  const [state, formAction, pending] = useServerForm(updateDisplayName, INITIAL, failed);
  const formRef = useRef<HTMLFormElement>(null);

  const [saved, setSaved] = useState(current ?? "");
  const [value, setValue] = useState(current ?? "");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const dirty = cleanSingleLine(value) !== saved;
  useUnsavedChangesWarning(dirty);
  useFocusFirstError(formRef, state);

  const submittedRef = useRef<string | null>(null);

  function validateDisplayName(raw: string): string | null {
    const cleaned = cleanSingleLine(raw);
    if (charLength(cleaned) > DISPLAY_NAME_MAX) {
      return `Use ${DISPLAY_NAME_MAX} characters or fewer.`;
    }
    if (hasControlCharacters(cleaned)) {
      return "Remove the hidden characters from the name, then save again.";
    }
    return null;
  }

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "ok") {
      const nextSaved = state.value ?? "";
      setSaved(nextSaved);
      // Anything typed while it saved stays, as an unsaved change.
      setValue((typed) => (typed === submittedRef.current ? nextSaved : typed));
      setFieldError(null);
      setSaveError(null);
      // SaveRow answers in place, so success doesn't also toast.
      setSavedMessage(state.message ?? "Saved");
      router.refresh();
    } else if (state.status === "error") {
      const message = state.message ?? "Couldn't save your display name. Please try again.";
      setSavedMessage(null);
      if (state.field === "displayName") {
        setFieldError(message);
        setSaveError(null);
      } else {
        setFieldError(null);
        setSaveError(message);
      }
    }
  }, [state, router]);

  function submitForm() {
    if (pending) return;
    const problem = validateDisplayName(value);
    if (problem) {
      setFieldError(problem);
      setSaveError(null);
      setSavedMessage(null);
      formRef.current?.querySelector<HTMLInputElement>('[name="displayName"]')?.focus();
      return;
    }
    setFieldError(null);
    setSaveError(null);
    setSavedMessage(null);
    const formData = new FormData();
    formData.set("displayName", value);
    submittedRef.current = value;
    startTransition(() => formAction(formData));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {/* The section's heading already says "Display name"; the field keeps it for screen readers. */}
      <Field
        id="settings-display-name"
        label={<span className="sr-only">Display name</span>}
        hint="Leave empty to remove."
        error={fieldError}
        count={charLength(value)}
        max={DISPLAY_NAME_MAX}
        className="max-w-md"
      >
        {(control) => (
          <Input
            {...control}
            name="displayName"
            type="text"
            autoComplete="name"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setFieldError(null);
              setSaveError(null);
              setSavedMessage(null);
            }}
            onBlur={() => {
              const problem = validateDisplayName(value);
              if (problem) setFieldError(problem);
            }}
          />
        )}
      </Field>
      <SaveRow
        label="Save display name"
        dirty={dirty}
        savedMessage={savedMessage}
        error={saveError}
        onRetry={submitForm}
        pending={pending}
      />
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useServerForm(changePassword, INITIAL, failed);
  const formRef = useRef<HTMLFormElement>(null);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const dirty = password.length > 0 || confirm.length > 0;
  useUnsavedChangesWarning(dirty);
  useFocusFirstError(formRef, state);

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "ok") {
      setPassword("");
      setConfirm("");
      setPasswordError(null);
      setConfirmError(null);
      setSaveError(null);
      setSavedMessage(state.message ?? "Password changed");
    } else if (state.status === "error") {
      const message = state.message ?? "Couldn't change your password. Please try again.";
      setSavedMessage(null);
      if (state.field === "password") {
        setPasswordError(message);
        setConfirmError(null);
        setSaveError(null);
      } else if (state.field === "confirm") {
        setConfirmError(message);
        setPasswordError(null);
        setSaveError(null);
      } else {
        setPasswordError(null);
        setConfirmError(null);
        setSaveError(message);
      }
    }
  }, [state]);

  function submitForm() {
    if (pending) return;
    const problem = passwordProblem(password, confirm);
    if (problem) {
      setSaveError(null);
      setSavedMessage(null);
      if (problem.field === "password") {
        setPasswordError(problem.message);
        setConfirmError(null);
        formRef.current?.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      } else {
        setPasswordError(null);
        setConfirmError(problem.message);
        formRef.current?.querySelector<HTMLInputElement>('[name="confirm"]')?.focus();
      }
      return;
    }

    setPasswordError(null);
    setConfirmError(null);
    setSaveError(null);
    setSavedMessage(null);
    const formData = new FormData();
    formData.set("password", password);
    formData.set("confirm", confirm);
    startTransition(() => formAction(formData));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    // noValidate: inline messages replace browser validation bubbles while keeping native semantics.
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="max-w-md">
        <Field id="settings-password" label="New password" hint={PASSWORD_HINT} error={passwordError}>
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
                setSaveError(null);
                setSavedMessage(null);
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

      <Field id="settings-confirm" label="Confirm new password" error={confirmError} className="max-w-md">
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
              setSaveError(null);
              setSavedMessage(null);
            }}
            onBlur={() => {
              if (confirm.length > 0 && confirm !== password) {
                setConfirmError("Passwords don't match.");
              }
            }}
          />
        )}
      </Field>

      <SaveRow
        label="Change password"
        dirty={dirty}
        savedMessage={savedMessage}
        error={saveError}
        onRetry={submitForm}
        pending={pending}
      />
    </form>
  );
}
