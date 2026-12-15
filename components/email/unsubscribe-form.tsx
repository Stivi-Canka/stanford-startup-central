"use client";

import Link from "next/link";
import { useActionState } from "react";
import { unsubscribeWithToken, type UnsubscribeScope, type UnsubscribeState } from "@/app/actions/email-unsubscribe";
import { buttonClass } from "@/components/paper/button";
import { CARD_TITLE, LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

const PREFERENCES = "/dashboard/account#notifications";

const WILL_STOP: Record<UnsubscribeScope, string> = {
  digest: "You'll stop getting the weekly digest.",
  notifications:
    "You'll stop getting emails about intros, applications, matches, events and updates from startups you follow.",
};

const STOPPED: Record<UnsubscribeScope, string> = {
  digest: "You won't get the weekly digest anymore.",
  notifications: "You won't get emails about intros, applications, matches, events or updates anymore.",
};

const BODY = "mt-2 text-[15px] leading-[22px] text-ink-2";

/** The expired or unknown link message, also used by the page for malformed links. */
export function UnsubscribeExpired() {
  return (
    <div>
      <h1 className={CARD_TITLE}>This link has expired</h1>
      <p className={BODY}>
        It may be from an old email. You can turn emails on or off anytime in your email preferences.
      </p>
      <p className="mt-5">
        <Link href={PREFERENCES} className={cn(LINK, "text-[15px]")}>
          Email preferences
        </Link>
      </p>
    </div>
  );
}

/**
 * Confirm an unsubscribe from an email link. A plain form posting to a Server
 * Action, so it works before JavaScript loads, and nothing changes until the
 * button is pressed.
 */
export function UnsubscribeForm({ token, scope }: { token: string; scope: UnsubscribeScope | null }) {
  const [state, action, pending] = useActionState<UnsubscribeState, FormData>(unsubscribeWithToken, { status: "idle" });

  if (state.status === "expired") return <UnsubscribeExpired />;

  if (state.status === "done") {
    return (
      <div role="status">
        <h1 className={CARD_TITLE}>You&apos;re unsubscribed</h1>
        <p className={BODY}>{STOPPED[state.scope]} Notifications in the app don&apos;t change.</p>
        <p className={BODY}>You can turn emails back on anytime.</p>
        <p className="mt-5">
          <Link href={PREFERENCES} className={cn(LINK, "text-[15px]")}>
            Email preferences
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className={CARD_TITLE}>Unsubscribe from emails</h1>
        <p className={BODY}>
          {scope ? WILL_STOP[scope] : "You'll stop getting this kind of email."} Notifications in the app don&apos;t
          change.
        </p>
      </div>
      <input type="hidden" name="token" value={token} />
      <p aria-live="polite" className={state.status === "error" ? "text-sm leading-5 text-danger" : "sr-only"}>
        {state.status === "error" ? state.message : ""}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" aria-disabled={pending || undefined} className={buttonClass({ loading: pending })}>
          Unsubscribe
        </button>
        <Link href={PREFERENCES} className={cn(LINK, "text-[15px]")}>
          Email preferences
        </Link>
      </div>
    </form>
  );
}
