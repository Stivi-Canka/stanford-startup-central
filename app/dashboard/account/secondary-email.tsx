"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { removeSecondaryEmail, requestSecondaryEmail, type SecondaryEmailState } from "@/app/actions/email-settings";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { VerifiedBadge } from "@/components/paper/marks";
import { META } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Settings' "Stanford email": add a stanford.edu address to earn the
// Stanford-verified badge when you sign in with another email. Three states:
// none (a form), pending (a link may be on its way, Resend, Remove) and verified
// (badge, Remove). Plain forms posting to Server Actions, so they work before
// JavaScript loads. Sending a link needs email to be switched on (the flag
// and the registered worker secret). The pending state reads the same whether
// or not the address is taken, so it never promises an email was sent.

export type SecondaryEmail = { email: string; verified: boolean };

const IDLE: SecondaryEmailState = { status: "idle" };

/** Same shape as the server check (private.is_stanford_email). */
const STANFORD_EMAIL = /^[^@\s]+@([a-z0-9-]+\.)*stanford\.edu$/;

function addressProblem(raw: string): string | null {
  const address = raw.trim().toLowerCase();
  if (!address) return "Enter your Stanford email address.";
  if (address.length > 320 || !STANFORD_EMAIL.test(address)) return "Use a stanford.edu address, like you@stanford.edu.";
  return null;
}

export function SecondaryEmailSettings({
  current,
  emailOn,
  signInVerified,
}: {
  current: SecondaryEmail | null;
  /** Whether email is switched on for this site (links can be sent). */
  emailOn: boolean;
  /** Whether the sign-in email already earns the badge. */
  signInVerified: boolean;
}) {
  const [requestState, requestAction, requesting] = useActionState(requestSecondaryEmail, IDLE);
  const [removeState, removeAction, removing] = useActionState(removeSecondaryEmail, IDLE);
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Show the latest outcome of either form, whichever ran last.
  const [last, setLast] = useState<"request" | "remove" | null>(null);
  const lastRequest = useRef(requestState);
  const lastRemove = useRef(removeState);
  useEffect(() => {
    if (lastRequest.current === requestState) return;
    lastRequest.current = requestState;
    setLast("request");
    if (requestState.status === "error" && requestState.field === "address") {
      setFieldError(requestState.message ?? null);
      inputRef.current?.focus();
    } else if (requestState.status === "ok") {
      setValue("");
      setFieldError(null);
    }
  }, [requestState]);
  useEffect(() => {
    if (lastRemove.current === removeState) return;
    lastRemove.current = removeState;
    setLast("remove");
  }, [removeState]);

  const outcome = last === "remove" ? removeState : last === "request" ? requestState : null;
  const showOutcome = outcome && outcome.status !== "idle" && !(outcome.status === "error" && outcome.field === "address");

  function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requesting || !emailOn) return;
    const formData = new FormData(event.currentTarget);
    const address = formData.get("address");
    const problem = typeof address === "string" ? addressProblem(address) : "Enter your Stanford email address.";
    if (problem) {
      setFieldError(problem);
      setLast(null);
      inputRef.current?.focus();
      return;
    }
    setFieldError(null);
    startTransition(() => requestAction(formData));
  }

  function submitResend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requesting || !emailOn) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => requestAction(formData));
  }

  function submitRemove(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (removing) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => removeAction(formData));
  }

  const removeForm = (
    <form action={removeAction} onSubmit={submitRemove}>
      <Button type="submit" variant="quiet" size="sm" loading={removing} loadingLabel="Removing…">
        Remove
      </Button>
    </form>
  );

  const offNote = !emailOn && (
    <p className={META}>
      Sending a verification link needs email, which isn&apos;t switched on for this site yet.
    </p>
  );

  return (
    <div className="max-w-xl">
      {signInVerified && (
        <p className={cn(META, "mb-4")}>Your sign-in email already earns the Stanford-verified badge, so this is optional.</p>
      )}

      {current?.verified ? (
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <p className="break-all text-[15px] leading-[22px] text-ink">{current.email}</p>
            <VerifiedBadge />
          </div>
          {!signInVerified && <p className={cn(META, "mt-1.5")}>Removing it also removes the Stanford-verified badge.</p>}
          <div className="mt-4">{removeForm}</div>
        </div>
      ) : current ? (
        <div>
          <p className="break-all text-[15px] leading-[22px] text-ink">{current.email}</p>
          <p className="mt-1.5 text-sm leading-5 text-ink-2">
            {emailOn ? "If that address can be verified, a link is on its way. Links work for 24 hours." : "Not confirmed yet."}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <form action={requestAction} onSubmit={submitResend}>
              <input type="hidden" name="address" value={current.email} />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={!emailOn}
                loading={requesting}
                loadingLabel="Sending…"
              >
                Resend link
              </Button>
            </form>
            {removeForm}
          </div>
          {offNote && <div className="mt-3">{offNote}</div>}
        </div>
      ) : (
        <form action={requestAction} onSubmit={submitRequest} noValidate className="flex flex-col gap-4">
          <Field
            id="settings-secondary-email"
            label="Stanford email"
            hint={emailOn ? "We'll send a link to confirm it. It works for 24 hours." : undefined}
            error={fieldError}
            className="max-w-md"
          >
            {(control) => (
              <Input
                {...control}
                ref={inputRef}
                name="address"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@stanford.edu"
                maxLength={320}
                disabled={!emailOn}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setFieldError(null);
                }}
              />
            )}
          </Field>
          <div>
            <Button type="submit" variant="secondary" disabled={!emailOn} loading={requesting} loadingLabel="Sending…">
              Send verification link
            </Button>
          </div>
          {offNote}
        </form>
      )}

      <div aria-live="polite" className={cn("text-sm leading-5", !showOutcome && "sr-only")}>
        {showOutcome && (
          <p className={cn("mt-3", outcome.status === "error" ? "text-danger" : "text-ok")}>{outcome.message}</p>
        )}
      </div>
    </div>
  );
}
