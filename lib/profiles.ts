// Account types (public.profiles.role) and role-specific profile schemas
// (student_profiles, founder_profiles, investor_profiles). Option lists and
// validation rules here mirror supabase/migrations/20261212155404_v2_profiles_add_student.sql and 20261212155441_v2_role_profile_tables.sql.
//
// The role only decides which dashboard and onboarding flow someone sees. It is
// never used for authorization: every write checks session ownership (auth.uid()).

import type { Tables } from "@/lib/supabase/database.types";

export type StudentProfile = Tables<"student_profiles">;
export type FounderProfile = Tables<"founder_profiles">;
export type InvestorProfile = Tables<"investor_profiles">;

export const ROLES = [
  { value: "student", label: "Student", description: "Explore startups, follow updates, and build your profile." },
  { value: "founder", label: "Founder", description: "List your startup and share progress updates." },
  { value: "investor", label: "Investor", description: "Follow startups and read their updates in one feed." },
] as const;
export type Role = (typeof ROLES)[number]["value"];

export const isRole = (value: unknown): value is Role => ROLES.some((r) => r.value === value);

/** The stored role as a Role, or null for unset (including legacy values). */
export const normalizeRole = (value: unknown): Role | null => (isRole(value) ? value : null);

export const roleLabel = (value: Role) => ROLES.find((r) => r.value === value)?.label ?? value;

// Shared field length limits (mirrored in SQL CHECK constraints).
export const DISPLAY_NAME_MAX = 80;
export const MAJOR_MAX = 120;
export const FIRM_NAME_MAX = 120;
export const TITLE_MAX = 120;
export const FIRM_DESCRIPTION_MAX = 1500;
export const URL_MAX = 2048;

// ---------------------------------------------------------------------------
// Student profile option lists (verbatim from brief)
// ---------------------------------------------------------------------------

export const STUDENT_AFFILIATIONS = [
  { value: "undergraduate", label: "Undergraduate" },
  { value: "masters", label: "Master's" },
  { value: "mba", label: "MBA" },
  { value: "phd", label: "PhD" },
  { value: "postdoc", label: "Postdoc" },
  { value: "alumni", label: "Alumni" },
] as const;
export type StudentAffiliation = (typeof STUDENT_AFFILIATIONS)[number]["value"];
export const isStudentAffiliation = (value: unknown): value is StudentAffiliation =>
  STUDENT_AFFILIATIONS.some((item) => item.value === value);
export const studentAffiliationLabel = (value: string | null | undefined) =>
  STUDENT_AFFILIATIONS.find((item) => item.value === value)?.label ?? null;

export const STUDENT_OPPORTUNITIES = [
  { value: "cofounder", label: "Cofounder" },
  { value: "founding_team", label: "Founding Team Member" },
  { value: "intern", label: "Intern" },
  { value: "part_time", label: "Part-time Contributor" },
  { value: "full_time", label: "Full-time Employee" },
  { value: "exploring", label: "Exploring Startups" },
] as const;
export type StudentOpportunity = (typeof STUDENT_OPPORTUNITIES)[number]["value"];
export const isStudentOpportunity = (value: unknown): value is StudentOpportunity =>
  STUDENT_OPPORTUNITIES.some((item) => item.value === value);
export const studentOpportunityLabel = (value: string) =>
  STUDENT_OPPORTUNITIES.find((item) => item.value === value)?.label ?? value;

export const STUDENT_EXPERTISE = [
  { value: "engineering", label: "Engineering" },
  { value: "research", label: "Research" },
  { value: "product_management", label: "Product Management" },
  { value: "design", label: "Design" },
  { value: "business_development", label: "Business Development" },
  { value: "sales_marketing", label: "Sales & Marketing" },
  { value: "operations", label: "Operations" },
  { value: "finance", label: "Finance" },
  { value: "strategy", label: "Strategy" },
] as const;
export type StudentExpertise = (typeof STUDENT_EXPERTISE)[number]["value"];
export const isStudentExpertise = (value: unknown): value is StudentExpertise =>
  STUDENT_EXPERTISE.some((item) => item.value === value);
