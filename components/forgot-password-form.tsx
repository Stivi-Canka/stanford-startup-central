"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { AuthCard, EmailDeliveryNote } from "@/components/auth/auth-card";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { confirmUrl } from "@/components/auth/landing";
import { AUTH_BUTTON, AUTH_FIELD, AUTH_LINK, AUTH_LINK_BLOCK, authErrorClass } from "@/components/auth/styles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

/**
 * Asks for the account's email and sends a reset link. The link goes through
 * /auth/confirm, which signs the visitor in on the server, then to
 * /auth/update-password to choose a new one.
 */
export function ForgotPasswordForm() {
  const errorId = useId();
  const statusId = useId();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [pending, setPending] = useState(false);
  const titleId = useId();

  // The form gives way to "Check your email": move focus to its heading so
  // keyboard and screen reader users land on the new step.
  useEffect(() => {
    if (sentTo) document.getElementById(titleId)?.focus();
  }, [sentTo, titleId]);

  async function send(address: string): Promise<boolean> {
    setPending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: confirmUrl(window.location.origin, "/auth/update-password"),
      });
      if (error) {
        setError(authErrorMessage(error, "Couldn't send the reset link. Please try again."));
        return false;
      }
      return true;
    } catch (err: unknown) {
      setError(authErrorMessage(err as { name?: string }, "Couldn't send the reset link. Please try again."));
      return false;
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const address = email.trim();
    if (await send(address)) setSentTo(address);
  }

  async function sendAgain() {
    if (pending || !sentTo) return;
    setResent(false);
    if (await send(sentTo)) setResent(true);
  }

  if (sentTo) {
    return (
      <AuthCard
        title="Check your email"
        titleId={titleId}
        description={
          <p>
            If an account uses <span className="break-all font-medium text-white">{sentTo}</span>, we&apos;ve sent it a
            link to set a new password. Open the link in this browser.
          </p>
        }
        footer={
          <>
            <p>
              <Link href="/auth/login" className={AUTH_LINK_BLOCK}>
                Back to sign in
              </Link>
            </p>
            <p>
              Wrong address?{" "}
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setResent(false);
                  setError(null);
                  // Back to the form: put focus in the email field once it's rendered.
                  requestAnimationFrame(() => document.getElementById("email")?.focus());
                }}
                className={AUTH_LINK_BLOCK}
              >
                Use a different email
              </button>
            </p>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Button
            type="button"
            variant="outline"
            className={AUTH_BUTTON}
            aria-disabled={pending || undefined}
            onClick={sendAgain}
          >
            {pending ? "Sending..." : "Send the link again"}
          </Button>
          <p id={statusId} aria-live="polite" className={error ? "text-sm text-red-300" : resent ? "text-sm text-zinc-200" : "sr-only"}>
            {error ?? (resent ? "Sent again. It can take a few minutes to arrive." : null)}
          </p>
          <EmailDeliveryNote />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      description="Enter the email you signed up with. We'll send you a link to set a new password."
      footer={
        <p>
          Remembered it?{" "}
          <Link href="/auth/login" className={AUTH_LINK}>
            Sign in
          </Link>
        </p>
      }
    >
      <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={AUTH_FIELD}
          />
        </div>
        <p id={errorId} aria-live="polite" className={authErrorClass(error)}>
          {error}
        </p>
        <Button type="submit" className={AUTH_BUTTON} aria-disabled={pending || undefined}>
          {pending ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </AuthCard>
  );
}
