"use client";

import { BookOpen, FolderPlus, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { changePassword, updateAccountType, updateDisplayName, type AccountFormState } from "@/app/actions/account";
import { PASSWORD_HINT, PASSWORD_MIN } from "@/components/auth/passwords";
import { Button, buttonClass } from "@/components/paper/button";
import { ChoiceList, type ChoiceOption } from "@/components/paper/choice-list";
import { Field, Input } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { FOCUS, META } from "@/components/paper/tokens";
import { DISPLAY_NAME_MAX, roleLabel, type Role } from "@/lib/profiles";
import { charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The Settings forms. Each one posts to a Server Action in
// app/actions/account.ts, so they work before JavaScript loads. With
// JavaScript, they submit in a transition instead of as a form action, so a
// failed save keeps what was typed (form actions reset the fields).

const INITIAL: AccountFormState = { status: "idle" };

const ACCOUNT_TYPE_OPTIONS: readonly ChoiceOption<Role>[] = [
  {
    value: "student",
    title: "Student",
    description: "Follow startups, build your profile and upload a resume.",
    icon: GraduationCap,
  },
  {
    value: "founder",
    title: "Founder",
    description: "List your startup and share progress updates.",
    icon: FolderPlus,
  },
  {
    value: "investor",
    title: "Investor",
    description: "Follow startups and read their updates.",
    icon: BookOpen,
  },
];

function useSubmitInTransition(formAction: (data: FormData) => void) {
  const [, startTransition] = useTransition();
  return (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };
}

/** Fire an accessible ok toast whenever a settings Server Action returns status="ok". */
function useToastOnSave(state: AccountFormState) {
  const { toast } = useToast();
  const lastState = useRef(state);
  useEffect(() => {
    if (lastState.current === state) return;
    lastState.current = state;
    if (state.status === "ok" && state.message) {
      toast({ message: state.message, tone: "ok" });
    }
  }, [state, toast]);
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
      className={cn(
        !text ? "sr-only" : "font-mono text-xs leading-4",
        text && (pending ? "text-ink-3" : "text-ok motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"),
      )}
    >
      {text}
    </p>
  );
}

function SaveRow({ label, state, pending }: { label: string; state: AccountFormState; pending: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button type="submit" variant="secondary" loading={pending} loadingLabel="Saving…">
        {label}
      </Button>
      <SavedNote state={state} pending={pending} />
    </div>
  );
}

export function AccountTypeForm({ current }: { current: Role | null }) {
  const [state, formAction, pending] = useActionState(updateAccountType, INITIAL);
  const onSubmit = useSubmitInTransition(formAction);
  const [selected, setSelected] = useState<Role | null>(current);
  useToastOnSave(state);

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-5">
      <div>
        <ChoiceList
          name="role"
          legend="Account type"
          hideLegend
          columns={3}
          options={ACCOUNT_TYPE_OPTIONS}
          value={selected}
          onChange={setSelected}
          error={state.status === "error" ? state.message : null}
          disabled={pending}
        />
        <p className={cn(META, "mt-2")}>
          Switching changes which dashboard you see. Each account type&apos;s saved profile answers are kept.
        </p>
      </div>
      <SaveRow label="Save account type" state={state} pending={pending} />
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
  const onSubmit = useSubmitInTransition(formAction);
  const [value, setValue] = useState(current ?? "");
  const error = state.status === "error" ? state.message : null;
  useToastOnSave(state);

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
      <SaveRow label="Save display name" state={state} pending={pending} />
    </form>
  );
}

/** A password input with a Show / Hide button inside its right edge. */
function PasswordInput({ id, ...props }: Omit<React.ComponentProps<"input">, "type"> & { id: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} id={id} type={visible ? "text" : "password"} className="pr-16" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        className={cn(
          "absolute inset-y-px right-px flex min-w-14 items-center justify-center rounded-r-[5px] px-3 font-mono text-xs font-medium text-ink-2 transition-colors duration-120 ease-out hover:bg-paper-wash hover:text-ink active:bg-paper-back",
          FOCUS,
          "focus-visible:outline-offset-0",
        )}
      >
        {visible ? "Hide" : "Show"}
        <span className="sr-only"> password</span>
      </button>
    </div>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, INITIAL);
  const onSubmit = useSubmitInTransition(formAction);
  const formRef = useRef<HTMLFormElement>(null);
  const error = state.status === "error" ? state.message : null;
  // An error without a field belongs to both: it shows under the first and marks both.
  const passwordError = error && state.field !== "confirm" ? error : null;
  const confirmError = error && state.field === "confirm" ? error : null;
  const confirmInvalid = Boolean(error && state.field !== "password");
  useToastOnSave(state);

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
      <SaveRow label="Change password" state={state} pending={pending} />
    </form>
  );
}
