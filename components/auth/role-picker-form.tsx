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
 * Student, Founder, or Investor, then Continue (Server Action `setRole`, which
 * saves the role and redirects to `/onboarding` unless that role's profile is
 * already saved). Posts as a plain form before JavaScript loads; with it, a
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" loading={pending} loadingLabel="Saving…" className="min-w-[120px]">
          Continue
        </Button>
        <p className={cn(SMALL, "text-ink-2")}>You can change or add roles anytime in Settings.</p>
      </div>
    </form>
  );
}
