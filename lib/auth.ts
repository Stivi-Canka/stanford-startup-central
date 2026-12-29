import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import {
  ROLE_ORDER,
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

// The access model is docs/permissions.md. The database enforces all of it
// (RLS and the security definer functions); what's here decides what to show
// and gives a clear answer before a write is refused.

export type VerificationMethod = "stanford_email" | "stanford_google" | "secondary_stanford_email";
const VERIFICATION_METHODS: readonly string[] = ["stanford_email", "stanford_google", "secondary_stanford_email"];

export type TeamRole = "owner" | "editor";
export type Membership = { startupId: string; role: TeamRole };

/** The latest investor application, or none. */
export type InvestorStatus = "none" | "pending" | "approved" | "declined";
export type InvestorAccess = {
  status: InvestorStatus;
  /** Why it was declined, when the admin said. */
  reason: string | null;
  /** 1 or 2: a declined applicant may apply once more. */
  attempt: number;
  decidedAt: string | null;
};

export type Viewer = {
  /** auth.users id (the JWT's sub, verified by getClaims()). */
  id: string;
  email: string | null;
  /** The role whose dashboard is showing, one of `roles`; null is the plain member's dashboard. */
  role: Role | null;
  /**
   * Roles this account holds: Student needs a verified Stanford email, Founder
   * that or a place on a startup's team, Investor an admin's approval.
   */
  roles: Role[];
  /** Roles this account asked for, held or not (profiles.roles: a preference). */
  chosenRoles: Role[];
  displayName: string | null;
  /** True when a Stanford mailbox is confirmed for this account (server-maintained user_verifications). */
  stanfordVerified: boolean;
  verificationMethod: VerificationMethod | null;
  investor: InvestorAccess;
  /** The startup team this account is on, or null. */
  team: Membership | null;
  /** On the admin allowlist. Admin tools also need `twoFactor`. */
  isAdmin: boolean;
  /** How many authenticator apps are set up. */
  authenticators: number;
  /** This session passed two-factor (aal2). */
  twoFactor: boolean;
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

  // One read for everything about access (public.my_access(), own account only).
  const { data: access, error: accessError } = await supabase.rpc("my_access").maybeSingle();
  if (accessError) {
    console.error("Loading account access failed:", accessError.code, accessError.message);
    // Guessing would show the wrong dashboard; the route's error boundary offers a retry.
    throw new Error("Couldn't load your account.");
  }

  const storedRole = normalizeRole(access?.role);
  const chosenRoles = normalizeRoles(access?.roles, storedRole);
  const method = VERIFICATION_METHODS.includes(access?.verification_method ?? "")
    ? (access!.verification_method as VerificationMethod)
    : null;
  const team: Membership | null = access?.startup_id
    ? { startupId: access.startup_id, role: access.startup_role === "owner" ? "owner" : "editor" }
    : null;
  const status = access?.investor_status;
  const investor: InvestorAccess = {
    status: status === "pending" || status === "approved" || status === "declined" ? status : "none",
    reason: access?.investor_reason ?? null,
    attempt: access?.investor_attempt ?? 0,
    decidedAt: access?.investor_decided_at ?? null,
  };

  const roles = ROLE_ORDER.filter((role) => {
    if (role === "founder" && team) return true;
    if (!chosenRoles.includes(role)) return false;
    return role === "investor" ? investor.status === "approved" : method !== null;
  });

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: storedRole && roles.includes(storedRole) ? storedRole : (roles[0] ?? null),
    roles,
    chosenRoles,
    displayName: access?.display_name ?? null,
    stanfordVerified: method !== null,
    verificationMethod: method,
    investor,
    team,
    isAdmin: access?.is_admin ?? false,
    authenticators: access?.authenticators ?? 0,
    twoFactor: access?.two_factor ?? false,
  };
});

/** Chosen roles that are waiting for a verified Stanford email. */
export function rolesToVerify(viewer: Pick<Viewer, "chosenRoles" | "stanfordVerified" | "roles">): Role[] {
  if (viewer.stanfordVerified) return [];
  return viewer.chosenRoles.filter((role) => role !== "investor" && !viewer.roles.includes(role));
}

/** What still stands between this account and changing startup data. */
export type TeamBlock = "verify" | "two-factor";

/**
 * Mirrors private.can_write_startups(): two-factor passed, and a verified
 * Stanford email unless they're an invited editor. Null when nothing blocks.
 */
export function teamBlock(viewer: Pick<Viewer, "stanfordVerified" | "team" | "twoFactor">): TeamBlock | null {
  if (!viewer.stanfordVerified && viewer.team?.role !== "editor") return "verify";
  return viewer.twoFactor ? null : "two-factor";
}

/** The same, as the sentence a Server Action answers with. */
export function teamBlockMessage(viewer: Pick<Viewer, "stanfordVerified" | "team" | "twoFactor">): string | null {
  const block = teamBlock(viewer);
  if (block === "verify") return "Verify your Stanford email in Settings first.";
  return block === "two-factor" ? TWO_FACTOR_NEEDED : null;
}

export const TWO_FACTOR_NEEDED = "Enter your two-factor code first, then try again.";
export const TWO_FACTOR_PATH = "/auth/two-factor";

/** The two-factor page (set up, or enter a code), coming back to `next`. */
export function twoFactorPath(next: string) {
  return `${TWO_FACTOR_PATH}?next=${encodeURIComponent(next)}`;
}

/** Where to send a signed-out visitor, coming back to `next` afterwards. */
export function signInPath(next: string) {
  return `/auth/login?next=${encodeURIComponent(next)}`;
}

/**
 * The signed-in visitor, or a redirect to sign in (then back to `next`). Use at
 * the top of every dashboard/onboarding page; the proxy also redirects, but
 * each page checks for itself. Someone with an authenticator enters a code once
 * per sign-in, before any signed-in page.
 */
export async function requireViewer(next = "/dashboard"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(next));
  if (viewer.authenticators > 0 && !viewer.twoFactor) redirect(twoFactorPath(next));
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

/**
 * The startup team this account is on (one per account: its owner or an
 * editor), or null. Team members also see the startup while it's unlisted.
 */
export async function getMembership(userId: string): Promise<Membership | null> {
  const viewer = await getViewer();
  return viewer?.id === userId ? viewer.team : null;
}

/** The id of the startup this account's team runs, or null. */
export async function getOwnStartupId(userId: string): Promise<string | null> {
  return (await getMembership(userId))?.startupId ?? null;
}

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
