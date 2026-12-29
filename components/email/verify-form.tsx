"use client";

import Link from "next/link";
import { useEffect, useId } from "react";
import { signOut } from "@/app/actions/auth";
import { confirmSecondaryEmail, type VerifyEmailState } from "@/app/actions/email-verify";
import { AuthCard } from "@/components/auth/auth-card";
import { authButtonClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";
import { focusHeading, useServerForm } from "@/components/paper/form";

// "Confirm your Stanford email": one button that posts the link's token to a
// Server Action. A plain form, so it works before JavaScript loads; opening
// the link alone never confirms anything.

const IDLE: VerifyEmailState = { status: "idle" };

export function VerifyEmailForm({ token }: { token: string }) {
  const [state, formAction, pending] = useServerForm<VerifyEmailState>(confirmSecondaryEmail, IDLE, () => ({ status: "error" }));
  const titleId = useId();

  // The answer replaces the form: start reading it at its heading.
  useEffect(() => {
    if (state.status === "ok" || state.status === "expired") focusHeading(titleId);
  }, [state, titleId]);

  if (state.status === "ok") {
    return (
      <AuthCard
        title="Stanford email verified"
        titleId={titleId}
        description={<p>The Stanford-verified badge now appears on your profile.</p>}
      >
        <div className="flex flex-col gap-3">
          <Link href="/dashboard" className={authButtonClass()}>
            Open dashboard
          </Link>
          <Link href="/dashboard/account#secondary-email" className={authButtonClass("secondary")}>
            Open Settings
          </Link>
        </div>
      </AuthCard>
    );
  }

  if (state.status === "expired") return <VerifyLinkExpired titleId={titleId} />;

  return (
    <AuthCard
      title="Confirm Stanford email"
      description={<p>Confirm this address to display the Stanford-verified badge.</p>}
    >
      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="token" value={token} />
        <Button type="submit" loading={pending} loadingLabel="Confirming…" className="w-full">
          Confirm Stanford email
        </Button>
        {state.status === "error" && (
          <p role="alert" className="text-sm leading-5 text-danger">
            Couldn&apos;t confirm it. Please try again.
          </p>
        )}
        {state.status === "wrong_account" && (
          <p role="alert" className="text-sm leading-5 text-danger">
            This link is for a different account. Sign out, then confirm.
          </p>
        )}
      </form>
      {state.status === "wrong_account" && (
        <form action={signOut} className="mt-3">
          <input type="hidden" name="next" value={`/email/verify?t=${token}`} />
          <Button type="submit" variant="secondary" className="w-full">
            Sign out
          </Button>
        </form>
      )}
    </AuthCard>
  );
}

/** The link didn't work: expired, used, or incomplete. */
export function VerifyLinkExpired({ titleId }: { titleId?: string }) {
  return (
    <AuthCard
      title="Link expired"
      titleId={titleId}
      description={<p>Request a new verification link in Settings.</p>}
    >
      <Link href="/dashboard/account#secondary-email" className={authButtonClass()}>
        Open Settings
      </Link>
    </AuthCard>
  );
}