export const studentExpertiseLabel = (value: string) =>
  STUDENT_EXPERTISE.find((item) => item.value === value)?.label ?? value;

/** Active saved connection options for students ("Mentors" is Soon and excluded). */
export const STUDENT_CONNECTIONS = [
  { value: "founders", label: "Founders" },
  { value: "founding_team", label: "Founding Team Members" },
  { value: "students", label: "Other Entrepreneurial Students" },
  { value: "investors", label: "Investors" },
  { value: "class_teams", label: "Class teams" },
] as const;
export type StudentConnection = (typeof STUDENT_CONNECTIONS)[number]["value"];
export const isStudentConnection = (value: unknown): value is StudentConnection =>
  STUDENT_CONNECTIONS.some((item) => item.value === value);
export const studentConnectionLabel = (value: string) =>
  STUDENT_CONNECTIONS.find((item) => item.value === value)?.label ?? value;

/** Full display option list for student connections ChipGroup, including disabled Soon items. */
export const STUDENT_CONNECTION_DISPLAY_OPTIONS: readonly { value: string; label: string; soon?: boolean }[] = [
  ...STUDENT_CONNECTIONS,
  { value: "mentors", label: "Mentors", soon: true },
];

// ---------------------------------------------------------------------------
// Founder personal profile option lists (also reused on startup founder rows)
// ---------------------------------------------------------------------------

export const FOUNDER_AFFILIATIONS = [
  { value: "undergrad", label: "Undergrad" },
  { value: "ms", label: "MS" },
  { value: "phd", label: "PhD" },
  { value: "mba", label: "MBA" },
  { value: "alumni", label: "Alumni" },
  { value: "faculty", label: "Faculty" },
  { value: "other", label: "Other" },
] as const;
export type FounderAffiliation = (typeof FOUNDER_AFFILIATIONS)[number]["value"];
export const isFounderAffiliation = (value: unknown): value is FounderAffiliation =>
  FOUNDER_AFFILIATIONS.some((item) => item.value === value);
export const founderAffiliationLabel = (value: string | null | undefined) =>
  FOUNDER_AFFILIATIONS.find((item) => item.value === value)?.label ?? null;

export const FOUNDER_ROLES = [
  { value: "founder", label: "Founder" },
  { value: "cofounder", label: "Cofounder" },
  { value: "founding_team", label: "Founding team" },
] as const;
export type FounderRole = (typeof FOUNDER_ROLES)[number]["value"];
export const isFounderRole = (value: unknown): value is FounderRole =>
  FOUNDER_ROLES.some((item) => item.value === value);
export const founderRoleLabel = (value: string | null | undefined) =>
  FOUNDER_ROLES.find((item) => item.value === value)?.label ?? null;

// ---------------------------------------------------------------------------
// Investor profile option lists
// ---------------------------------------------------------------------------

export const INVESTOR_TYPES = [
  { value: "angel", label: "Angel Investor" },
  { value: "vc", label: "Venture Capital" },
  { value: "family_office", label: "Family Office" },
  { value: "cvc", label: "Corporate Venture Capital" },
  { value: "scout", label: "Scout" },
  { value: "other", label: "Other" },
] as const;
export type InvestorType = (typeof INVESTOR_TYPES)[number]["value"];
export const isInvestorType = (value: unknown): value is InvestorType =>
  INVESTOR_TYPES.some((item) => item.value === value);
export const investorTypeLabel = (value: string | null | undefined) =>
  INVESTOR_TYPES.find((item) => item.value === value)?.label ?? null;

export const INVESTOR_AFFILIATIONS = [
  { value: "alumni", label: "Alumni" },
  { value: "faculty", label: "Faculty" },
  { value: "current_student", label: "Current Student" },
  { value: "other", label: "Other" },
  { value: "none", label: "No Affiliation" },
] as const;
export type InvestorAffiliation = (typeof INVESTOR_AFFILIATIONS)[number]["value"];
export const isInvestorAffiliation = (value: unknown): value is InvestorAffiliation =>
  INVESTOR_AFFILIATIONS.some((item) => item.value === value);
export const investorAffiliationLabel = (value: string | null | undefined) =>
  INVESTOR_AFFILIATIONS.find((item) => item.value === value)?.label ?? null;

