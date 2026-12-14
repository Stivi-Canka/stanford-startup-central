// Account roles (public.profiles.roles + active mode public.profiles.role) and
// role-specific profile schemas (student_profiles, founder_profiles,
// investor_profiles). Option lists and validation rules here mirror
// supabase/migrations/20261212155441_v2_role_profile_tables.sql and
// 20261214210714_v4_m3_profiles_roles_verification.sql.
//
// Roles decide which dashboards and profile editors someone sees. They are
// never used for authorization: every write checks session ownership (auth.uid()).

import type { Tables } from "@/lib/supabase/database.types";
import {
  GITHUB_HINT,
  LINKEDIN_HINT,
  URL_HINT,
  URL_MAX,
  githubUrlProblem,
  httpsUrlProblem,
  isGitHubUrl,
  isHttpsUrl,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeGitHubUrl,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
} from "@/lib/urls";

export {
  GITHUB_HINT,
  LINKEDIN_HINT,
  URL_HINT,
  URL_MAX,
  githubUrlProblem,
  httpsUrlProblem,
  isGitHubUrl,
  isHttpsUrl,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeGitHubUrl,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
};

export type StudentProfile = Tables<"student_profiles">;
export type FounderProfile = Tables<"founder_profiles">;
export type InvestorProfile = Tables<"investor_profiles">;
export type DiscoverableStudentProfile = Tables<"discoverable_student_profiles">;

export const ROLES = [
  { value: "student", label: "Student", description: "Explore startups, find roles and match with cofounders." },
  { value: "founder", label: "Founder", description: "List your startup, post updates and meet talent or investors." },
  { value: "investor", label: "Investor", description: "Follow startups, track deal flow and request intros." },
] as const;
export type Role = (typeof ROLES)[number]["value"];

export const ROLE_ORDER: readonly Role[] = ["student", "founder", "investor"];

export const isRole = (value: unknown): value is Role => ROLES.some((r) => r.value === value);

/** The stored role as a Role, or null for unset (including legacy values). */
export const normalizeRole = (value: unknown): Role | null => (isRole(value) ? value : null);

/** Deduplicated active roles in canonical order (Student, Founder, Investor). */
export function normalizeRoles(value: unknown, fallbackRole?: Role | null): Role[] {
  const set = new Set<Role>();
  if (Array.isArray(value)) {
    for (const item of value) {
      if (isRole(item)) set.add(item);
    }
  }
  if (fallbackRole && isRole(fallbackRole)) set.add(fallbackRole);
  return ROLE_ORDER.filter((r) => set.has(r));
}

export const roleLabel = (value: Role) => ROLES.find((r) => r.value === value)?.label ?? value;

/** True when an email address is on stanford.edu or any subdomain (including alumni.stanford.edu). */
export function isStanfordEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return /^[^@\s]+@([a-z0-9-]+\.)*stanford\.edu$/i.test(email.trim());
}

// Shared field length limits (mirrored in SQL CHECK constraints).
export const DISPLAY_NAME_MAX = 80;
export const MAJOR_MAX = 120;
export const HEADLINE_MAX = 120;
export const GRADUATION_YEAR_MIN = 1950;
export const GRADUATION_YEAR_MAX = 2050;
export const SKILLS_MAX = 10;
export const SKILL_MAX_LEN = 40;
export const FIRM_NAME_MAX = 120;
export const TITLE_MAX = 120;
export const FIRM_DESCRIPTION_MAX = 1500;

// ---------------------------------------------------------------------------
// Student profile option lists (verbatim Title Case from brief)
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

// --- Milestone 3 Student matching fields ---

export const AVAILABILITY_WHEN_VALUES = ["now", "next_summer", "after_graduation", "flexible"] as const;
export type AvailabilityWhen = (typeof AVAILABILITY_WHEN_VALUES)[number];
export const isAvailabilityWhen = (value: unknown): value is AvailabilityWhen =>
  typeof value === "string" && (AVAILABILITY_WHEN_VALUES as readonly string[]).includes(value);

/** Compute the upcoming summer year from `now` (Jan–May -> this year, Jun–Dec -> next year). */
export function nextSummerLabel(now: Date): string {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth(); // 0 = Jan, 4 = May
  return `Summer ${month <= 4 ? year : year + 1}`;
}

/** Availability "when" options with the summer term computed from `now`. */
export function availabilityWhenOptions(now: Date): readonly { value: AvailabilityWhen; label: string }[] {
  return [
    { value: "now", label: "Now" },
    { value: "next_summer", label: nextSummerLabel(now) },
    { value: "after_graduation", label: "After Graduation" },
    { value: "flexible", label: "Flexible" },
  ];
}

