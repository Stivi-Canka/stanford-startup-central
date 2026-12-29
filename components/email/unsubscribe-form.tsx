"use client";

import Link from "next/link";
import { useEffect, useId } from "react";
import { unsubscribeWithToken, type UnsubscribeScope, type UnsubscribeState } from "@/app/actions/email-unsubscribe";
import { Button } from "@/components/paper/button";
import { focusHeading, useServerForm } from "@/components/paper/form";
import { CARD_TITLE, LINK, SMALL, TOUCH_LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

const PREFERENCES = "/dashboard/account#notifications";

const WILL_STOP: Record<UnsubscribeScope, string> = {
  digest: "Stop receiving weekly digest emails.",
  notifications: "Stop receiving activity notification emails.",
};

const STOPPED: Record<UnsubscribeScope, string> = {
  digest: "Weekly digest emails are now off.",
  notifications: "Activity notification emails are now off.",
};

const DESC = cn(SMALL, "mt-2.5 text-pretty text-ink-2");

/** The expired or unknown link message, also used by the page for malformed links. */
export function UnsubscribeExpired({ titleId }: { titleId?: string }) {
  return (
    <div>
      <h1 id={titleId} className={CARD_TITLE}>
        Link expired
      </h1>
      <p className={DESC}>Manage email notifications anytime in Settings.</p>
      <p className="mt-5">
        <Link href={PREFERENCES} className={cn(LINK, TOUCH_LINK, SMALL)}>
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
  const [state, action, pending] = useServerForm<UnsubscribeState>(unsubscribeWithToken, { status: "idle" }, (message) => ({
    status: "error",
    message,
  }));
  const titleId = useId();

  // The answer replaces the form: start reading it at its heading.
  useEffect(() => {
    if (state.status === "done" || state.status === "expired") focusHeading(titleId);
  }, [state, titleId]);

  if (state.status === "expired") return <UnsubscribeExpired titleId={titleId} />;

  if (state.status === "done") {
    return (
      <div>
        <h1 id={titleId} className={CARD_TITLE}>
          Unsubscribed
        </h1>
        <p className={DESC}>{STOPPED[state.scope]}</p>
        <p className="mt-5">
          <Link href={PREFERENCES} className={cn(LINK, TOUCH_LINK, SMALL)}>
            Email preferences
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <div>
        <h1 className={CARD_TITLE}>Unsubscribe</h1>
        <p className={DESC}>{scope ? WILL_STOP[scope] : "Stop receiving these emails; in-app notifications stay on."}</p>
      </div>
      <input type="hidden" name="token" value={token} />
      {state.status === "error" && (
        <p role="alert" className={cn(SMALL, "text-danger")}>
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button type="submit" loading={pending} loadingLabel="Updating…">
          Unsubscribe
        </Button>
        <Link href={PREFERENCES} className={cn(LINK, TOUCH_LINK, SMALL)}>
          Email preferences
        </Link>
      </div>
    </form>
  );
}
