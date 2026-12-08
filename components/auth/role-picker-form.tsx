"use client";

import { useActionState } from "react";
import { setRole, type AccountFormState } from "@/app/actions/account";
import { APP_BUTTON } from "@/components/app/ui";
import { RoleChoice } from "@/components/auth/role-choice";

const INITIAL: AccountFormState = { status: "idle" };

/**
 * Founder or Investor, then Continue (Server Action setRole, which saves it and
 * reloads /dashboard for that type). A plain form: works before JavaScript loads.
 */
export function RolePickerForm() {
  const [state, formAction, pending] = useActionState(setRole, INITIAL);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <RoleChoice
        variant="app"
        legend="Account type"
        hideLegend
        error={state.status === "error" ? state.message : null}
        disabled={pending}
      />
      <div>
        <button type="submit" className={APP_BUTTON.primary} disabled={pending}>
          {pending ? "Saving..." : "Continue"}
        </button>
      </div>
    </form>
  );
}
