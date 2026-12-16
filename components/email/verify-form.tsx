"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmSecondaryEmail, type VerifyEmailState } from "@/app/actions/email-verify";
import { AuthCard } from "@/components/auth/auth-card";
import { authButtonClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";

// "Confirm your Stanford email": one button that posts the link's token to a
// Server Action. A plain form, so it works before JavaScript loads; opening
// the link alone never confirms anything.

const IDLE: VerifyEmailState = { status: "idle" };

export function VerifyEmailForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(confirmSecondaryEmail, IDLE);

  if (state.status === "ok") {
    return (
      <AuthCard
        title="Stanford email verified"
        description={<p role="status">The Stanford-verified badge now appears on your profile.</p>}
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

  if (state.status === "expired") return <VerifyLinkExpired />;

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
            Verification failed. Try again.
          </p>
        )}
        {state.status === "wrong_account" && (
          <p role="alert" className="text-sm leading-5 text-danger">
            This link is for a different account. Sign out, or open it in a private window.
          </p>
        )}
      </form>
    </AuthCard>
  );
}

/** The link didn't work: expired, used, or incomplete. */
export function VerifyLinkExpired() {
  return (
    <AuthCard
      title="Link expired"
      description={<p role="status">Request a new verification link in Settings.</p>}
    >
      <Link href="/dashboard/account#secondary-email" className={authButtonClass()}>
        Open Settings
      </Link>
    </AuthCard>
  );
}