export function availabilityWhenLabel(value: string | null | undefined, now?: Date): string | null {
  if (!isAvailabilityWhen(value)) return null;
  if (value === "now") return "Now";
  if (value === "next_summer") return now ? nextSummerLabel(now) : "Next Summer";
  if (value === "after_graduation") return "After Graduation";
  return "Flexible";
}

export const AVAILABILITY_COMMITMENTS = [
  { value: "full_time", label: "Full-Time" },
  { value: "part_time", label: "Part-Time (10–20 h/wk)" },
  { value: "few_hours", label: "A Few Hours a Week" },
] as const;
export type AvailabilityCommitment = (typeof AVAILABILITY_COMMITMENTS)[number]["value"];
export const isAvailabilityCommitment = (value: unknown): value is AvailabilityCommitment =>
  AVAILABILITY_COMMITMENTS.some((item) => item.value === value);
export const availabilityCommitmentLabel = (value: string | null | undefined) =>
  AVAILABILITY_COMMITMENTS.find((item) => item.value === value)?.label ?? null;

export const WORK_LOCATIONS = [
  { value: "onsite_bay_area", label: "On-Site (Bay Area)" },
  { value: "hybrid", label: "Hybrid" },
  { value: "remote", label: "Remote" },
  { value: "open", label: "Open" },
] as const;
export type WorkLocation = (typeof WORK_LOCATIONS)[number]["value"];
export const isWorkLocation = (value: unknown): value is WorkLocation =>
  WORK_LOCATIONS.some((item) => item.value === value);
export const workLocationLabel = (value: string | null | undefined) =>
  WORK_LOCATIONS.find((item) => item.value === value)?.label ?? null;

export const WORK_AUTHORIZATIONS = [
  { value: "needs_sponsorship", label: "Needs Visa Sponsorship" },
  { value: "cpt_opt", label: "CPT/OPT Eligible" },
  { value: "no_sponsorship", label: "No Sponsorship Needed" },
  { value: "prefer_not_to_say", label: "Prefer Not to Say" },
] as const;
export type WorkAuthorization = (typeof WORK_AUTHORIZATIONS)[number]["value"];
export const isWorkAuthorization = (value: unknown): value is WorkAuthorization =>
  WORK_AUTHORIZATIONS.some((item) => item.value === value);
export const workAuthorizationLabel = (value: string | null | undefined) =>
  WORK_AUTHORIZATIONS.find((item) => item.value === value)?.label ?? null;

export const COFOUNDER_STATUSES = [
  { value: "have_idea", label: "I Have an Idea" },
  { value: "join_idea", label: "I Want to Join an Idea" },
  { value: "either", label: "Either" },
] as const;
export type CofounderStatus = (typeof COFOUNDER_STATUSES)[number]["value"];
export const isCofounderStatus = (value: unknown): value is CofounderStatus =>
  COFOUNDER_STATUSES.some((item) => item.value === value);
export const cofounderStatusLabel = (value: string | null | undefined) =>
  COFOUNDER_STATUSES.find((item) => item.value === value)?.label ?? null;

/** Shared by Student "What I Bring", Student "What I'm Looking For", and Founder "Cofounder Needs". */
export const COFOUNDER_SKILLS = [
  { value: "technical", label: "Technical" },
  { value: "business", label: "Business" },
  { value: "design", label: "Design" },
  { value: "domain_expertise", label: "Domain Expertise" },
] as const;
export type CofounderSkill = (typeof COFOUNDER_SKILLS)[number]["value"];
export const isCofounderSkill = (value: unknown): value is CofounderSkill =>
  COFOUNDER_SKILLS.some((item) => item.value === value);
export const cofounderSkillLabel = (value: string) =>
  COFOUNDER_SKILLS.find((item) => item.value === value)?.label ?? value;

export const STUDENT_VISIBILITIES = [
  {
    value: "private",
    label: "Private",
    description: "Only you can see your student profile.",
  },
  {
    value: "verified_founders",
    label: "Visible to Stanford-Verified Founders",
    description: "Required for matching and recruiting. Your resume and work authorization stay private unless you share them in an application.",
  },
] as const;
export type StudentVisibility = (typeof STUDENT_VISIBILITIES)[number]["value"];
export const isStudentVisibility = (value: unknown): value is StudentVisibility =>
  STUDENT_VISIBILITIES.some((item) => item.value === value);
