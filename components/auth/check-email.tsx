"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { AuthCard, AuthEmail, EmailDeliveryNote } from "@/components/auth/auth-card";
import { authErrorMessage, emailProblem } from "@/components/auth/auth-errors";
import { DEFAULT_DESTINATION, confirmUrl } from "@/components/auth/landing";
import { parsePending, readPendingRaw, subscribePending } from "@/components/auth/pending-sign-up";
import { AUTH_LINK, authButtonClass, authStatusClass } from "@/components/auth/styles";
import { Field, Input } from "@/components/paper/field";
import { TOUCH_LINK } from "@/components/paper/tokens";
import { loadClient } from "@/lib/supabase/lazy";
import { cn } from "@/lib/utils";

type Status = { kind: "sent" | "error"; message: string } | null;

/**
 * After sign-up: names the address the confirmation link went to (from this
 * tab's sessionStorage) and resends it on request. Opened any other way (no
 * stored address, e.g. from an expired link), it asks for the email first.
 */
export function CheckEmail() {
  // undefined while rendering on the server and hydrating; then the stored value.
  const raw = useSyncExternalStore<string | null | undefined>(subscribePending, readPendingRaw, () => undefined);
  const pending = raw === undefined ? undefined : parsePending(raw);

  const emailId = useId();
  const statusId = useId();
  const [typedEmail, setTypedEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [sending, setSending] = useState(false);

  async function resend(email: string, next: string, known: boolean) {
    if (sending) return;
    setSending(true);
    setStatus(null);
    try {
      const supabase = await loadClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: confirmUrl(window.location.origin, next) },
      });
      setStatus(
        error
          ? { kind: "error", message: authErrorMessage(error, "Couldn't send the email. Please try again.") }
          : {
              kind: "sent",
              message: known
                ? "Sent again."
                : "If that address is waiting for confirmation, a new link is on its way.",
            },
      );
    } catch (err: unknown) {
      setStatus({ kind: "error", message: authErrorMessage(err as { name?: string }, "Couldn't send the email. Please try again.") });
    } finally {
      setSending(false);
    }
  }

  const statusLine = (
    <p
      id={statusId}
      aria-live="polite"
      className={authStatusClass(status ? (status.kind === "error" ? "error" : "ok") : null)}
    >
      {status?.message}
    </p>
  );

  const footer = (
    <>
      <p>
        Already confirmed?{" "}
        <Link href="/auth/login" className={cn(AUTH_LINK, TOUCH_LINK)}>
          Sign in
        </Link>
      </p>
      <p>
        {pending ? "Wrong address? " : "No account yet? "}
        <Link href="/auth/sign-up" className={cn(AUTH_LINK, TOUCH_LINK)}>
          {pending ? "Sign up again" : "Create an account"}
        </Link>
      </p>
    </>
  );

  if (pending) {
    return (
      <AuthCard
        title="Check your email"
        description={
          <p>
            We sent a link to <AuthEmail email={pending.email} end="." /> Open it in this browser.
          </p>
        }
        footer={footer}
      >
        <div className="flex flex-col gap-4">
          <button
            type="button"
            className={authButtonClass("secondary")}
            aria-disabled={sending || undefined}
            aria-busy={sending || undefined}
            aria-describedby={statusId}
            onClick={() => resend(pending.email, pending.next, true)}
          >
            {sending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
            {sending ? "Sending…" : "Resend email"}
          </button>
          {statusLine}
          <EmailDeliveryNote />
        </div>
      </AuthCard>
    );
  }

  if (pending === undefined) {
    // Server render and hydration: no address yet, nothing to act on.
    return (
      <AuthCard
        title="Check your email"
        description="We sent you a link. Open it in this browser."
        footer={footer}
      >
        {/* The resend form's shape, so nothing moves once the address is known. */}
        <div className="flex flex-col gap-4">
          <button type="button" aria-disabled="true" className={authButtonClass("secondary")}>
            Resend email
          </button>
          {statusLine}
          <EmailDeliveryNote />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Confirm email"
      description="Enter your sign-up email for a new link."
      footer={footer}
    >
      <form
        method="post" noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const message = emailProblem(e.currentTarget);
          if (message) {
            setEmailError(message);
            return;
          }
          void resend(typedEmail.trim(), DEFAULT_DESTINATION, false);
        }}
        className="flex flex-col gap-5"
      >
        <Field id={emailId} label="Email" error={emailError}>
          {(control) => (
            <Input
              {...control}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              placeholder="you@example.com"
              required
              value={typedEmail}
              onChange={(e) => {
                setTypedEmail(e.target.value);
                setEmailError(null);
                setStatus(null);
              }}
            />
          )}
        </Field>
        {statusLine}
        <button
          type="submit"
          className={authButtonClass()}
          aria-disabled={sending || undefined}
          aria-busy={sending || undefined}
        >
          {sending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
          {sending ? "Sending…" : "Resend email"}
        </button>
        <EmailDeliveryNote />
      </form>
    </AuthCard>
  );
}
