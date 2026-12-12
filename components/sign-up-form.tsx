"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { authErrorMessage, emailProblem } from "@/components/auth/auth-errors";
import { authHref, confirmUrl, roleFromParam, safeNextPath } from "@/components/auth/landing";
import { PasswordInput } from "@/components/auth/password-input";
import { PASSWORD_HINT, PASSWORD_MIN, passwordProblem } from "@/components/auth/passwords";
import { rememberSignUp } from "@/components/auth/pending-sign-up";
import { RoleChoice } from "@/components/auth/role-choice";
import { AUTH_LINK, authButtonClass, authErrorClass } from "@/components/auth/styles";
import { Field, Input } from "@/components/paper/field";
import type { Role } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/client";

/**
 * The sign-up form with ?role= and ?next= from the URL. useSearchParams needs a
 * <Suspense> parent; app/auth/sign-up/page.tsx shows <SignUpForm /> as its fallback.
 */
export function SignUpFormFromParams() {
  const params = useSearchParams();
  return <SignUpForm initialRole={roleFromParam(params.get("role"))} next={params.get("next")} />;
}

/**
 * Account type (required: Student, Founder, or Investor; nothing preselected
 * unless ?role= says so), email, and password. The type goes in sign-up
 * metadata where the profiles trigger picks it up. With email confirmation on,
 * the confirmation link routes through /auth/confirm to ?next= or /onboarding.
 */
export function SignUpForm({ initialRole = null, next = null }: { initialRole?: Role | null; next?: string | null }) {
  const router = useRouter();
  const errorId = useId();
  const firstRoleRef = useRef<HTMLInputElement>(null);
  const [role, setRole] = useState<Role | null>(initialRole);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ message: string; field: "email" | "password" | null } | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setError(null);

    if (!role) {
      setRoleError("Choose Student, Founder, or Investor to continue.");
      firstRoleRef.current?.focus();
      return;
    }
    const message = emailProblem(e.currentTarget);
    if (message) {
      setError({ message, field: "email" });
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      e.currentTarget.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      setError({ message: problem.message, field: "password" });
      return;
    }

    setPending(true);
    const destination = safeNextPath(next) ?? "/onboarding";
    const address = email.trim();
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: {
          // The profiles trigger stores this (student, founder, or investor).
          data: { role },
          emailRedirectTo: confirmUrl(window.location.origin, destination),
        },
      });
      if (error) {
        const field = error.code === "weak_password" ? "password" : error.code?.startsWith("email_") ? "email" : null;
        setError({ message: authErrorMessage(error, "Couldn't create your account. Please try again."), field });
        setPending(false);
        return;
      }
      if (data.session) {
        // Email confirmation is off: already signed in, head into onboarding.
        router.replace(destination);
        router.refresh();
        return;
      }
      rememberSignUp({ email: address, next: destination });
      router.push("/auth/sign-up-success");
    } catch (err: unknown) {
      setError({ message: authErrorMessage(err as { name?: string }, "Couldn't create your account. Please try again."), field: null });
      setPending(false);
    }
  }

  const generalError = error?.field === null ? error.message : null;

  return (
    <AuthCard
      title="Create an account"
      footer={
        <p>
          Already have an account?{" "}
          <Link href={authHref("/auth/login", { next })} className={AUTH_LINK}>
            Sign in
          </Link>
        </p>
      }
    >
      <form method="post" noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <RoleChoice
          legend="I'm joining as"
          value={role}
          onChange={(chosen) => {
            setRole(chosen);
            setRoleError(null);
          }}
          error={roleError}
          firstInputRef={firstRoleRef}
        />
        <Field id="email" label="Email" error={error?.field === "email" ? error.message : null}>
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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error?.field === "email") setError(null);
              }}
            />
          )}
        </Field>
        <Field id="password" label="Password" hint={PASSWORD_HINT} error={error?.field === "password" ? error.message : null}>
          {(control) => (
            <PasswordInput
              {...control}
              name="password"
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error?.field === "password") setError(null);
              }}
            />
          )}
        </Field>
        <p id={errorId} aria-live="polite" className={authErrorClass(generalError)}>
          {generalError}
        </p>
        <div className="flex flex-col gap-3">
          <button
            type="submit"
            className={authButtonClass()}
            aria-disabled={pending || undefined}
            aria-busy={pending || undefined}
          >
            {pending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
            {pending ? "Creating your account…" : "Create account"}
          </button>
          <p className="text-[13px] leading-5 text-ink-3">
            We store your email and account type.{" "}
            <Link href="/privacy" className={AUTH_LINK}>
              Privacy
            </Link>
          </p>
        </div>
      </form>
    </AuthCard>
  );
}