// ---------------------------------------------------------------------------
// Shared text & URL validators (https-only for all M2 profile/demo/LinkedIn links)
// ---------------------------------------------------------------------------

/** Code-point length matching Postgres char_length(). */
export function codePointLength(value: string): number {
  return [...value].length;
}

/** True if the string contains disallowed control characters. */
export function hasControlCharacters(value: string, allowNewlines = false): boolean {
  return [...value].some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    if (allowNewlines && (code === 0x0a || code === 0x09)) return false;
    return code < 0x20 || (code >= 0x7f && code <= 0x9f);
  });
}

/** Collapse whitespace into single spaces and trim ends (single-line fields). */
export function cleanSingleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Normalize CRLF/CR to LF and trim outer whitespace (multi-line fields). */
export function cleanMultiLine(value: string): string {
  return value.replace(/\r\n?/g, "\n").trim();
}

const HTTPS_URL = /^https:\/\/[^\s/?#]+\.[^\s/?#]+\S*$/i;

/** Strict HTTPS-only URL validator (matches SQL CHECK constraints). */
export function isHttpsUrl(value: string): boolean {
  if (!value || codePointLength(value) > URL_MAX || hasControlCharacters(value)) return false;
  if (!HTTPS_URL.test(value) || !URL.canParse(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Raw-string shape the *_linkedin_valid SQL checks apply (no port, userinfo or backslashes). */
const LINKEDIN_URL = /^https:\/\/([a-z0-9-]+\.)*linkedin\.com\/\S+$/i;

/** Strict HTTPS LinkedIn URL validator (linkedin.com or *.linkedin.com with a path). */
export function isLinkedInUrl(value: string): boolean {
  if (!isHttpsUrl(value) || !LINKEDIN_URL.test(value)) return false;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const isLinkedInHost = host === "linkedin.com" || host.endsWith(".linkedin.com");
    const path = parsed.pathname.replace(/^\/+|\/+$/g, "");
    return isLinkedInHost && path.length > 0;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Student profile completeness meter helper
// ---------------------------------------------------------------------------

export type CompletenessItem = {
  id: string;
  label: string;
  done: boolean;
  href: string;
};

export type StudentCompleteness = {
  percent: number;
  completed: number;
  total: number;
  items: CompletenessItem[];
};

/**
 * Computes profile completeness for the Student dashboard `<Meter>` and checklist.
 * Incomplete items link directly to `/dashboard/profile` anchors (including `#resume`).
 */
export function studentCompleteness(profile: StudentProfile | null): StudentCompleteness {
  const items: CompletenessItem[] = [
    {
      id: "affiliation",
      label: "Add Stanford affiliation",
      done: Boolean(profile?.stanford_affiliation),
      href: "/dashboard/profile#affiliation",
    },
    {
      id: "major",
      label: "Add major or field of study",
      done: Boolean(profile?.major?.trim()),
      href: "/dashboard/profile#major",
    },
    {
      id: "linkedin",
      label: "Add LinkedIn profile",
      done: Boolean(profile?.linkedin_url?.trim()),
      href: "/dashboard/profile#linkedin",
    },
    {
      id: "resume",
      label: "Upload your resume (PDF)",
      done: Boolean(profile?.resume_path),
      href: "/dashboard/profile#resume",
    },
    {
      id: "opportunities",
      label: "Choose opportunities",
      done: (profile?.opportunities?.length ?? 0) > 0,
      href: "/dashboard/profile#opportunities",
    },
    {
      id: "industries",
      label: "Pick preferred industries",
      done: (profile?.preferred_industries?.length ?? 0) > 0,
      href: "/dashboard/profile#industries",
    },
    {
      id: "expertise",
      label: "Select areas of expertise",
      done: (profile?.expertise?.length ?? 0) > 0,
      href: "/dashboard/profile#expertise",
    },
    {
      id: "connections",
      label: "Select who to connect with",
      done: (profile?.connections?.length ?? 0) > 0,
      href: "/dashboard/profile#connections",
    },
  ];
  const completed = items.filter((item) => item.done).length;
  const total = items.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { percent, completed, total, items };
}
