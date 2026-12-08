"use client";

import { useActionState } from "react";
import { setVisibility } from "@/app/dashboard/startup/actions";
import { APP_BUTTON } from "@/components/app/ui";
import { ChoiceGroup, FormStatus, submitWithoutReset } from "@/components/dashboard/founder/fields";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { cn } from "@/lib/utils";

// Listed or unlisted, with what each means for the people who'd see it. One
// option is always checked, so the action's errors are save failures (a lost
// session, a database error): the status line shows and announces them.

const initialState: ActionState = { status: "idle" };

const OPTIONS = [
  {
    value: "listed",
    label: "Listed",
    description: "Shown in the catalogue and to anyone with the link. Investors can follow it and read its updates.",
  },
  {
    value: "unlisted",
    label: "Unlisted",
    description: "Hidden from the catalogue, and only you can open its dossier. Followers stop seeing it and its updates until you list it again.",
  },
];

export function VisibilityForm({ listed }: { listed: boolean }) {
  const [state, formAction, pending] = useActionState(setVisibility, initialState);
  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="grid max-w-2xl gap-6">
      <ChoiceGroup
        legend="Who can see your startup"
        name="visibility"
        type="radio"
        layout="stack"
        options={OPTIONS}
        defaultChecked={[listed ? "listed" : "unlisted"]}
        idPrefix="visibility"
      />
      <div className="flex flex-col gap-3 border-t border-app-line pt-6 sm:flex-row sm:items-center">
        <button type="submit" disabled={pending} className={cn(APP_BUTTON.primary, "shrink-0 [@media(pointer:coarse)]:h-11")}>
          {pending ? "Saving…" : "Save visibility"}
        </button>
        <FormStatus pending={pending} pendingText="Saving…" state={state} />
      </div>
    </form>
  );
}
