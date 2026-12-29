"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { authErrorMessage, emailProblem } from "@/components/auth/auth-errors";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { authHref, confirmUrl, DEFAULT_DESTINATION, roleFromParam, safeNextPath, type JoinChoice } from "@/components/auth/landing";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength } from "@/components/auth/password-strength";
import { PASSWORD_HINT, PASSWORD_MIN, passwordProblem } from "@/components/auth/passwords";
import { rememberSignUp } from "@/components/auth/pending-sign-up";
import { RoleChoice } from "@/components/auth/role-choice";
import { AUTH_LINK, authButtonClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { focusSubmit } from "@/components/paper/form";
import { useOnHide } from "@/components/paper/use-on-hide";
import { TOUCH_LINK } from "@/components/paper/tokens";
import { loadClient, warmClient } from "@/lib/supabase/lazy";
import { cn } from "@/lib/utils";

/**
 * The sign-up form with ?role= and ?next= from the URL. useSearchParams needs a
 * <Suspense> parent; app/auth/sign-up/page.tsx shows <SignUpForm /> as its fallback.
 */
export function SignUpFormFromParams({ google }: { google: boolean }) {
  const params = useSearchParams();
  return <SignUpForm initialRole={roleFromParam(params.get("role"))} next={params.get("next")} google={google} />;
}

/**
 * Google (when it's configured), or how they're joining (required; nothing
 * preselected unless ?role= says so), email, and password. The role goes in
 * sign-up metadata where the profiles trigger picks it up as a preference:
 * what it unlocks is decided by verification and approval, never by this. With
 * email confirmation on, the link routes through /auth/confirm to ?next=, or
 * to onboarding for the chosen role.
 */
export function SignUpForm({
  initialRole = null,
  next = null,
  google,
}: {
  initialRole?: JoinChoice | null;
  next?: string | null;
  google: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const firstRoleRef = useRef<HTMLInputElement>(null);
  const [role, setRole] = useState<JoinChoice | null>(initialRole);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<{ message: string; retryable: boolean } | null>(null);
  const [pending, setPending] = useState(false);
  useOnHide(() => {
    setPending(false);
    setPassword("");
  });

  // Someone just following along has nothing to set up.
  const destination = safeNextPath(next) ?? (role === "member" ? DEFAULT_DESTINATION : "/onboarding");

  async function submitSignUp(form: HTMLFormElement) {
    if (pending) return;
    setFormError(null);

    if (!role) {
      setRoleError("Choose one.");
      firstRoleRef.current?.focus();
      return;
    }
    const emailMsg = emailProblem(form);
    if (emailMsg) {
      setEmailError(emailMsg);
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      setPasswordError(problem.message);
      return;
    }

    setRoleError(null);
    setEmailError(null);
    setPasswordError(null);
    setPending(true);
    const address = email.trim();
    try {
      const supabase = await loadClient();
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: {
          // The profiles trigger stores a role as a preference; members have none.
          data: role === "member" ? {} : { role },
          emailRedirectTo: confirmUrl(window.location.origin, destination),
        },
      });
      if (error) {
        const message = authErrorMessage(error, "Couldn't create your account. Please try again.");
        if (error.code === "weak_password") {
          setPasswordError(message);
          form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
        } else if (error.code?.startsWith("email_")) {
          setEmailError(message);
          form.querySelector<HTMLInputElement>('[name="email"]')?.focus();
        } else {
          const retryable = error.code !== "user_already_exists" && error.code !== "signup_disabled";
          setFormError({ message, retryable });
        }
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
      setFormError({
        message: authErrorMessage(err as { name?: string }, "Couldn't create your account. Please try again."),
        retryable: true,
      });
      setPending(false);
    }
  }

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    void submitSignUp(e.currentTarget);
  }

  return (
    <AuthCard
      title="Create an account"
      footer={
        <p>
          Already have an account?{" "}
          <Link href={authHref("/auth/login", { next })} className={cn(AUTH_LINK, TOUCH_LINK)}>
            Sign in
          </Link>
        </p>
      }
    >
      {google && (
        <>
          <GoogleButton
            next={role && role !== "member" && !safeNextPath(next) ? `/onboarding?role=${role}` : destination}
          />
          <OrDivider />
        </>
      )}
      <form ref={formRef} method="post" noValidate onFocus={warmClient} onSubmit={handleSubmit} className="flex flex-col gap-5">
        <RoleChoice
          legend="I'm joining as"
          value={role}
          onChange={(chosen) => {
            setRole(chosen);
            setRoleError(null);
            setFormError(null);
          }}
          error={roleError}
          firstInputRef={firstRoleRef}
        />
        <Field id="email" label="Email" error={emailError}>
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
                setEmailError(null);
                setFormError(null);
              }}
              onBlur={(e) => {
                if (e.currentTarget.value.trim() && !e.currentTarget.validity.valid) {
                  setEmailError("Enter a valid email.");
                }
              }}
            />
          )}
        </Field>
        <div>
          <Field id="password" label="Password" hint={PASSWORD_HINT} error={passwordError}>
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
                  setPasswordError(null);
                  setFormError(null);
                }}
                onBlur={() => {
                  if (password.length > 0) {
                    const problem = passwordProblem(password);
                    if (problem) setPasswordError(problem.message);
                  }
                }}
              />
            )}
          </Field>
          <PasswordStrength password={password} className="mt-2" />
        </div>
        {formError && (
          <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-sm leading-5 text-danger">{formError.message}</p>
            {formError.retryable && !pending && (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => {
                  focusSubmit(formRef.current);
                  if (formRef.current) void submitSignUp(formRef.current);
                }}
              >
                Retry
              </Button>
            )}
          </div>
        )}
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
          <p className="text-sm leading-5 text-ink-3">
            We store your email and role.{" "}
            <Link href="/privacy" className={cn(AUTH_LINK, TOUCH_LINK)}>
              Privacy
            </Link>
          </p>
        </div>
      </form>
    </AuthCard>
  );
}