export const studentVisibilityLabel = (value: string | null | undefined) =>
  STUDENT_VISIBILITIES.find((item) => item.value === value)?.label ?? "Private";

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

export const INVESTOR_STAGES = [
  { value: "pre_seed", label: "Pre-Seed" },
  { value: "seed", label: "Seed" },
  { value: "series_a", label: "Series A" },
  { value: "series_b_plus", label: "Series B+" },
] as const;
export type InvestorStage = (typeof INVESTOR_STAGES)[number]["value"];
export const isInvestorStage = (value: unknown): value is InvestorStage =>
  INVESTOR_STAGES.some((item) => item.value === value);
export const investorStageLabel = (value: string) =>
  INVESTOR_STAGES.find((item) => item.value === value)?.label ?? value;

export const INVESTOR_CHECK_SIZES = [
  { value: "under_100k", label: "Under $100K" },
  { value: "100k_500k", label: "$100K–$500K" },
  { value: "500k_1m", label: "$500K–$1M" },
  { value: "1m_5m", label: "$1M–$5M" },
  { value: "5m_plus", label: "$5M+" },
] as const;
export type InvestorCheckSize = (typeof INVESTOR_CHECK_SIZES)[number]["value"];
export const isInvestorCheckSize = (value: unknown): value is InvestorCheckSize =>
  INVESTOR_CHECK_SIZES.some((item) => item.value === value);
export const investorCheckSizeLabel = (value: string | null | undefined) =>
  INVESTOR_CHECK_SIZES.find((item) => item.value === value)?.label ?? null;

export const INVESTOR_GEOGRAPHIES = [
  { value: "us", label: "US" },
  { value: "europe", label: "Europe" },
  { value: "asia", label: "Asia" },
  { value: "latin_america", label: "Latin America" },
  { value: "africa", label: "Africa" },
  { value: "global", label: "Global" },
] as const;
export type InvestorGeography = (typeof INVESTOR_GEOGRAPHIES)[number]["value"];
export const isInvestorGeography = (value: unknown): value is InvestorGeography =>
  INVESTOR_GEOGRAPHIES.some((item) => item.value === value);
export const investorGeographyLabel = (value: string) =>
  INVESTOR_GEOGRAPHIES.find((item) => item.value === value)?.label ?? value;

// ---------------------------------------------------------------------------
// Shared text, number, skill & URL validators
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

/** Validate an optional graduation year (1950–2050). */
export function validateGraduationYear(raw: string): { value: number | null; error: string | null } {
  const trimmed = cleanSingleLine(raw);
  if (!trimmed) return { value: null, error: null };
  if (!/^\d{4}$/.test(trimmed)) {
    return { value: null, error: `Enter a four-digit year between ${GRADUATION_YEAR_MIN} and ${GRADUATION_YEAR_MAX}.` };
  }
  const year = Number(trimmed);
  if (year < GRADUATION_YEAR_MIN || year > GRADUATION_YEAR_MAX) {
    return { value: null, error: `Enter a year between ${GRADUATION_YEAR_MIN} and ${GRADUATION_YEAR_MAX}.` };
  }
  return { value: year, error: null };
}

