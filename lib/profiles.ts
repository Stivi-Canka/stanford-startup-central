// Account types, chosen at sign-up (public.profiles.role). Keep in step with
// the profiles_role_valid check constraint.

export const ROLES = [
  { value: "general", label: "General", description: "Browse startups and follow the community." },
  { value: "founder", label: "Founder", description: "Add your startup and keep its journey up to date." },
  { value: "investor", label: "Investor", description: "Discover startups from the community." },
] as const;
export type Role = (typeof ROLES)[number]["value"];

export const isRole = (value: unknown): value is Role => ROLES.some((r) => r.value === value);
export const roleLabel = (value: string) => ROLES.find((r) => r.value === value)?.label ?? "General";
