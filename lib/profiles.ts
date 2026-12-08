// Account types (public.profiles.role): founder or investor, chosen at sign-up
// and changeable on /dashboard/account. Older accounts may have none (null, or
// the legacy "general"), and pick one on their first dashboard visit.
//
// The type only decides which dashboard someone sees. It is never used for
// authorization: the database checks ownership (auth.uid()) for every write.

export const ROLES = [
  { value: "founder", label: "Founder", description: "List your startup and share progress updates." },
  { value: "investor", label: "Investor", description: "Follow startups and read their updates in one feed." },
] as const;
export type Role = (typeof ROLES)[number]["value"];

export const isRole = (value: unknown): value is Role => ROLES.some((r) => r.value === value);

/** The stored role as a Role, or null for unset (including the legacy "general"). */
export const normalizeRole = (value: unknown): Role | null => (isRole(value) ? value : null);

export const roleLabel = (value: Role) => ROLES.find((r) => r.value === value)?.label ?? value;

export const DISPLAY_NAME_MAX = 80;
