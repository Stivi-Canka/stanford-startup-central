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
import {
  SIGN_IN_COPY,
  authHref,
  landingPath,
  roleFromParam,
  safeNextPath,
} from "@/components/auth/landing";
import { AUTH_FIELD, AUTH_FOCUS, AUTH_LINK, authErrorClass } from "@/components/auth/styles";
import type { Role } from "@/lib/profiles";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

type BrowserClient = ReturnType<typeof createClient>;

/** Where the chosen type lands: a founder's first startup (or adding one), the startups, or home. */
async function landingAfterSignIn(supabase: BrowserClient, role: Role, userId: string) {
  if (role !== "founder") return landingPath(role);
  const { data } = await supabase
    .from("startups")
    .select("id")
    .eq("created_by", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return landingPath(role, data?.id);
}

/**
 * The sign-in form with ?role= and ?next= from the URL. useSearchParams needs a
 * <Suspense> parent; app/auth/login/page.tsx shows <LoginForm /> as its fallback.
 */
export function LoginFormFromParams(props: { className?: string }) {
  const params = useSearchParams();
  return (
    <LoginForm
      {...props}
      initialRole={roleFromParam(params.get("role"))}
      next={params.get("next")}
    />
  );
}

export function LoginForm({
  initialRole = "investor",
  next = null,
  className,
}: {
  initialRole?: Role;
  /** ?next=: followed after signing in when it's a path on this site. */
  next?: string | null;
  className?: string;
}) {
  const [role, setRole] = useState<Role>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const copy = SIGN_IN_COPY[role];

  const handleLogin = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      const userId = data.user.id;

      // The tab picks where to land; it doesn't change the saved account type.
      // Accounts get a profile at sign-up, so this only fills in a missing one.
      const [{ data: profile, error: profileError }, destination] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
        safeNextPath(next) ?? landingAfterSignIn(supabase, role, userId),
      ]);
      if (!profileError && !profile) {
        await supabase.from("profiles").insert({ id: userId, role });
      }

      router.push(destination);
      router.refresh();
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <Card className={SKY_CARD}>
        <CardHeader className="gap-1 space-y-0">
          <RoleChoice
            legend="Sign in as"
            value={role}
            onChange={setRole}
            disabled={isLoading}
            className="mb-5"
          />
          <CardTitle className="text-2xl">{copy.title}</CardTitle>
          <CardDescription className="text-zinc-300">{copy.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin}>
            <div className="flex flex-col gap-6">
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
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/auth/forgot-password" className={cn("ml-auto", AUTH_LINK)}>
                    Forgot your password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={AUTH_FIELD}
                />
              </div>
              <p aria-live="polite" className={authErrorClass(error)}>
                {error}
              </p>
              <Button type="submit" className={cn("h-10 w-full", AUTH_FOCUS)} disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign in"}
              </Button>
            </div>
            <p className="mt-4 text-center text-sm text-zinc-300">
              Don&apos;t have an account?{" "}
              <Link href={authHref("/auth/sign-up", role, next)} className={AUTH_LINK}>
                Sign up
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
