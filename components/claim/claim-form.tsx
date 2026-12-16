"use client";

import { useActionState } from "react";
import { claimStartup, type ClaimState } from "@/app/actions/claim";
import { Button } from "@/components/paper/button";
import { CARD_TITLE, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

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
        <h1 className={CARD_TITLE}>Claim startup listing</h1>
        <p className={cn(SMALL, "mt-2 text-ink-2")}>
          Claiming grants ownership of an unlisted draft to review before publishing.
        </p>
      </div>
      <input type="hidden" name="token" value={token} />
      <p
        id="claim-error"
        aria-live="polite"
        className={state.status === "error" ? cn(SMALL, "text-danger") : "sr-only"}
      >
        {state.message}
      </p>
      <Button
        type="submit"
        loading={pending}
        loadingLabel="Claiming…"
        aria-describedby={state.status === "error" ? "claim-error" : undefined}
        className="w-full"
      >
        Claim listing
      </Button>
    </form>
  );
}
