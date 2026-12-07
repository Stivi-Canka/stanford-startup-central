import { isRole, type Role } from "@/lib/profiles";

// Account types on the auth pages: reading ?role=, where each type lands after
// signing in or confirming its email, and keeping ?next= on this site.

/** The account type named by ?role=, or general. */
export function roleFromParam(value: string | null | undefined): Role {
  return isRole(value) ? value : "general";
}

/**
 * `next` when it's a path on this site, otherwise null. Rejecting "//", "/\",
 * backslashes and control characters (browsers drop tabs and newlines, so
 * "/\t/x.com" would become "//x.com") keeps it from leading to another domain.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !/^\/(?![/\\])/.test(next)) return null;
  const unsafe = [...next].some((c) => c === "\\" || c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f);
  return unsafe ? null : next;
}

/**
 * Where a type lands when no ?next= says otherwise. Founders go to their
 * startup's page, or to adding one if they don't have one yet.
 */
export function landingPath(role: Role, startupId?: string | null): string {
  if (role === "founder") return startupId ? `/startups/${startupId}` : "/startups/new";
  if (role === "investor") return "/startups";
  return "/";
}

/** An auth page's link that keeps the chosen type (general is the default, so it's left out) and a safe ?next=. */
export function authHref(path: string, role: Role, next?: string | null): string {
  const params = new URLSearchParams();
  if (role !== "general") params.set("role", role);
  const safe = safeNextPath(next);
  if (safe) params.set("next", safe);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** The sign-in card's heading and line for each type. */
export const SIGN_IN_COPY: Record<Role, { title: string; description: string }> = {
  general: {
    title: "Sign in",
    description: "Welcome back. Enter your email and password.",
  },
  founder: {
    title: "Sign in as a founder",
    description: "You'll go to your startup's page, or to adding it if it isn't listed yet.",
  },
  investor: {
    title: "Sign in as an investor",
    description: "You'll go straight to the startups.",
  },
};
