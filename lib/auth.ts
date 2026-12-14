import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import {
  normalizeRole,
  normalizeRoles,
  type FounderProfile,
  type InvestorProfile,
  type Role,
  type StudentProfile,
} from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

// Server-side helpers for the signed-in visitor. They read the session cookie,
// so call them only inside a <Suspense> boundary (or in Server Actions and
// Route Handlers). React's cache() shares one lookup per request.

export type VerificationMethod = "stanford_email" | "secondary_stanford_email";

export type Viewer = {
  /** auth.users id (the JWT's sub, verified by getClaims()). */
  id: string;
  email: string | null;
  /** Active dashboard mode (student, founder, investor, or null when no roles active). */
  role: Role | null;
  /** All roles currently active on this account (may hold multiple at once). */
  roles: Role[];
  displayName: string | null;
  /** True when confirmed on stanford.edu / *.stanford.edu (server-maintained user_verifications). */
  stanfordVerified: boolean;
  verificationMethod: VerificationMethod | null;
};

export type OwnProfiles = {
  student: StudentProfile | null;
  founder: FounderProfile | null;
  investor: InvestorProfile | null;
};

/**
 * The signed-in visitor with their profile, roles, and verification status,
 * or null when signed out. The JWT is verified with getClaims(); roles and
 * verification come from RLS-protected tables (own row).
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const [profileRes, verificationRes] = await Promise.all([
    supabase.from("profiles").select("role, roles, display_name").eq("id", claims.sub).maybeSingle(),
    supabase.from("user_verifications").select("method").eq("user_id", claims.sub).maybeSingle(),
  ]);

  if (profileRes.error) {
    console.error("Loading profile failed:", profileRes.error.code, profileRes.error.message);
  }
  if (verificationRes.error) {
    console.error("Loading verification failed:", verificationRes.error.code, verificationRes.error.message);
  }

  const storedRole = normalizeRole(profileRes.data?.role);
  const roles = normalizeRoles(profileRes.data?.roles, storedRole);
  const activeRole = storedRole && roles.includes(storedRole) ? storedRole : (roles[0] ?? null);
  const method =
    verificationRes.data?.method === "stanford_email" ||
    verificationRes.data?.method === "secondary_stanford_email"
      ? verificationRes.data.method
      : null;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: activeRole,
    roles,
    displayName: profileRes.data?.display_name ?? null,
    stanfordVerified: method !== null,
    verificationMethod: method,
  };
});

/**
 * Whether the viewer holds a role that follows startups (student or investor),
 * whichever role they are browsing in. A dashboard preference, not
 * authorization: RLS on public.follows enforces ownership.
 */
export function canFollow(viewer: Pick<Viewer, "roles"> | null): boolean {
  return Boolean(viewer?.roles.some((r) => r === "student" || r === "investor"));
}

/** Where to send a signed-out visitor, coming back to `next` afterwards. */
export function signInPath(next: string) {
  return `/auth/login?next=${encodeURIComponent(next)}`;
}

/**
 * The signed-in visitor, or a redirect to sign in (then back to `next`). Use at
 * the top of every dashboard/onboarding page; the proxy also redirects, but
 * each page checks for itself.
 */
export async function requireViewer(next = "/dashboard"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(next));
  return viewer;
}

/**
 * Load all three role-specific profile rows owned by `userId` in parallel
 * (RLS: own row only). Preserved independently when adding or removing roles.
 */
export const getOwnProfiles = cache(async (userId: string): Promise<OwnProfiles> => {
  const supabase = await createClient();
  const [studentRes, founderRes, investorRes] = await Promise.all([
    supabase.from("student_profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("founder_profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("investor_profiles").select("*").eq("user_id", userId).maybeSingle(),
  ]);

  // A failed read must not look like "not onboarded yet": that would send the
  // user to /onboarding, where a blank wizard could overwrite saved answers.
  // Throw instead so the route's error boundary offers a retry.
  const failed = studentRes.error ?? founderRes.error ?? investorRes.error;
  if (failed) {
    console.error("Loading role profiles failed:", failed.code, failed.message);
    throw new Error("Couldn't load your profile.");
  }

  return {
    student: studentRes.data ?? null,
    founder: founderRes.data ?? null,
    investor: investorRes.data ?? null,
  };
});

/** Load the signed-in visitor's own student_profiles row, or null. */
export const getOwnStudentProfile = cache(async (userId: string): Promise<StudentProfile | null> => {
  const profiles = await getOwnProfiles(userId);
  return profiles.student;
});

/** Load the signed-in visitor's own founder_profiles row, or null. */
export const getOwnFounderProfile = cache(async (userId: string): Promise<FounderProfile | null> => {
  const profiles = await getOwnProfiles(userId);
  return profiles.founder;
});

/** Load the signed-in visitor's own investor_profiles row, or null. */
export const getOwnInvestorProfile = cache(async (userId: string): Promise<InvestorProfile | null> => {
  const profiles = await getOwnProfiles(userId);
  return profiles.investor;
});

/**
 * Whether `userId` has completed onboarding for `role` (row exists in that role's
 * profile table). Never used for authorization — only routes between `/onboarding`
 * and `/dashboard`.
 */
export const hasProfileForRole = cache(async (userId: string, role: Role | null): Promise<boolean> => {
  if (!role) return false;
  const profiles = await getOwnProfiles(userId);
  return Boolean(profiles[role]);
});

export type TeamRole = "owner" | "editor";
export type Membership = { startupId: string; role: TeamRole };

/**
 * The startup team this account is on (one per account: its owner or an
 * editor), or null. Team members also see the startup while it's unlisted.
 * Read from public.startup_members (RLS: members see their own team).
 */
export const getMembership = cache(async (userId: string): Promise<Membership | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_members")
    .select("startup_id, role")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) console.error("Loading team membership failed:", error.code, error.message);
  if (!data) return null;
  return { startupId: data.startup_id, role: data.role === "owner" ? "owner" : "editor" };
});

/** The id of the startup this account's team runs, or null. */
export const getOwnStartupId = cache(async (userId: string): Promise<string | null> => {
  return (await getMembership(userId))?.startupId ?? null;
});

/**
 * Whether `userId` is on the team of `startupId` (owner or editor). Server
 * Actions call this before writing, so they can answer clearly; RLS enforces
 * it regardless.
 */
export async function ownsStartup(userId: string, startupId: string): Promise<boolean> {
  return (await getMembership(userId))?.startupId === startupId;
}

/** Whether `userId` owns `startupId` (team management, deleting the startup). */
export async function isStartupOwner(userId: string, startupId: string): Promise<boolean> {
  const membership = await getMembership(userId);
  return membership?.startupId === startupId && membership.role === "owner";
}
