"use client";

import type { UserIdentity } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { GoogleButton, GoogleMark } from "@/components/auth/google-button";
import { ConfirmDialog } from "@/components/dashboard/founder/confirm-dialog";
import { Button } from "@/components/paper/button";
import { focusHeading } from "@/components/paper/form";
import { useToast } from "@/components/paper/toast";
import { SMALL } from "@/components/paper/tokens";
import { loadClient } from "@/lib/supabase/lazy";
import { cn } from "@/lib/utils";

const NEXT = "/dashboard/account#connected-accounts";

/** Google accounts that sign in to this account: connect one, or disconnect it. */
export function ConnectedAccounts({
  google,
  canConnect,
  onlySignIn,
  verifies,
  failure,
}: {
  google: UserIdentity[];
  /** Offer the button: Google is configured, and there's a reason to connect (another) one. */
  canConnect: boolean;
  /** Google is the account's only way in, so it stays. */
  onlySignIn: boolean;
  /** The Stanford verification comes from Google. */
  verifies: boolean;
  /** Why connecting just failed, when it did. */
  failure: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState<UserIdentity | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(failure);
  const emailOf = (identity: UserIdentity) => String(identity.identity_data?.email ?? "Google account");

  async function disconnect(identity: UserIdentity) {
    setConfirming(null);
    setRemoving(identity.identity_id);
    setError(null);
    let failure: { code?: string; name?: string } | null;
    try {
      ({ error: failure } = await (await loadClient()).auth.unlinkIdentity(identity));
    } catch (err: unknown) {
      failure = err as { name?: string };
    }
    setRemoving(null);
    if (failure) {
      setError(authErrorMessage(failure, "Couldn't disconnect it. Please try again."));
      return;
    }
    toast({ message: "Google disconnected", tone: "ok" });
    // Its row is about to go, and its button with it.
    focusHeading("connected-accounts-title");
    router.refresh();
  }

  return (
    <div>
      {google.length > 0 && (
        <ul className="divide-y divide-rule border-y border-rule">
          {google.map((identity) => (
            <li key={identity.identity_id} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <GoogleMark />
              <p className={cn(SMALL, "min-w-0 flex-1 break-all text-ink")}>{emailOf(identity)}</p>
              {!onlySignIn && (
                <Button
                  variant="quiet"
                  size="sm"
                  loading={removing === identity.identity_id}
                  loadingLabel="Disconnecting…"
                  aria-disabled={(removing !== null && removing !== identity.identity_id) || undefined}
                  onClick={() => setConfirming(identity)}
                >
                  Disconnect
                  <span className="sr-only"> {emailOf(identity)}</span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {onlySignIn && <p className={cn(SMALL, "mt-3 text-ink-3")}>This is how you sign in.</p>}
      {canConnect && (
        <div className={cn(google.length > 0 && "mt-5")}>
          <p className={cn(SMALL, "mb-3 text-ink-2")}>A Stanford Google account also verifies you.</p>
          <GoogleButton mode="connect" next={NEXT} />
        </div>
      )}
      <p role={error ? "alert" : undefined} className={error ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <ConfirmDialog
        open={confirming !== null}
        title="Disconnect Google?"
        message={
          verifies
            ? "Your Stanford verification goes with it, and a startup you own is unlisted."
            : "You'll sign in with your email and password."
        }
        confirmLabel="Disconnect"
        danger={verifies}
        onConfirm={() => confirming && void disconnect(confirming)}
        onClose={() => setConfirming(null)}
      />
    </div>
  );
}
