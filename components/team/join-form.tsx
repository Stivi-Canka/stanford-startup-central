"use client";

import { useActionState } from "react";
import { joinTeam, type JoinState } from "@/app/actions/team";
import { Button } from "@/components/paper/button";
import { CARD_TITLE, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

/** Join a startup's team with the token from an invite link. A plain form, so it works before JavaScript loads. */
export function JoinForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinTeam, { status: "idle" });
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className={CARD_TITLE}>Join startup team</h1>
        <p className={cn(SMALL, "mt-2 text-ink-2")}>
          Accepting grants editor access and adds the Founder role to your account.
        </p>
      </div>
      <input type="hidden" name="token" value={token} />
      <p id="join-error" aria-live="polite" className={state.status === "error" ? cn(SMALL, "text-danger") : "sr-only"}>
        {state.message}
      </p>
      <Button type="submit" loading={pending} loadingLabel="Joining…" className="w-full">
        Join team
      </Button>
    </form>
  );
}
