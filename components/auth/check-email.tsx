"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { AuthCard, EmailDeliveryNote } from "@/components/auth/auth-card";
import { authErrorMessage, emailProblem } from "@/components/auth/auth-errors";
import { DEFAULT_DESTINATION, confirmUrl } from "@/components/auth/landing";
import { parsePending, readPendingRaw, subscribePending } from "@/components/auth/pending-sign-up";
import { AUTH_EMAIL, AUTH_LINK, authButtonClass, authStatusClass } from "@/components/auth/styles";
import { Field, Input } from "@/components/paper/field";
import { createClient } from "@/lib/supabase/client";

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
  const [status, setStatus] = useState<Status>(null);
  const [sending, setSending] = useState(false);

  async function resend(email: string, next: string, known: boolean) {
    if (sending) return;
    setSending(true);
    setStatus(null);
    try {
      const supabase = createClient();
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
                ? "Sent again. It can take a few minutes to arrive."
                : "If that address has an account waiting to be confirmed, a new link is on its way.",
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
        <Link href="/auth/login" className={AUTH_LINK}>
          Sign in
        </Link>
      </p>
      <p>
        {pending ? "Wrong address? " : "No account yet? "}
        <Link href="/auth/sign-up" className={AUTH_LINK}>
          {pending ? "Sign up again" : "Create an account"}
        </Link>
      </p>
    </>
  );

  if (pending) {
    return (
      <AuthCard
        title="Check your email"
        size="message"
        description={
          <>
            <p>
              We sent a confirmation link to <span className={AUTH_EMAIL}>{pending.email}</span>.
            </p>
            <p>Open it in this browser to confirm your account. You&apos;ll be signed in right away.</p>
          </>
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
            {sending ? "Sending…" : "Resend the email"}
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
        size="message"
        description="We sent you a link to confirm your account. Open it in this browser."
      >
        <EmailDeliveryNote />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Confirm your email"
      description="Enter the email you signed up with, and we'll send a new confirmation link."
      footer={footer}
    >
      <form
        method="post" noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const message = emailProblem(e.currentTarget);
          if (message) {
            setStatus({ kind: "error", message });
            return;
          }
          void resend(typedEmail.trim(), DEFAULT_DESTINATION, false);
        }}
        className="flex flex-col gap-5"
      >
        <Field id={emailId} label="Email">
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
              onChange={(e) => setTypedEmail(e.target.value)}
              aria-invalid={status?.kind === "error" ? true : undefined}
              aria-describedby={statusId}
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
          {sending ? "Sending…" : "Resend the email"}
        </button>
        <EmailDeliveryNote />
      </form>
    </AuthCard>
  );
}