/** Trim and case-insensitively deduplicate short skill tags. */
export function normalizeSkills(raw: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const cleaned = cleanSingleLine(item);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

/** Validate a normalized skill tag list against SQL CHECK constraints. */
export function skillsProblem(skills: readonly string[]): string | null {
  if (skills.length > SKILLS_MAX) return `Add up to ${SKILLS_MAX} skills.`;
  for (const skill of skills) {
    if (!skill || codePointLength(skill) > SKILL_MAX_LEN) {
      return `Keep each skill to ${SKILL_MAX_LEN} characters or fewer.`;
    }
    if (hasControlCharacters(skill)) {
      return "Remove hidden control characters from your skills.";
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Profile completeness meters for all three roles (linking straight to fields)
// ---------------------------------------------------------------------------

export type CompletenessItem = {
  id: string;
  label: string;
  done: boolean;
  href: string;
};

export type RoleCompleteness = {
  percent: number;
  completed: number;
  total: number;
  items: CompletenessItem[];
};
export type StudentCompleteness = RoleCompleteness;

function summarizeCompleteness(items: CompletenessItem[]): RoleCompleteness {
  const completed = items.filter((item) => item.done).length;
  const total = items.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { percent, completed, total, items };
}

/** Completeness for Student profiles, jumping straight to each field on `/dashboard/profile`. */
export function studentCompleteness(profile: StudentProfile | null): RoleCompleteness {
  const items: CompletenessItem[] = [
    {
      id: "headline",
      label: "Add a one-line headline",
      done: Boolean(profile?.headline?.trim()),
      href: "/dashboard/profile#headline",
    },
    {
      id: "academics",
      label: "Add major and graduation year",
      done: Boolean(profile?.major?.trim() && profile?.graduation_year != null),
      href: "/dashboard/profile#major",
    },
    {
      id: "links",
      label: "Add LinkedIn, GitHub, or portfolio",
      done: Boolean(profile?.linkedin_url?.trim() || profile?.github_url?.trim() || profile?.portfolio_url?.trim()),
      href: "/dashboard/profile#linkedin",
    },
    {
      id: "resume",
      label: "Upload your resume (PDF)",
      done: Boolean(profile?.resume_path),
      href: "/dashboard/profile#resume",
    },
    {
      id: "availability",
      label: "Set availability and work location",
      done: Boolean(profile?.availability_when && profile?.availability_commitment && profile?.work_location),
      href: "/dashboard/profile#availability",
    },
    {
      id: "skills",
      label: "Add skills",
      done: (profile?.skills?.length ?? 0) > 0,
      href: "/dashboard/profile#skills",
    },
    {
      id: "opportunities",
      label: "Choose opportunities and industries",
      done: (profile?.opportunities?.length ?? 0) > 0 && (profile?.preferred_industries?.length ?? 0) > 0,
      href: "/dashboard/profile#opportunities",
    },
    {
      id: "expertise",
      label: "Select areas of expertise",
      done: (profile?.expertise?.length ?? 0) > 0,
      href: "/dashboard/profile#expertise",
    },
    {
      id: "visibility",
      label: "Turn on founder visibility for matching",
      done: profile?.visibility === "verified_founders",
      href: "/dashboard/profile#visibility",
    },
  ];
  return summarizeCompleteness(items);
}

/** Completeness for Founder personal profiles, jumping straight to each field on `/dashboard/profile`. */
export function founderCompleteness(profile: FounderProfile | null): RoleCompleteness {
  const items: CompletenessItem[] = [
    {
      id: "affiliation",
      label: "Set Stanford affiliation and role",
      done: Boolean(profile?.stanford_affiliation && profile?.founder_role),
      href: "/dashboard/profile#founder-affiliation",
    },
    {
      id: "linkedin",
      label: "Add LinkedIn profile",
      done: Boolean(profile?.linkedin_url?.trim()),
      href: "/dashboard/profile#founder-linkedin",
    },
    {
      id: "website",
      label: "Add personal website",
      done: Boolean(profile?.website_url?.trim()),
      href: "/dashboard/profile#founder-website",
    },
    {
      id: "cofounder",
      label: profile?.looking_for_cofounder ? "Specify cofounder skills needed" : "Set cofounder availability",
      done: !profile?.looking_for_cofounder || (profile?.cofounder_needs?.length ?? 0) > 0,
      href: "/dashboard/profile#founder-cofounder",
    },
  ];
  return summarizeCompleteness(items);
}

/** Completeness for Investor profiles, jumping straight to each field on `/dashboard/profile`. */
export function investorCompleteness(profile: InvestorProfile | null): RoleCompleteness {
  const items: CompletenessItem[] = [
    {
      id: "firm",
      label: "Add firm and title",
      done: Boolean(profile?.firm_name?.trim() || profile?.title?.trim()),
      href: "/dashboard/profile#investor-firm-name",
    },
    {
      id: "stages",
      label: "Choose stage focus",
      done: (profile?.stage_focus?.length ?? 0) > 0,
      href: "/dashboard/profile#investor-stages",
    },
    {
      id: "check-size",
      label: "Set typical check size",
      done: Boolean(profile?.check_size),
      href: "/dashboard/profile#investor-check-size",
    },
    {
      id: "geography",
      label: "Choose geography focus",
      done: (profile?.geography?.length ?? 0) > 0,
      href: "/dashboard/profile#investor-geography",
    },
    {
      id: "industries",
      label: "Pick industry focus",
      done: (profile?.industry_focus?.length ?? 0) > 0,
      href: "/dashboard/profile#investor-industries",
    },
    {
      id: "description",
      label: "Add firm or thesis description",
      done: Boolean(profile?.firm_description?.trim()),
      href: "/dashboard/profile#investor-firm-description",
    },
    {
      id: "links",
      label: "Add LinkedIn or firm website",
      done: Boolean(profile?.linkedin_url?.trim() || profile?.firm_website?.trim()),
      href: "/dashboard/profile#investor-linkedin",
    },
  ];
  return summarizeCompleteness(items);
}
