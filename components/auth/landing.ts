import { isRole, type Role } from "@/lib/profiles";

// Where the auth pages send people: reading ?role= and ?next=, and keeping
// ?next= on this site. After signing in, signing up or confirming an email,
// everyone goes to ?next= (when it's safe) or the dashboard, which routes by
// account type.

/** Where people land when no ?next= says otherwise. */
export const DEFAULT_DESTINATION = "/dashboard";

/** What someone picks when they join: a role, or "member" for just following along. */
export type JoinChoice = Role | "member";

/** The choice named by ?role=, or null (nothing preselected). */
export function roleFromParam(value: string | null | undefined): JoinChoice | null {
  return value === "member" || isRole(value) ? value : null;
}

/**
 * `next` when it's a path on this site, otherwise null. Rejecting "//", "/\",
 * backslashes and control characters (browsers drop tabs and newlines, so
 * "/\t/x.com" would become "//x.com") keeps it from leading to another domain.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || next.length > 2048 || !/^\/(?![/\\])/.test(next)) return null;
  const unsafe = [...next].some((c) => c === "\\" || c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f);
  return unsafe ? null : next;
}

/** Where to go after signing in or confirming: a safe ?next=, else the dashboard. */
export function destinationAfterAuth(next: string | null | undefined): string {
  return safeNextPath(next) ?? DEFAULT_DESTINATION;
}

/**
 * A link between the auth pages that keeps a safe ?next= and, for sign-up, the
 * preselected account type.
 */
export function authHref(path: string, { role, next }: { role?: JoinChoice | null; next?: string | null } = {}): string {
  const params = new URLSearchParams();
  if (role) params.set("role", role);
  const safe = safeNextPath(next);
  if (safe && safe !== DEFAULT_DESTINATION) params.set("next", safe);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** The link that confirmation and reset emails point to: /auth/confirm, then `next`. */
export function confirmUrl(origin: string, next: string): string {
  return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}
