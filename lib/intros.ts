// Rules and labels for connecting people (Milestone 4), shared by Server
// Actions and the UI. The database enforces the same: CHECK constraints on
// intro_requests, reports and follows, one open request per person and
// startup, 10 intro requests and 10 reports per day, and blocks.

import type { Json } from "@/lib/supabase/database.types";

// ---------------------------------------------------------------------------
// Intro requests
// ---------------------------------------------------------------------------

/** Investors ask for an intro; students say they're interested. */
export type IntroKind = "intro" | "interest";
export type IntroInterest = "role" | "cofounding" | "journey";
export type IntroStatus = "pending" | "accepted" | "declined";

export const INTRO_NOTE_MAX = 300;

export const INTEREST_OPTIONS: readonly { value: IntroInterest; title: string; description: string }[] = [
  { value: "role", title: "A role on the team", description: "An internship, a part-time or a full-time role." },
  { value: "cofounding", title: "Cofounding", description: "Joining as a cofounder." },
  { value: "journey", title: "Following the journey", description: "Staying in touch as it grows." },
];

export function isIntroInterest(value: unknown): value is IntroInterest {
  return value === "role" || value === "cofounding" || value === "journey";
}

export function interestLabel(value: string | null | undefined): string | null {
  return INTEREST_OPTIONS.find((o) => o.value === value)?.title ?? null;
}

export function isIntroStatus(value: unknown): value is IntroStatus {
  return value === "pending" || value === "accepted" || value === "declined";
}

/** What each side reads for a status. Declined reads "Not now", never "Declined". */
export function introStatusLabel(status: string): string {
  if (status === "accepted") return "Accepted";
  if (status === "declined") return "Not now";
  return "Pending";
}

/** The note as sent: trimmed, line endings normalized, no other control characters. */
export function cleanIntroNote(raw: unknown): { ok: true; note: string | null } | { ok: false; error: string } {
  if (raw != null && typeof raw !== "string") return { ok: false, error: "Write the note as text." };
  const note = (raw ?? "").replace(/\r\n?/g, "\n").trim();
  if (!note) return { ok: true, note: null };
  if (Array.from(note).length > INTRO_NOTE_MAX) {
    return { ok: false, error: `Keep the note under ${INTRO_NOTE_MAX} characters.` };
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note)) {
    return { ok: false, error: "Remove the unusual characters from the note." };
  }
  return { ok: true, note };
}

/**
 * The requester as the startup's team sees them: built by the database when the
 * request is sent (intro_requests_prepare), so it can't be forged. A student's
 * LinkedIn is there only when they chose to share it.
 */
export type RequesterSnapshot = {
  role: "investor" | "student";
  name: string | null;
  verified: boolean;
  /** An admin had approved this investor when they asked. */
  approved: boolean;
  investor?: {
    investor_type?: string;
    firm_name?: string;
    title?: string;
    stage_focus?: string[];
    industry_focus?: string[];
    check_size?: string;
    firm_description?: string;
    linkedin_url?: string;
    firm_website?: string;
  };
  student?: {
    stanford_affiliation?: string;
    headline?: string;
    major?: string;
    graduation_year?: number;
    skills?: string[];
    availability_when?: string;
    availability_commitment?: string;
    linkedin_url?: string;
    has_resume?: boolean;
  };
};

/** A link target from user data: http(s) only, else null (never rendered). */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined);

/** Read a stored snapshot defensively (it is jsonb). */
export function parseSnapshot(raw: Json): RequesterSnapshot {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, Json>) : {};
  const role = o.role === "investor" ? "investor" : "student";
  const nested = (key: string) => {
    const v = o[key];
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, Json>) : null;
  };
  const inv = nested("investor");
  const stu = nested("student");
  return {
    role,
    name: str(o.name) ?? null,
    verified: o.verified === true,
    approved: o.approved === true,
    investor: inv
      ? {
          investor_type: str(inv.investor_type),
          firm_name: str(inv.firm_name),
          title: str(inv.title),
          stage_focus: strs(inv.stage_focus),
          industry_focus: strs(inv.industry_focus),
          check_size: str(inv.check_size),
          firm_description: str(inv.firm_description),
          linkedin_url: str(inv.linkedin_url),
          firm_website: str(inv.firm_website),
        }
      : undefined,
    student: stu
      ? {
          stanford_affiliation: str(stu.stanford_affiliation),
          headline: str(stu.headline),
          major: str(stu.major),
          graduation_year: typeof stu.graduation_year === "number" ? stu.graduation_year : undefined,
          skills: strs(stu.skills),
          availability_when: str(stu.availability_when),
          availability_commitment: str(stu.availability_commitment),
          linkedin_url: str(stu.linkedin_url),
          has_resume: stu.has_resume === true,
        }
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export type ReportTarget = "startup" | "update" | "intro_request";
export type ReportReason = "spam" | "misleading" | "inappropriate" | "harassment" | "impersonation" | "other";

export const REPORT_NOTE_MAX = 500;

export const REPORT_REASONS: readonly { value: ReportReason; title: string }[] = [
  { value: "spam", title: "Spam" },
  { value: "misleading", title: "Misleading or false" },
  { value: "inappropriate", title: "Inappropriate" },
  { value: "harassment", title: "Harassment" },
  { value: "impersonation", title: "Impersonation" },
  { value: "other", title: "Something else" },
];

export function isReportTarget(value: unknown): value is ReportTarget {
  return value === "startup" || value === "update" || value === "intro_request";
}

export function isReportReason(value: unknown): value is ReportReason {
  return REPORT_REASONS.some((r) => r.value === value);
}

// ---------------------------------------------------------------------------
// Investor notes (private columns on follows)
// ---------------------------------------------------------------------------

export type PipelineStage = "watching" | "reached_out" | "meeting" | "diligence" | "passed" | "invested";

export const FOLLOW_NOTE_MAX = 2000;

export const PIPELINE_STAGES: readonly { value: PipelineStage; label: string }[] = [
  { value: "watching", label: "Watching" },
  { value: "reached_out", label: "Reached out" },
  { value: "meeting", label: "Meeting" },
  { value: "diligence", label: "Diligence" },
  { value: "passed", label: "Passed" },
  { value: "invested", label: "Invested" },
];

export function isPipelineStage(value: unknown): value is PipelineStage {
  return PIPELINE_STAGES.some((s) => s.value === value);
}

export function pipelineStageLabel(value: string | null | undefined): string | null {
  return PIPELINE_STAGES.find((s) => s.value === value)?.label ?? null;
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type NotificationKind =
  | "intro_request"
  | "interest"
  | "intro_accepted"
  | "intro_declined"
  | "startup_updates"
  | "team_joined"
  | "cofounder_match"
  | "role_interest"
  | "application_status";

/** The preference groups (notification_preferences columns `<group>_in_app`, plus `<group>_email` when `email` is true). */
export const NOTIFICATION_GROUPS = [
  {
    key: "intros",
    title: "Intros and applications",
    description: "Requests, answers, event decisions and matches.",
    email: true,
  },
  { key: "updates", title: "Updates from startups you follow", description: "One note a day per startup.", email: true },
  // Team news is in-app only: there's no team_email column.
  { key: "team", title: "Your team", description: "When someone joins your team.", email: false },
] as const;

export type NotificationGroup = (typeof NOTIFICATION_GROUPS)[number]["key"];
