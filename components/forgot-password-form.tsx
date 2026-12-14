"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AuthCard, EmailDeliveryNote } from "@/components/auth/auth-card";
import { authErrorMessage, emailProblem } from "@/components/auth/auth-errors";
import { confirmUrl } from "@/components/auth/landing";
import { AUTH_EMAIL, AUTH_LINK, AUTH_LINK_BLOCK, authButtonClass, authErrorClass, authStatusClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";
import { Input } from "@/components/paper/field";
import { LABEL } from "@/components/paper/tokens";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Asks for the account's email and sends a reset link. The link goes through
 * /auth/confirm, which signs the visitor in on the server, then to
 * /auth/update-password to choose a new one.
 */
export function ForgotPasswordForm() {
  const errorId = useId();
  const statusId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; retryable: boolean } | null>(null);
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
        setError({
          message: authErrorMessage(error, "Couldn't send the reset link. Please try again."),
          retryable: error.code !== "email_address_invalid",
        });
        return false;
      }
      return true;
    } catch (err: unknown) {
      setError({
        message: authErrorMessage(err as { name?: string }, "Couldn't send the reset link. Please try again."),
        retryable: true,
      });
      return false;
    } finally {
      setPending(false);
    }
  }

  async function submitReset(form: HTMLFormElement) {
    if (pending) return;
    const problem = emailProblem(form);
    if (problem) {
      setError({ message: problem, retryable: false });
      return;
    }
    const address = email.trim();
    if (await send(address)) setSentTo(address);
  }

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    void submitReset(e.currentTarget);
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
        size="message"
        description={
          <p>
            If an account uses <span className={AUTH_EMAIL}>{sentTo}</span>, we&apos;ve sent it a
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
          <button
            type="button"
            className={authButtonClass("secondary")}
            aria-disabled={pending || undefined}
            aria-busy={pending || undefined}
            onClick={sendAgain}
          >
            {pending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
            {pending ? "Sending…" : "Send the link again"}
          </button>
          <div
            role={error ? "alert" : undefined}
            aria-live="polite"
            className={error ? "flex flex-wrap items-center gap-x-3 gap-y-2" : undefined}
          >
            <p id={statusId} className={authStatusClass(error ? "error" : resent ? "ok" : null)}>
              {error?.message ?? (resent ? "Sent again. It can take a few minutes to arrive." : null)}
            </p>
            {error?.retryable && !pending && (
              <Button type="button" variant="secondary" size="xs" onClick={sendAgain}>
                Retry
              </Button>
            )}
          </div>
          <EmailDeliveryNote />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      description="We'll email you a link to set a new one."
      footer={
        <p>
          Remembered it?{" "}
          <Link href="/auth/login" className={AUTH_LINK}>
            Sign in
          </Link>
        </p>
      }
    >
      <form ref={formRef} method="post" noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label htmlFor="email" className={cn(LABEL, "mb-1.5 block")}>
            Email
          </label>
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
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            onBlur={(e) => {
              if (e.currentTarget.value.trim() && !e.currentTarget.validity.valid) {
                setError({ message: "Enter an email address like you@example.com.", retryable: false });
              }
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </div>
        <div
          role={error ? "alert" : undefined}
          aria-live="polite"
          className={error ? "flex flex-wrap items-center gap-x-3 gap-y-2" : "-mt-5"}
        >
          <p id={errorId} className={authErrorClass(error?.message)}>
            {error?.message}
          </p>
          {error?.retryable && !pending && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => formRef.current && void submitReset(formRef.current)}
            >
              Retry
            </Button>
          )}
        </div>
        <button
          type="submit"
          className={authButtonClass()}
          aria-disabled={pending || undefined}
          aria-busy={pending || undefined}
        >
          {pending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
    </AuthCard>
  );
}
