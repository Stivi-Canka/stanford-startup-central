"use client";

import { BookOpen, Check, FolderPlus, GraduationCap, type LucideIcon } from "lucide-react";
import { startTransition, useActionState, useId } from "react";
import { setRole, type AccountFormState } from "@/app/actions/account";
import { Button } from "@/components/paper/button";
import { FOCUS_WITHIN, META } from "@/components/paper/tokens";
import { ROLES, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const INITIAL: AccountFormState = { status: "idle" };

/** The same icons as sign-up's choice (role-choice.tsx). */
const ICONS: Record<Role, LucideIcon> = {
  student: GraduationCap,
  founder: FolderPlus,
  investor: BookOpen,
};

/**
 * Submit in a transition instead of as a form action, so a failed save keeps
 * the choice (a form action resets the radios). Without JavaScript the form
 * posts as usual.
 */
export function submitWithoutReset(formAction: (payload: FormData) => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };
}

/**
 * Student, Founder, or Investor as three paper cards: paper-board with a
 * rule-strong hairline, an ink border and a filled check when chosen. A native
 * radio group (arrow keys move between them) that submits `name` in a plain
 * form. Used by the onboarding/dashboard first-visit picker and Settings.
 */
export function PaperRoleChoice({
  name = "role",
  legend,
  hideLegend = false,
  defaultValue,
  error,
  disabled,
  className,
}: {
  name?: string;
  legend: string;
  /** Keep the legend for screen readers only (when a visible heading already names the group). */
  hideLegend?: boolean;
  /** The type checked at first render. */
  defaultValue?: Role | null;
  /** Shown under the cards and read with each option. */
  error?: string | null;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className={cn("mb-3 text-[15px] font-semibold text-ink", hideLegend && "sr-only")}>{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {ROLES.map((role) => {
          const Icon = ICONS[role.value];
          const labelId = `${id}-${role.value}-label`;
          const descriptionId = `${id}-${role.value}-description`;
          return (
            <label
              key={role.value}
              className={cn(
                "group relative flex cursor-pointer select-none flex-col rounded-paper border bg-paper-board p-5 transition-colors duration-120 ease-out sm:min-h-[156px]",
                error ? "border-danger" : "border-rule-strong hover:border-field hover:bg-paper-sheet active:bg-paper-wash",
                // Chosen card: solid ink border doubled with an inset ring so it reads at a glance.
                "has-[:checked]:border-ink has-[:checked]:bg-paper-sheet has-[:checked]:shadow-[inset_0_0_0_1px_var(--ink)]",
                FOCUS_WITHIN,
                "has-[:disabled]:cursor-not-allowed has-[:disabled]:border-dashed has-[:disabled]:border-rule-strong has-[:disabled]:bg-paper-wash has-[:disabled]:text-ink-3",
              )}
            >
              <input
                type="radio"
                name={name}
                value={role.value}
                defaultChecked={defaultValue === role.value}
                aria-labelledby={labelId}
                // The error is read with each option (radios don't take aria-invalid).
                aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
                className="sr-only"
              />
              <span className="flex items-start justify-between gap-4">
                <Icon aria-hidden="true" className="h-6 w-6 text-ink-2 group-has-[:checked]:text-ink" strokeWidth={1.5} />
                <span
                  aria-hidden="true"
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-field bg-paper-sheet transition-colors duration-120 ease-out group-has-[:checked]:border-ink group-has-[:checked]:bg-ink"
                >
                  <Check className="h-3 w-3 text-paper-board opacity-0 group-has-[:checked]:opacity-100" strokeWidth={1.5} />
                </span>
              </span>
              <span className="mt-auto flex flex-col gap-1 pt-5">
                <span id={labelId} className="text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">
                  {role.label}
                </span>
                <span id={descriptionId} className="text-sm leading-5 text-ink-2">
                  {role.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p id={errorId} aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </fieldset>
  );
}

/**
 * Student, Founder, or Investor, then Continue (Server Action `setRole`, which
 * saves the role and redirects to `/onboarding` unless that role's profile is
 * already saved). Posts as a plain form before JavaScript loads; with it, a
 * failed save keeps the choice.
 */
export function RolePickerForm() {
  const [state, formAction, pending] = useActionState(setRole, INITIAL);

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      <PaperRoleChoice
        legend="I'm joining as"
        hideLegend
        error={state.status === "error" ? state.message : null}
        disabled={pending}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" loading={pending} loadingLabel="Saving…" className="min-w-[120px]">
          Continue
        </Button>
        <p className={META}>You can switch later in Settings without losing your saved answers.</p>
      </div>
    </form>
  );
}
