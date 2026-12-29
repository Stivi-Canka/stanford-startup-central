"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { authErrorMessage, emailProblem } from "@/components/auth/auth-errors";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { authHref, destinationAfterAuth } from "@/components/auth/landing";
import { PasswordInput } from "@/components/auth/password-input";
import { rememberSignUp } from "@/components/auth/pending-sign-up";
import { AUTH_LINK, AUTH_LINK_BLOCK, authButtonClass, authErrorClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { focusSubmit } from "@/components/paper/form";
import { TOUCH_LINK } from "@/components/paper/tokens";
import { useOnHide } from "@/components/paper/use-on-hide";
import { loadClient, warmClient } from "@/lib/supabase/lazy";
import { cn } from "@/lib/utils";

/**
 * The sign-in form with ?next= from the URL. useSearchParams needs a
 * <Suspense> parent; app/auth/login/page.tsx shows <LoginForm /> as its fallback.
 */
export function LoginFormFromParams({ google }: { google: boolean }) {
  const params = useSearchParams();
  return <LoginForm next={params.get("next")} google={google} />;
}

/**
 * Google (when it's configured), or email and password. Afterwards: ?next= when
 * it's a path on this site, else /dashboard. Someone with an authenticator
 * enters a code in between.
 */
export function LoginForm({ next = null, google }: { next?: string | null; google: boolean }) {
  const router = useRouter();
  const errorId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{
    message: string;
    unconfirmed: boolean;
    retryable: boolean;
    field?: "email" | "password";
  } | null>(null);
  const [pending, setPending] = useState(false);
  useOnHide(() => {
    setPending(false);
    setEmail("");
    setPassword("");
    setError(null);
  });
  const destination = destinationAfterAuth(next);

  async function submitLogin(form: HTMLFormElement) {
    if (pending) return;
    const message = emailProblem(form);
    if (message) {
      setError({ message, field: "email", unconfirmed: false, retryable: false });
      return;
    }
    if (!password) {
      setError({ message: "Enter your password.", field: "password", unconfirmed: false, retryable: false });
      form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      return;
    }
    setPending(true);
    setError(null);

    try {
      const supabase = await loadClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        const unconfirmed = error.code === "email_not_confirmed";
        const retryable =
          !unconfirmed &&
          error.code !== "invalid_credentials" &&
          error.code !== "user_banned" &&
          error.code !== "email_provider_disabled";
        setError({
          message: authErrorMessage(error, "Couldn't sign you in. Please try again."),
          unconfirmed,
          retryable,
        });
        setPending(false);
        return;
      }
      // Stay "Signing in..." while the next page loads.
      const needsCode = data.user.factors?.some((factor) => factor.status === "verified");
      router.replace(needsCode ? `/auth/two-factor?next=${encodeURIComponent(destination)}` : destination);
      router.refresh();
    } catch (err: unknown) {
      setError({
        message: authErrorMessage(err as { name?: string }, "Couldn't sign you in. Please try again."),
        unconfirmed: false,
        retryable: true,
      });
      setPending(false);
    }
  }

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    void submitLogin(e.currentTarget);
  }

  function resendConfirmation() {
    rememberSignUp({ email: email.trim(), next: destination });
    router.push("/auth/sign-up-success");
  }

  // Offline, a rate limit or an unconfirmed email isn't something wrong with what was typed.
  const wrongDetails = error && !error.field && !error.retryable && !error.unconfirmed;
  const invalid = wrongDetails ? { "aria-invalid": true, "aria-describedby": errorId } : {};
  // One field's problem shows under that field; anything else sits above the button.
  const formError = error?.field ? null : error;

  return (
    <AuthCard
      title="Sign in"
      footer={
        <p>
          New here?{" "}
          <Link href={authHref("/auth/sign-up", { next })} className={cn(AUTH_LINK, TOUCH_LINK)}>
            Create an account
          </Link>
        </p>
      }
    >
      {google && (
        <>
          <GoogleButton next={destination} />
          <OrDivider />
        </>
      )}
      {/* method="post" noValidate: if it's submitted before the page's script runs, nothing lands in the URL. */}
      <form ref={formRef} method="post" noValidate onFocus={warmClient} onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Field id="email" label="Email" error={error?.field === "email" ? error.message : null}>
          {(control) => (
            <Input
              {...control}
              {...invalid}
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
                  setError({
                    message: "Enter a valid email.",
                    field: "email",
                    unconfirmed: false,
                    retryable: false,
                  });
                }
              }}
            />
          )}
        </Field>
        <div>
          <Field id="password" label="Password" error={error?.field === "password" ? error.message : null}>
            {(control) => (
              <PasswordInput
                {...control}
                {...invalid}
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
              />
            )}
          </Field>
          {/* After the field, so keyboard order runs Email, Password, then the way out. */}
          <div className="mt-2 flex justify-end [@media(pointer:coarse)]:mt-0">
            <Link href="/auth/forgot-password" className={cn(AUTH_LINK_BLOCK, "text-sm")}>
              Forgot password?
            </Link>
          </div>
        </div>
        {/* Empty, it takes no room: the -mt cancels the gap it would add. */}
        <div role={formError ? "alert" : undefined} aria-live="polite" className={formError ? "space-y-2" : "-mt-5"}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p id={errorId} className={authErrorClass(formError?.message)}>
              {formError?.message}
            </p>
            {formError?.retryable && !pending && (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => {
                  focusSubmit(formRef.current);
                  if (formRef.current) void submitLogin(formRef.current);
                }}
              >
                Retry
              </Button>
            )}
          </div>
          {formError?.unconfirmed && (
            <button type="button" onClick={resendConfirmation} className={cn(AUTH_LINK_BLOCK, "text-sm")}>
              Resend confirmation email
            </button>
          )}
        </div>
        <button
          type="submit"
          className={authButtonClass()}
          aria-disabled={pending || undefined}
          aria-busy={pending || undefined}
        >
          {pending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthCard>
  );
}
