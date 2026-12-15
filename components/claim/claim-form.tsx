"use client";

import { useActionState } from "react";
import { claimStartup, type ClaimState } from "@/app/actions/claim";
import { buttonClass } from "@/components/paper/button";
import { CARD_TITLE } from "@/components/paper/tokens";

/**
 * Claim a draft listing with the token from a claim link. Nothing about the
 * startup is looked up until the person chooses to claim. A plain form, so it
 * works before JavaScript loads.
 */
export function ClaimForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ClaimState, FormData>(claimStartup, { status: "idle" });
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className={CARD_TITLE}>Claim a startup listing</h1>
        <p className="mt-2 text-[15px] leading-[22px] text-ink-2">
          The club prepared a draft listing for your startup. Claiming it makes you its owner and adds the Founder role
          to your account. It starts hidden, so you can review and complete it before you publish it.
        </p>
      </div>
      <input type="hidden" name="token" value={token} />
      <p
        id="claim-error"
        aria-live="polite"
        className={state.status === "error" ? "text-sm leading-5 text-danger" : "sr-only"}
      >
        {state.message}
      </p>
      <button
        type="submit"
        aria-disabled={pending || undefined}
        aria-describedby={state.status === "error" ? "claim-error" : undefined}
        className={buttonClass({ loading: pending, className: "w-full" })}
      >
        Claim the listing
      </button>
    </form>
  );
}
