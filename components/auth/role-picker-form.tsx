"use client";

import { useActionState } from "react";
import { setRole, type AccountFormState } from "@/app/actions/account";
import { APP_BUTTON } from "@/components/app/ui";
import { RoleChoice } from "@/components/auth/role-choice";
import { submitWithoutReset } from "@/components/dashboard/founder/fields";

const INITIAL: AccountFormState = { status: "idle" };

/**
 * Founder or Investor, then "Save account type" (Server Action setRole, which
 * saves it and reloads /dashboard for that type). Posts as a plain form before
 * JavaScript loads; with it, a failed save keeps the choice (a form action
 * would reset the radios).
 */
export function RolePickerForm() {
  const [state, formAction, pending] = useActionState(setRole, INITIAL);

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      <RoleChoice
        variant="app"
        legend="Account type"
        hideLegend
        error={state.status === "error" ? state.message : null}
        disabled={pending}
      />
      <div>
        <button type="submit" className={APP_BUTTON.primary} disabled={pending}>
          {pending ? "Saving…" : "Save account type"}
        </button>
      </div>
    </form>
  );
}
