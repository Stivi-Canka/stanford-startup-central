"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { changePassword, updateAccountType, updateDisplayName, type AccountFormState } from "@/app/actions/account";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength } from "@/components/auth/password-strength";
import { PASSWORD_HINT, PASSWORD_MIN, passwordProblem } from "@/components/auth/passwords";
import { RoleChoice } from "@/components/auth/role-choice";
import { buttonClass } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { useFocusFirstError } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { useToast } from "@/components/paper/toast";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { DISPLAY_NAME_MAX, cleanSingleLine, hasControlCharacters, roleLabel, type Role } from "@/lib/profiles";
import { charLength } from "@/lib/startups";

// The Settings forms. Each one posts to a Server Action in
// app/actions/account.ts, so they work before JavaScript loads. With
// JavaScript, they submit in a transition instead of as a form action, so a
// failed save keeps what was typed, and share the unified SaveRow + unsaved
// changes warning pattern.

const INITIAL: AccountFormState = { status: "idle" };

export function AccountTypeForm({ current }: { current: Role | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(updateAccountType, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  const firstRoleRef = useRef<HTMLInputElement>(null);

  const [savedRole, setSavedRole] = useState<Role | null>(current);
  const [selected, setSelected] = useState<Role | null>(current);
  const [savedFeedback, setSavedFeedback] = useState<{
    message: string;
    role: Role;
    needsOnboarding: boolean;
  } | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const dirty = selected !== savedRole;
  useUnsavedChangesWarning(dirty);

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "ok" && state.role) {
      const nextRole = state.role;
      const message = state.message ?? `Saved. Your account type is now ${roleLabel(nextRole)}.`;
      setSavedRole(nextRole);
      setSelected(nextRole);
      setRoleError(null);
      setSaveError(null);
      setSavedFeedback({ message, role: nextRole, needsOnboarding: Boolean(state.needsOnboarding) });
      toast({ message: `Account type set to ${roleLabel(nextRole)}.`, tone: "ok" });
      router.refresh();
    } else if (state.status === "error") {
      const message = state.message ?? "Couldn't save your account type. Please try again.";
      setSavedFeedback(null);
      if (state.field === "role") {
        setRoleError(message);
        setSaveError(null);
      } else {
        setRoleError(null);
        setSaveError(message);
      }
      toast({ message, tone: "danger" });
    }
  }, [state, router, toast]);

  function submitForm() {
    if (pending) return;
    if (!selected) {
      setRoleError("Choose Student, Founder, or Investor.");
      setSaveError(null);
      setSavedFeedback(null);
      firstRoleRef.current?.focus();
      return;
    }
    setRoleError(null);
    setSaveError(null);
    setSavedFeedback(null);
    const formData = new FormData();
    formData.set("role", selected);
    startTransition(() => formAction(formData));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <RoleChoice
        name="role"
        legend="Account type"
        hideLegend
        value={selected}
        onChange={(next) => {
          setSelected(next);
          setSavedFeedback(null);
          setRoleError(null);
          setSaveError(null);
        }}
        error={roleError}
        disabled={pending}
        firstInputRef={firstRoleRef}
      />
      <SaveRow
        label="Save account type"
        dirty={dirty}
        savedMessage={savedFeedback?.message ?? null}
        error={saveError}
        onRetry={submitForm}
        pending={pending}
      />
      {!dirty && !pending && savedFeedback?.needsOnboarding && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3">
          <p className="mr-auto text-sm leading-5 text-ink">
            Finish setting up your {roleLabel(savedFeedback.role).toLowerCase()} profile to unlock your dashboard.
          </p>
          <Link href="/onboarding" className={buttonClass({ variant: "primary", size: "sm" })}>
            Continue to onboarding
          </Link>
        </div>
      )}
    </form>
  );
}

export function DisplayNameForm({ current }: { current: string | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(updateDisplayName, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);

  const [saved, setSaved] = useState(current ?? "");
  const [value, setValue] = useState(current ?? "");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const dirty = cleanSingleLine(value) !== saved;
  useUnsavedChangesWarning(dirty);
  useFocusFirstError(formRef, state);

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
      setValue(nextSaved);
      setFieldError(null);
      setSaveError(null);
      setSavedMessage(state.message ?? "Saved.");
      toast({ message: nextSaved ? "Display name saved." : "Display name removed.", tone: "ok" });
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
      toast({ message, tone: "danger" });
    }
  }, [state, router, toast]);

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
        hint="Optional. Leave it empty to remove it."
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
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(changePassword, INITIAL);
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
      setSavedMessage(state.message ?? "Password changed. Use the new one next time you sign in.");
      toast({ message: "Password changed.", tone: "ok" });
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
      toast({ message, tone: "danger" });
    }
  }, [state, toast]);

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
                  setConfirmError("The two passwords don't match. Type the same password in both fields.");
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
                setConfirmError("The two passwords don't match. Type the same password in both fields.");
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
