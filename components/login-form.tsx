"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { authHref, destinationAfterAuth } from "@/components/auth/landing";
import { PasswordInput } from "@/components/auth/password-input";
import { rememberSignUp } from "@/components/auth/pending-sign-up";
import { AUTH_LINK, AUTH_LINK_BLOCK, authButtonClass, authErrorClass } from "@/components/auth/styles";
import { Input } from "@/components/paper/field";
import { LABEL } from "@/components/paper/tokens";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * The sign-in form with ?next= from the URL. useSearchParams needs a
 * <Suspense> parent; app/auth/login/page.tsx shows <LoginForm /> as its fallback.
 */
export function LoginFormFromParams() {
  const params = useSearchParams();
  return <LoginForm next={params.get("next")} />;
}

/**
 * Email and password. Afterwards: ?next= when it's a path on this site, else
 * /dashboard, which shows the founder or investor home (or asks for an
 * account type first).
 */
export function LoginForm({ next = null }: { next?: string | null }) {
  const router = useRouter();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ message: string; unconfirmed: boolean } | null>(null);
  const [pending, setPending] = useState(false);
  const destination = destinationAfterAuth(next);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setError({
          message: authErrorMessage(error, "Couldn't sign you in. Please try again."),
          unconfirmed: error.code === "email_not_confirmed",
        });
        setPending(false);
        return;
      }
      // Stay "Signing in..." while the dashboard loads.
      router.replace(destination);
      router.refresh();
    } catch (err: unknown) {
      setError({ message: authErrorMessage(err as { name?: string }, "Couldn't sign you in. Please try again."), unconfirmed: false });
      setPending(false);
    }
  }

  function resendConfirmation() {
    rememberSignUp({ email: email.trim(), next: destination });
    router.push("/auth/sign-up-success");
  }

  const describedBy = error ? errorId : undefined;

  return (
    <AuthCard
      title="Sign in"
      footer={
        <p>
          New here?{" "}
          <Link href={authHref("/auth/sign-up", { next })} className={AUTH_LINK}>
            Create an account
          </Link>
        </p>
      }
    >
      {/* method="post": if it's submitted before the page's script runs, nothing lands in the URL. */}
      <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-5">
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
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor="password" className={LABEL}>
              Password
            </label>
            <Link href="/auth/forgot-password" className={cn(AUTH_LINK_BLOCK, "text-sm")}>
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
        </div>
        {/* Empty, it takes no room: the -mt cancels the gap it would add. */}
        <div aria-live="polite" className={error ? undefined : "-mt-5"}>
          <p id={errorId} className={authErrorClass(error?.message)}>
            {error?.message}
          </p>
          {error?.unconfirmed && (
            <button type="button" onClick={resendConfirmation} className={cn(AUTH_LINK_BLOCK, "mt-2 text-sm")}>
              Resend the confirmation email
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
