// Rules and labels for the roles board, applications and recommendations
// (Milestone 5), shared by Server Actions and the UI. The database enforces the
// same (startup_roles / role_applications CHECK constraints, triggers and RLS).

import {
  AVAILABILITY_COMMITMENTS,
  STUDENT_EXPERTISE,
  WORK_LOCATIONS,
  availabilityCommitmentLabel,
  studentExpertiseLabel,
  workLocationLabel,
} from "@/lib/profiles";
import type { Tables } from "@/lib/supabase/database.types";

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

export type StartupRole = Tables<"startup_roles">;

/** Every column of a role is public while it is open on a listed startup. */
export const ROLE_COLUMNS =
  "id, startup_id, title, type, area, location, commitment, comp_min, comp_max, comp_period, equity_min, equity_max, description, is_open, created_at, updated_at";

/** Role types (the student opportunity values, so matching is a plain comparison). */
export const ROLE_TYPES = [
  { value: "cofounder", label: "Cofounder" },
  { value: "founding_team", label: "Founding team member" },
  { value: "intern", label: "Intern" },
  { value: "part_time", label: "Part-time contributor" },
  { value: "full_time", label: "Full-time employee" },
] as const;
export type RoleType = (typeof ROLE_TYPES)[number]["value"];
export const isRoleType = (v: unknown): v is RoleType => ROLE_TYPES.some((t) => t.value === v);
export const roleTypeLabel = (v: string | null | undefined) => ROLE_TYPES.find((t) => t.value === v)?.label ?? null;

/** Areas come from the student expertise list. */
export const ROLE_AREAS = STUDENT_EXPERTISE;
export const isRoleArea = (v: unknown): v is (typeof ROLE_AREAS)[number]["value"] => ROLE_AREAS.some((a) => a.value === v);
export const roleAreaLabel = (v: string | null | undefined) => (v ? studentExpertiseLabel(v) : null);

export const ROLE_LOCATIONS = WORK_LOCATIONS.map((l) => (l.value === "open" ? { ...l, label: "Any location" } : l));
export const isRoleLocation = (v: unknown): v is (typeof ROLE_LOCATIONS)[number]["value"] =>
  ROLE_LOCATIONS.some((l) => l.value === v);
/** A role open to any location reads "Any location" (the profile list's "Open" is ambiguous beside an open role). */
export const roleLocationLabel = (v: string | null | undefined) => (v === "open" ? "Any location" : workLocationLabel(v));

export const ROLE_COMMITMENTS = AVAILABILITY_COMMITMENTS;
export const isRoleCommitment = (v: unknown): v is (typeof ROLE_COMMITMENTS)[number]["value"] =>
  ROLE_COMMITMENTS.some((c) => c.value === v);
export const roleCommitmentLabel = (v: string | null | undefined) => availabilityCommitmentLabel(v);

export const COMP_PERIODS = [
  { value: "hour", label: "per hour" },
  { value: "month", label: "per month" },
  { value: "year", label: "per year" },
] as const;
export type CompPeriod = (typeof COMP_PERIODS)[number]["value"];
export const isCompPeriod = (v: unknown): v is CompPeriod => COMP_PERIODS.some((p) => p.value === v);

export const ROLE_TITLE_MAX = 80;
export const ROLE_DESCRIPTION_MAX = 2000;
export const ROLE_COMP_MAX = 10_000_000;
export const ROLES_PER_STARTUP_MAX = 20;

const usd = (n: number) =>
  n >= 1000 && n % 1000 === 0 ? `$${(n / 1000).toLocaleString("en-US")}k` : `$${n.toLocaleString("en-US")}`;

/** "$120k–$150k per year", "$40 per hour", or null. */
export function formatComp(role: Pick<StartupRole, "comp_min" | "comp_max" | "comp_period">): string | null {
  const { comp_min: min, comp_max: max, comp_period: period } = role;
  if (min == null && max == null) return null;
  const per = COMP_PERIODS.find((p) => p.value === period)?.label ?? "";
  const range = min != null && max != null && min !== max ? `${usd(min)}–${usd(max)}` : usd((min ?? max) as number);
  return `${range} ${per}`.trim();
}

const pct = (n: number) => `${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;

/** "0.5–1% equity", "2% equity", or null. */
export function formatEquity(role: Pick<StartupRole, "equity_min" | "equity_max">): string | null {
  const { equity_min: min, equity_max: max } = role;
  if (min == null && max == null) return null;
  const range = min != null && max != null && Number(min) !== Number(max) ? `${pct(min)}–${pct(max)}` : pct((min ?? max) as number);
  return `${range} equity`;
}

/** One line of facts for a role: type, area, location, commitment. */
export function roleFacts(role: Pick<StartupRole, "type" | "area" | "location" | "commitment">): string[] {
  // "Full-time employee · Full-time" says it twice. Part-time keeps its commitment: it carries the hours.
  const commitment = role.type === "full_time" && role.commitment === "full_time" ? null : roleCommitmentLabel(role.commitment);
  return [roleTypeLabel(role.type), roleAreaLabel(role.area), roleLocationLabel(role.location), commitment].filter(
    (x): x is string => Boolean(x),
  );
}

/** A role's anchor on the dossier. */
export const roleAnchor = (id: string) => `role-${id}`;

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export type ApplicationStatus = "new" | "reviewing" | "contacted" | "not_a_fit";

export const APPLICATION_STATUSES: readonly { value: ApplicationStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "contacted", label: "Contacted" },
  { value: "not_a_fit", label: "Not a fit" },
];
export const isApplicationStatus = (v: unknown): v is ApplicationStatus => APPLICATION_STATUSES.some((s) => s.value === v);
export const applicationStatusLabel = (v: string) => APPLICATION_STATUSES.find((s) => s.value === v)?.label ?? "New";

/** What the applicant sees: the team's working statuses read as "Sent" until they're contacted or answered. */
export function applicantStatusLabel(v: string): string {
  if (v === "contacted") return "Contacted";
  if (v === "not_a_fit") return "Not a fit";
  return "Sent";
}

export const APPLICATION_NOTE_MAX = 500;

/** Columns of an application its applicant or the team may read (never status_changed_by). */
export const APPLICATION_COLUMNS =
  "id, role_id, startup_id, applicant_id, note, share_resume, share_work_authorization, share_linkedin, applicant_snapshot, status, status_changed_at, created_at, updated_at";

// ---------------------------------------------------------------------------
// Investor stage focus -> startup stages (for recommendations)
// ---------------------------------------------------------------------------

/** Investor stage focus values (lib/profiles INVESTOR_STAGES) mapped to startup stages (lib/startups STAGES). */
export const INVESTOR_STAGE_TO_STARTUP_STAGES: Record<string, readonly string[]> = {
  pre_seed: ["idea", "pre_seed"],
  seed: ["seed"],
  series_a: ["series_a_plus"],
  series_b_plus: ["series_a_plus"],
};
