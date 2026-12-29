"use client";

import { useId, useRef, useState, useTransition } from "react";
import { findAccount, resetTwoFactor, type FindAccountState, type FoundAccount } from "@/app/actions/admin-accounts";
import { Button } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Input } from "@/components/paper/field";
import { submitWithoutReset, useFocusFirstError, useServerForm } from "@/components/paper/form";
import { VerifiedBadge } from "@/components/paper/marks";
import { useToast } from "@/components/paper/toast";
import { CARD, H3, LABEL, SMALL } from "@/components/paper/tokens";
import { formatAbsoluteDate } from "@/lib/dates";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

const INITIAL: FindAccountState = { status: "idle" };
const failed = (message: string, previous: FindAccountState): FindAccountState => ({ status: "error", message, email: previous.email });
const CONFIRMED_MAX = 300;

/** Find an account by email, then reset its two-factor if they lost their authenticator. */
export function AccountLookup({ adminId }: { adminId: string }) {
  const [state, formAction, pending] = useServerForm(findAccount, INITIAL, failed);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  return (
    <div className="max-w-2xl">
      <form ref={formRef} action={formAction} onSubmit={submitWithoutReset(formAction)} noValidate role="search">
        <Field id="account-email" label="Account email" error={state.status === "error" ? state.message : null}>
          {(control) => (
            <div className="flex flex-wrap gap-2.5">
              <Input
                {...control}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="name@example.com"
                defaultValue={state.email}
                className="min-w-0 flex-1 basis-60"
              />
              <Button type="submit" loading={pending} loadingLabel="Looking…">
                Find account
              </Button>
            </div>
          )}
        </Field>
      </form>
      <div aria-live="polite" className="mt-6">
        {state.status === "none" && <p className={cn(SMALL, "text-ink-2")}>{state.message}</p>}
        {state.account && (
          <AccountCard
            key={`${state.account.id}-${state.account.authenticators}`}
            account={state.account}
            isSelf={state.account.id === adminId}
            onReset={() => {
              // The card re-reads itself without its Reset button, so focus goes back to the search.
              document.getElementById("account-email")?.focus();
              formRef.current?.requestSubmit();
            }}
          />
        )}
      </div>
    </div>
  );
}

function AccountCard({ account, isSelf, onReset }: { account: FoundAccount; isSelf: boolean; onReset: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [how, setHow] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const name = account.name?.trim() || account.email;

  const rows: [string, string | null][] = [
    ["Email", account.name?.trim() ? account.email : null],
    ["Startup", account.startup ? `${account.startup.name} (${account.startup.role})` : null],
    ["Investor", account.investorStatus ? account.investorStatus[0].toUpperCase() + account.investorStatus.slice(1) : null],
    ["Admin", account.isAdmin ? "Yes" : null],
    ["Joined", formatAbsoluteDate(account.joinedAt)],
    ["Last sign-in", account.lastSignInAt ? formatAbsoluteDate(account.lastSignInAt) : "Never"],
    ["Two-factor", account.authenticators === 0 ? "Not set up" : account.authenticators === 1 ? "1 authenticator" : `${account.authenticators} authenticators`],
  ];

  function reset() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => resetTwoFactor(account.id, how));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      toast({ message: "Two-factor reset. They're signed out everywhere.", tone: "ok" });
      onReset();
    });
  }

  return (
    <section aria-label={name} className={cn(CARD, "p-5")}>
      <h3 className={cn(H3, "flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]")}>
        {name}
        {account.verified && <VerifiedBadge compact />}
      </h3>
      <dl className="mt-3 border-t border-rule">
        {rows.map(([label, value]) =>
          value ? (
            <div key={label} className="grid grid-cols-[112px_minmax(0,1fr)] gap-x-3 border-b border-rule py-2.5">
              <dt className={LABEL}>{label}</dt>
              <dd className={cn(SMALL, "text-ink [overflow-wrap:anywhere]")}>{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {isSelf ? (
        <p className={cn(SMALL, "mt-4 text-ink-3")}>This is you. Manage your authenticators in Settings.</p>
      ) : (
        account.authenticators > 0 && (
          <Button variant="danger" size="sm" className="mt-4" onClick={() => setOpen(true)}>
            Reset two-factor
          </Button>
        )
      )}
      <PaperDialog open={open} onClose={() => setOpen(false)} busy={pending} labelledBy={titleId} size="sm">
        <form
          className="p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            reset();
          }}
        >
          <h2 id={titleId} className={cn(H3, "pr-10 [overflow-wrap:anywhere] [text-wrap:balance]")}>
            Reset two-factor for {name}?
          </h2>
          <p className={cn(SMALL, "mt-2 text-ink-2")}>
            Confirm who they are first, by video or in person. This removes their authenticators and signs them out.
          </p>
          <Field
            id="confirmed-by"
            label="How you confirmed it"
            hint="Kept in the audit log."
            error={error}
            className="mt-4"
          >
            {(control) => (
              <Input
                {...control}
                name="confirmed_by"
                value={how}
                maxLength={CONFIRMED_MAX}
                autoComplete="off"
                placeholder="Video call, showed Stanford ID"
                onChange={(event) => {
                  setHow(event.target.value);
                  setError(null);
                }}
              />
            )}
          </Field>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button type="submit" variant="danger" loading={pending} loadingLabel="Resetting…">
              Reset two-factor
            </Button>
            <Button variant="quiet" onClick={() => setOpen(false)} aria-disabled={pending || undefined}>
              Cancel
            </Button>
          </div>
        </form>
      </PaperDialog>
    </section>
  );
}
