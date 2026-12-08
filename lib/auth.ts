import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { normalizeRole, type Role } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

// Server-side helpers for the signed-in visitor. They read the session cookie,
// so call them only inside a <Suspense> boundary (or in Server Actions and
// Route Handlers). React's cache() shares one lookup per request.

export type Viewer = {
  /** auth.users id (the JWT's sub, verified by getClaims()). */
  id: string;
  email: string | null;
  /** founder, investor, or null when not chosen yet. */
  role: Role | null;
  displayName: string | null;
};

/**
 * The signed-in visitor with their profile, or null when signed out. The JWT
 * is verified with getClaims(); the role comes from public.profiles (RLS: own row).
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", claims.sub)
    .maybeSingle();
  if (profileError) console.error("Loading profile failed:", profileError.code, profileError.message);

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: normalizeRole(profile?.role),
    displayName: profile?.display_name ?? null,
  };
});

/** Where to send a signed-out visitor, coming back to `next` afterwards. */
export function signInPath(next: string) {
  return `/auth/login?next=${encodeURIComponent(next)}`;
}

/**
 * The signed-in visitor, or a redirect to sign in (then back to `next`). Use at
 * the top of every dashboard page; the proxy also redirects, but each page
 * checks for itself.
 */
export async function requireViewer(next = "/dashboard"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(next));
  return viewer;
}

/** The startup this account owns (one per account), or null. Owners also see it while unlisted. */
export const getOwnStartupId = cache(async (userId: string): Promise<string | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("startups").select("id").eq("created_by", userId).maybeSingle();
  if (error) console.error("Loading own startup failed:", error.code, error.message);
  return data?.id ?? null;
});

/**
 * Whether `userId` owns the startup `startupId`. Server Actions call this
 * before writing, so they can answer clearly; RLS enforces it regardless.
 */
export async function ownsStartup(userId: string, startupId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .select("id")
    .eq("id", startupId)
    .eq("created_by", userId)
    .maybeSingle();
  if (error) console.error("Ownership check failed:", error.code, error.message);
  return Boolean(data);
}
