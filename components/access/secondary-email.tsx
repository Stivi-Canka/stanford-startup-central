"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { removeSecondaryEmail, requestSecondaryEmail, type SecondaryEmailState } from "@/app/actions/email-settings";
import { ConfirmDialog } from "@/components/dashboard/founder/confirm-dialog";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { useServerForm } from "@/components/paper/form";
import { VerifiedBadge } from "@/components/paper/marks";
import { SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Confirm a Stanford address by link, when the account signs in with another
// email. Three states: none (a form), pending (a link may be on its way, Resend,
// Remove) and verified (badge, Remove). Plain forms posting to Server Actions,
// so they work before JavaScript loads. Sending a link needs email to be
// switched on (the flag and the registered worker secret). The pending state
// reads the same whether or not the address is taken, so it never promises an
// email was sent. Which domains count is the database's setting, so a wrong
// one is reported by the server.

export type SecondaryEmail = { email: string; verified: boolean };

const IDLE: SecondaryEmailState = { status: "idle" };
const failed = (message: string): SecondaryEmailState => ({ status: "error", message });

export function SecondaryEmailSettings({
  current,
  emailOn,
}: {
  current: SecondaryEmail | null;
  /** Whether email is switched on for this site (links can be sent). */
  emailOn: boolean;
}) {
  const [requestState, requestAction, requesting] = useServerForm(requestSecondaryEmail, IDLE, failed);
  const [removeState, removeAction, removing] = useServerForm(removeSecondaryEmail, IDLE, failed);
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const outcomeRef = useRef<HTMLParagraphElement>(null);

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

  // A finished step swaps the controls for the next state's: the outcome takes the focus they lose.
  useEffect(() => {
    if (last && document.activeElement === document.body) outcomeRef.current?.focus();
  }, [last, requestState, removeState]);

  function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requesting || !emailOn) return;
    const formData = new FormData(event.currentTarget);
    if (!inputRef.current?.validity.valid) {
      setFieldError(value.trim() ? "Enter a valid email." : "Enter your Stanford email address.");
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
    if (current?.verified) setConfirming(true);
    else startTransition(() => removeAction(new FormData()));
  }

  const removeForm = (
    <form action={removeAction} onSubmit={submitRemove}>
      <Button type="submit" variant="quiet" size="sm" loading={removing} loadingLabel="Removing…">
        Remove
      </Button>
    </form>
  );

  const offNote = !emailOn && (
    <p className={cn(SMALL, "text-ink-3")}>Email is off for now.</p>
  );

  return (
    <div>
      {current?.verified ? (
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <p className={cn(SMALL, "break-all text-ink")}>{current.email}</p>
            <VerifiedBadge />
          </div>
          <p className={cn(SMALL, "mt-1.5 text-ink-2")}>Removing it locks your Student and Founder tools, and unlists a startup you own.</p>
          <div className="mt-4">{removeForm}</div>
        </div>
      ) : current ? (
        <div>
          <p className={cn(SMALL, "break-all text-ink")}>{current.email}</p>
          <p className={cn(SMALL, "mt-1.5 text-ink-2")}>
            Waiting for confirmation.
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
            label={<span className="sr-only">Stanford email</span>}
            hint={emailOn ? "Links expire in 24 hours." : undefined}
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
                required
                disabled={!emailOn}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setFieldError(null);
                  setLast(null);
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
          <p
            ref={outcomeRef}
            tabIndex={-1}
            className={cn("mt-3 outline-none", outcome.status === "error" ? "text-danger" : "text-ok")}
          >
            {outcome.message}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        title="Remove Stanford email?"
        message="Your Stanford verification goes with it, and a startup you own is unlisted."
        confirmLabel="Remove"
        danger
        onConfirm={() => {
          setConfirming(false);
          startTransition(() => removeAction(new FormData()));
        }}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}
