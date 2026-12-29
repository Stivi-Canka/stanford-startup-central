// What stands between an account and each role, in plain terms for the UI.
// Safe for client components: types and pure functions only. The rules are in
// docs/permissions.md and enforced by the database.

import type { Viewer } from "@/lib/auth";
import { ROLES, type Role } from "@/lib/profiles";

/** Every signed-in account is a member; the label shows when it holds no other role. */
export const MEMBER_LABEL = "Member";
export const PENDING_INVESTOR_LABEL = "Investor (pending)";
/** Where roles are added, and where their status is explained. */
export const ROLES_HREF = "/dashboard/account#your-roles";

/** A declined investor may apply once more, this long after the decision. */
export const INVESTOR_REAPPLY_DAYS = 30;
const INVESTOR_ATTEMPTS = 2;

/**
 * - held: the role's dashboard and features are open
 * - verify: chosen, waiting for a verified Stanford email
 * - pending: investor application with the admins
 * - declined: investor application turned down
 * - available: not chosen yet
 */
export type RoleState = "held" | "verify" | "pending" | "declined" | "available";

type Access = Pick<Viewer, "roles" | "chosenRoles" | "stanfordVerified" | "investor">;

export function roleState(viewer: Access, role: Role): RoleState {
  if (viewer.roles.includes(role)) return "held";
  if (role === "investor") {
    const { status } = viewer.investor;
    return status === "pending" || status === "declined" ? status : "available";
  }
  return viewer.chosenRoles.includes(role) && !viewer.stanfordVerified ? "verify" : "available";
}

export function roleStates(viewer: Access): Record<Role, RoleState> {
  return Object.fromEntries(ROLES.map(({ value }) => [value, roleState(viewer, value)])) as Record<Role, RoleState>;
}

export type Reapply = { can: true } | { can: false; from: string } | { can: false; from: null };

/** When a declined applicant may apply again: now, from a date (ISO), or never. */
export function reapply(investor: Viewer["investor"], nowMs: number): Reapply {
  if (investor.status !== "declined" || !investor.decidedAt) return { can: false, from: null };
  if (investor.attempt >= INVESTOR_ATTEMPTS) return { can: false, from: null };
  const from = Date.parse(investor.decidedAt) + INVESTOR_REAPPLY_DAYS * 86_400_000;
  return nowMs >= from ? { can: true } : { can: false, from: new Date(from).toISOString() };
}

/**
 * Where "Add your startup" leads a signed-in account: the dashboard in founder
 * mode, the roles in Settings when it holds Founder but uses another mode, else
 * the founder setup.
 */
export const addStartupHref = (mode: string | null, founder: boolean) =>
  mode === "founder" ? "/dashboard" : founder ? ROLES_HREF : "/onboarding?role=founder";
