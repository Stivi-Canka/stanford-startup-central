"use client";

import { useActionState } from "react";
import { setRole, type AccountFormState } from "@/app/actions/account";
import { RoleChoice } from "@/components/auth/role-choice";
import { Button } from "@/components/paper/button";
import { submitWithoutReset } from "@/components/paper/form";
import { SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

const INITIAL: AccountFormState = { status: "idle" };

/**
 * Student, Founder, Investor or "Just following", then Continue (Server Action
 * `setRole`, which records the choice and goes on to that role's next step in
 * `/onboarding`, or to the dashboard). Posts as a plain form before JavaScript loads; with it, a
 * failed save keeps the choice.
 */
export function RolePickerForm() {
  const [state, formAction, pending] = useActionState(setRole, INITIAL);

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      <RoleChoice
        legend="I'm joining as"
        hideLegend
        error={state.status === "error" ? state.message : null}
        disabled={pending}
      />
      <div className="flex flex-col gap-3 border-t border-rule pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className={cn(SMALL, "text-ink-3")}>You can add roles later in Settings.</p>
        <Button type="submit" loading={pending} loadingLabel="Saving…" className="w-full sm:w-auto sm:min-w-[120px]">
          Continue
        </Button>
      </div>
    </form>
  );
}
