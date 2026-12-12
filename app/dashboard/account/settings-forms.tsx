"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { changePassword, updateAccountType, updateDisplayName, type AccountFormState } from "@/app/actions/account";
import { PASSWORD_HINT, PASSWORD_MIN } from "@/components/auth/passwords";
import { SaveRow } from "@/components/paper/save-row";
import { buttonClass } from "@/components/paper/button";
import { PasswordInput } from "@/components/auth/password-input";
import { RoleChoice } from "@/components/auth/role-choice";
import { submitWithoutReset } from "@/components/paper/form";
import { Field, Input } from "@/components/paper/field";
import { META } from "@/components/paper/tokens";
import { DISPLAY_NAME_MAX, roleLabel, type Role } from "@/lib/profiles";
import { charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The Settings forms. Each one posts to a Server Action in
// app/actions/account.ts, so they work before JavaScript loads. With
// JavaScript, they submit in a transition instead of as a form action, so a
// failed save keeps what was typed (form actions reset the fields).

const INITIAL: AccountFormState = { status: "idle" };

export function AccountTypeForm({ current }: { current: Role | null }) {
  const [state, formAction, pending] = useActionState(updateAccountType, INITIAL);
  const onSubmit = submitWithoutReset(formAction);
  const [selected, setSelected] = useState<Role | null>(current);

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-5">
      <div>
        <RoleChoice
          name="role"
          legend="Account type"
          hideLegend
          value={selected}
          onChange={setSelected}
          error={state.status === "error" ? state.message : null}
          disabled={pending}
        />
        <p className={cn(META, "mt-2")}>
          You can switch dashboards without losing your saved answers.
        </p>
      </div>
      <SaveRow label="Save account type" success={state.status === "ok" ? state.message : null} pending={pending} />
      {state.status === "ok" && state.needsOnboarding && state.role && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3">
          <p className="mr-auto text-sm leading-5 text-ink">
            Finish setting up your {roleLabel(state.role).toLowerCase()} profile to unlock your dashboard.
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
  const [state, formAction, pending] = useActionState(updateDisplayName, INITIAL);
  const onSubmit = submitWithoutReset(formAction);
  const [value, setValue] = useState(current ?? "");
  const error = state.status === "error" ? state.message : null;

  // Show the name as saved (trimmed, spaces collapsed).
  useEffect(() => {
    if (state.status === "ok" && state.value !== undefined) setValue(state.value);
  }, [state]);

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-5">
      {/* The section's heading already says "Display name"; the field keeps it for screen readers. */}
      <Field
        id="settings-display-name"
        label={<span className="sr-only">Display name</span>}
        hint="Optional. Leave it empty to remove it."
        error={error}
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
            onChange={(e) => setValue(e.target.value)}
          />
        )}
      </Field>
      <SaveRow label="Save display name" success={state.status === "ok" ? state.message : null} pending={pending} />
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, INITIAL);
  const onSubmit = submitWithoutReset(formAction);
  const formRef = useRef<HTMLFormElement>(null);
  const error = state.status === "error" ? state.message : null;
  // An error without a field belongs to both: it shows under the first and marks both.
  const passwordError = error && state.field !== "confirm" ? error : null;
  const confirmError = error && state.field === "confirm" ? error : null;
  const confirmInvalid = Boolean(error && state.field !== "password");

  // Clear both fields once the new password is saved.
  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    // noValidate: the server's messages show inline (linked to the field)
    // instead of the browser's bubble; it checks the same rules.
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Field id="settings-password" label="New password" hint={PASSWORD_HINT} error={passwordError} className="max-w-md">
        {(control) => (
          <PasswordInput {...control} name="password" autoComplete="new-password" required minLength={PASSWORD_MIN} />
        )}
      </Field>
      <Field id="settings-confirm" label="Confirm new password" error={confirmError} className="max-w-md">
        {(control) => (
          <PasswordInput
            {...control}
            aria-invalid={confirmInvalid || undefined}
            aria-describedby={
              confirmError ? control["aria-describedby"] : confirmInvalid ? "settings-password-error" : undefined
            }
            name="confirm"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
          />
        )}
      </Field>
      <SaveRow label="Change password" success={state.status === "ok" ? state.message : null} pending={pending} />
    </form>
  );
}
