"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SKY_CARD } from "@/components/page-sky/styles";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RoleChoice } from "@/components/auth/role-choice";
import { authHref, landingPath, roleFromParam, safeNextPath } from "@/components/auth/landing";
import { AUTH_FIELD, AUTH_FOCUS, AUTH_LINK, authErrorClass } from "@/components/auth/styles";
import type { Role } from "@/lib/profiles";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

/**
 * The sign-up form with ?role= and ?next= from the URL. useSearchParams needs a
 * <Suspense> parent; app/auth/sign-up/page.tsx shows <SignUpForm /> as its fallback.
 */
export function SignUpFormFromParams(props: { className?: string }) {
  const params = useSearchParams();
  return (
    <SignUpForm
      {...props}
      initialRole={roleFromParam(params.get("role"))}
      next={params.get("next")}
    />
  );
}

export function SignUpForm({
  initialRole = "investor",
  next = null,
  className,
}: {
  initialRole?: Role;
  /** ?next=: where the confirmation link leads when it's a path on this site. */
  next?: string | null;
  className?: string;
}) {
  const [role, setRole] = useState<Role>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    if (password !== repeatPassword) {
      setError("The passwords don't match.");
      setIsLoading(false);
      return;
    }

    // A new account has no startup yet, so founders land on adding one.
    const destination = safeNextPath(next) ?? landingPath(role);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // The profile trigger reads the account type from here.
          data: { role },
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(destination)}`,
        },
      });
      if (error) throw error;
      if (data.session) {
        // Email confirmation is off: already signed in.
        router.push(destination);
        router.refresh();
      } else {
        router.push(authHref("/auth/sign-up-success", role));
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <Card className={SKY_CARD}>
        <CardHeader>
          <CardTitle className="text-2xl">Create an account</CardTitle>
          <CardDescription className="text-zinc-300">
            You can change your account type later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp}>
            <div className="flex flex-col gap-6">
              <RoleChoice
                legend="I'm signing up as"
                value={role}
                onChange={setRole}
                showDescription
                disabled={isLoading}
              />
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={AUTH_FIELD}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={AUTH_FIELD}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="repeat-password">Repeat password</Label>
                <Input
                  id="repeat-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                  className={AUTH_FIELD}
                />
              </div>
              <p aria-live="polite" className={authErrorClass(error)}>
                {error}
              </p>
              <Button type="submit" className={cn("h-10 w-full", AUTH_FOCUS)} disabled={isLoading}>
                {isLoading ? "Creating your account..." : "Sign up"}
              </Button>
            </div>
            <p className="mt-4 text-center text-sm text-zinc-300">
              Already have an account?{" "}
              <Link href={authHref("/auth/login", role, next)} className={AUTH_LINK}>
                Sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
