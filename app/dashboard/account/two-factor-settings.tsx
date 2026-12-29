"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { ConfirmDialog } from "@/components/dashboard/founder/confirm-dialog";
import { Button, buttonClass } from "@/components/paper/button";
import { focusHeading } from "@/components/paper/form";
import { useToast } from "@/components/paper/toast";
import { SMALL } from "@/components/paper/tokens";
import { formatAbsoluteDate } from "@/lib/dates";
import { loadClient } from "@/lib/supabase/lazy";
import { cn } from "@/lib/utils";

export type Authenticator = { id: string; name: string; addedAt: string };

const SETUP = `/auth/two-factor?next=${encodeURIComponent("/dashboard/account#two-factor")}`;

/** The account's authenticator apps: set up, add a backup, remove one. */
export function TwoFactorSettings({
  authenticators,
  required,
}: {
  authenticators: Authenticator[];
  /** Teams and admins keep at least one. */
  required: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState<Authenticator | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(item: Authenticator) {
    setConfirming(null);
    setRemoving(item.id);
    setError(null);
    let failure: { code?: string; name?: string } | null;
    try {
      const { auth } = await loadClient();
      ({ error: failure } = await auth.mfa.unenroll({ factorId: item.id }));
      // The session may have been signed in with the one that's gone.
      if (!failure) await auth.refreshSession();
    } catch (err: unknown) {
      failure = err as { name?: string };
    }
    setRemoving(null);
    if (failure) {
      setError(authErrorMessage(failure, "Couldn't remove it. Please try again."));
      return;
    }
    toast({ message: "Authenticator removed", tone: "ok" });
    // Its row is about to go, and its button with it.
    focusHeading("two-factor-title");
    router.refresh();
  }

  if (authenticators.length === 0) {
    return (
      <div>
        <p className={cn(SMALL, "mb-4 text-ink-2")}>
          {required ? "Teams and admins need it to make changes." : "Asks for a code from your phone when you sign in."}
        </p>
        <Link href={SETUP} className={buttonClass({ variant: required ? "primary" : "secondary" })}>
          Set up two-factor
        </Link>
      </div>
    );
  }

  const only = authenticators.length === 1;
  return (
    <div>
      <ul className="divide-y divide-rule border-y border-rule">
        {authenticators.map((item) => (
          <li key={item.id} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <div className="min-w-0">
              <p className={cn(SMALL, "break-words text-ink")}>{item.name}</p>
              <p className={cn(SMALL, "text-ink-3")}>Added {formatAbsoluteDate(item.addedAt)}</p>
            </div>
            {!(only && required) && (
              <Button
                variant="quiet"
                size="sm"
                loading={removing === item.id}
                loadingLabel="Removing…"
                aria-disabled={(removing !== null && removing !== item.id) || undefined}
                onClick={() => setConfirming(item)}
              >
                Remove
                <span className="sr-only"> {item.name}</span>
              </Button>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href={`${SETUP}&add=1`} className={buttonClass({ variant: "secondary" })}>
          Add a backup
        </Link>
        {only && <p className={cn(SMALL, "text-ink-3")}>A backup keeps you in if you lose this one.</p>}
      </div>
      <p role={error ? "alert" : undefined} className={error ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <ConfirmDialog
        open={confirming !== null}
        title={`Remove ${confirming?.name ?? "this authenticator"}?`}
        message={only ? "You won't be asked for a code any more." : "Its codes will stop working."}
        confirmLabel="Remove"
        danger
        onConfirm={() => confirming && void remove(confirming)}
        onClose={() => setConfirming(null)}
      />
    </div>
  );
}
