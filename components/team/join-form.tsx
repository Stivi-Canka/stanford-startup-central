"use client";

import { useActionState } from "react";
import { joinTeam, type JoinState } from "@/app/actions/team";
import { buttonClass } from "@/components/paper/button";
import { CARD_TITLE } from "@/components/paper/tokens";

/** Join a startup's team with the token from an invite link. A plain form, so it works before JavaScript loads. */
export function JoinForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinTeam, { status: "idle" });
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className={CARD_TITLE}>Join a startup team</h1>
        <p className="mt-2 text-[15px] leading-[22px] text-ink-2">
          You were invited to help run a startup on Stanford Startup Central: edit its listing, post updates and answer
          intro requests. Joining adds the Founder role to your account.
        </p>
      </div>
      <input type="hidden" name="token" value={token} />
      <p id="join-error" aria-live="polite" className={state.status === "error" ? "text-sm leading-5 text-danger" : "sr-only"}>
        {state.message}
      </p>
      <button type="submit" aria-disabled={pending || undefined} className={buttonClass({ loading: pending, className: "w-full" })}>
        Join the team
      </button>
    </form>
  );
}
