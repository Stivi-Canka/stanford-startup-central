import "server-only";

import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Server reads for the Applications section of the founder's Inbox (call inside
// <Suspense>). RLS scopes rows to the viewer's team. The applicant's summary is
// the snapshot the database took when they applied (role_applications_prepare),
// so it can't be forged, and holds LinkedIn and work authorization only when
// they chose to share them. Their email comes from application_contacts() and
// only once the application is marked contacted.

/** The applicant as the team sees them. */
export type ApplicantSnapshot = {
  name: string | null;
  verified: boolean;
  stanfordAffiliation?: string;
  headline?: string;
  major?: string;
  graduationYear?: number;
  skills?: string[];
  expertise?: string[];
  availabilityWhen?: string;
  availabilityCommitment?: string;
  workLocation?: string;
  linkedinUrl?: string;
  workAuthorization?: string;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined);

/** Read a stored applicant snapshot defensively (it is jsonb). */
export function parseApplicantSnapshot(raw: Json): ApplicantSnapshot {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, Json>) : {};
  const s = o.student && typeof o.student === "object" && !Array.isArray(o.student) ? (o.student as Record<string, Json>) : {};
  return {
    name: str(o.name) ?? null,
    verified: o.verified === true,
    stanfordAffiliation: str(s.stanford_affiliation),
    headline: str(s.headline),
    major: str(s.major),
    graduationYear: typeof s.graduation_year === "number" ? s.graduation_year : undefined,
    skills: strs(s.skills),
    expertise: strs(s.expertise),
    availabilityWhen: str(s.availability_when),
    availabilityCommitment: str(s.availability_commitment),
    workLocation: str(s.work_location),
    linkedinUrl: str(s.linkedin_url),
    workAuthorization: str(s.work_authorization),
  };
}

export type InboxApplication = {
  id: string;
  roleId: string;
  roleTitle: string;
  note: string | null;
  shareResume: boolean;
  shareWorkAuthorization: boolean;
  shareLinkedin: boolean;
  status: string;
  statusChangedAt: string | null;
  createdAt: string;
  applicant: ApplicantSnapshot;
  /** The applicant's email, once contacted (application_contacts). */
  applicantEmail: string | null;
};

export type ApplicationsData = { status: "ok"; applications: InboxApplication[] } | { status: "error" };

const APPLICATIONS_LIMIT = 200;

/** Applications to the team's startup, newest first, with the email on contacted ones. */
export async function loadApplications(startupId: string): Promise<ApplicationsData> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("role_applications")
    .select(
      "id, role_id, role_title, note, share_resume, share_work_authorization, share_linkedin, applicant_snapshot, status, status_changed_at, created_at",
    )
    .eq("startup_id", startupId)
    .order("created_at", { ascending: false })
    .limit(APPLICATIONS_LIMIT);
  if (error) {
    console.error("Loading applications failed:", error.code, error.message);
    return { status: "error" };
  }
  const applications = await Promise.all(
    (data ?? []).map(async (a): Promise<InboxApplication> => {
      let applicantEmail: string | null = null;
      if (a.status === "contacted") {
        const { data: rows, error: contactError } = await supabase.rpc("application_contacts", {
          target_application_id: a.id,
        });
        if (contactError) console.error("application_contacts failed:", contactError.code, contactError.message);
        applicantEmail = rows?.[0]?.applicant_email ?? null;
      }
      return {
        id: a.id,
        roleId: a.role_id,
        roleTitle: a.role_title.trim() || "A role",
        note: a.note,
        shareResume: a.share_resume,
        shareWorkAuthorization: a.share_work_authorization,
        shareLinkedin: a.share_linkedin,
        status: a.status,
        statusChangedAt: a.status_changed_at,
        createdAt: a.created_at,
        applicant: parseApplicantSnapshot(a.applicant_snapshot),
        applicantEmail,
      };
    }),
  );
  return { status: "ok", applications };
}
