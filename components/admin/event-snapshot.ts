// An event application's applicant snapshot (event_applications.applicant_snapshot),
// built by the database when the application is sent
// (private.event_applications_prepare), read defensively: it is jsonb. Shared by
// the admin applications list and the CSV export. Pure, no server-only imports.

import type { Json } from "@/lib/supabase/database.types";
import {
  investorCheckSizeLabel,
  investorStageLabel,
  investorTypeLabel,
  studentAffiliationLabel,
  studentExpertiseLabel,
} from "@/lib/profiles";
import { sectorLabel, stageLabel } from "@/lib/startups";

export type EventApplicantSnapshot = {
  name: string | null;
  verified: boolean;
  startup?: {
    slug?: string;
    name?: string;
    one_liner?: string;
    website?: string;
    stage?: string;
    sectors?: string[];
    location?: string;
    team_size?: number;
    founded_year?: number;
    raising?: boolean;
    listed: boolean;
    description?: string;
  };
  student?: {
    stanford_affiliation?: string;
    major?: string;
    graduation_year?: number;
    headline?: string;
    skills?: string[];
    expertise?: string[];
    linkedin_url?: string;
  };
  investor?: {
    investor_type?: string;
    firm_name?: string;
    title?: string;
    stage_focus?: string[];
    industry_focus?: string[];
    check_size?: string;
    linkedin_url?: string;
  };
};

type Obj = Record<string, Json>;
const obj = (v: Json | undefined): Obj | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null);
const str = (v: Json | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const num = (v: Json | undefined) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const strs = (v: Json | undefined) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : undefined;

export function parseEventSnapshot(raw: Json): EventApplicantSnapshot {
  const o = obj(raw) ?? {};
  const s = obj(o.startup);
  const st = obj(o.student);
  const inv = obj(o.investor);
  return {
    name: str(o.name) ?? null,
    verified: o.verified === true,
    startup: s
      ? {
          slug: str(s.slug),
          name: str(s.name),
          one_liner: str(s.one_liner),
          website: str(s.website),
          stage: str(s.stage),
          sectors: strs(s.sectors),
          location: str(s.location),
          team_size: num(s.team_size),
          founded_year: num(s.founded_year),
          raising: typeof s.raising === "boolean" ? s.raising : undefined,
          listed: s.listed === true,
          description: str(s.description),
        }
      : undefined,
    student: st
      ? {
          stanford_affiliation: str(st.stanford_affiliation),
          major: str(st.major),
          graduation_year: num(st.graduation_year),
          headline: str(st.headline),
          skills: strs(st.skills),
          expertise: strs(st.expertise),
          linkedin_url: str(st.linkedin_url),
        }
      : undefined,
    investor: inv
      ? {
          investor_type: str(inv.investor_type),
          firm_name: str(inv.firm_name),
          title: str(inv.title),
          stage_focus: strs(inv.stage_focus),
          industry_focus: strs(inv.industry_focus),
          check_size: str(inv.check_size),
          linkedin_url: str(inv.linkedin_url),
        }
      : undefined,
  };
}

/** The answers object ({question_id: text}), strings only. */
export function parseAnswers(raw: Json): Record<string, string> {
  const o = obj(raw);
  if (!o) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) if (typeof v === "string") out[k] = v;
  return out;
}

/** "Founder", "Student" or "Investor". */
export const appliedAsLabel = (role: string) =>
  role === "founder" ? "Founder" : role === "investor" ? "Investor" : role === "student" ? "Student" : role;

/** The snapshot as label and value rows in reading order (text only; links are marked). */
export function snapshotRows(snap: EventApplicantSnapshot): { label: string; value: string; link?: boolean }[] {
  const rows: { label: string; value: string | null | undefined; link?: boolean }[] = [];
  if (snap.startup) {
    const s = snap.startup;
    rows.push(
      { label: "Startup", value: s.name },
      { label: "Pitch", value: s.one_liner },
      { label: "Website", value: s.website, link: true },
      { label: "Stage", value: s.stage ? stageLabel(s.stage) : null },
      { label: "Sectors", value: s.sectors?.map(sectorLabel).join(", ") },
      { label: "Location", value: s.location },
      { label: "Team", value: s.team_size ? String(s.team_size) : null },
      { label: "Founded", value: s.founded_year ? String(s.founded_year) : null },
      { label: "Raising", value: s.raising === undefined ? null : s.raising ? "Yes" : "No" },
      { label: "Listed", value: s.listed ? "Yes" : "No" },
      { label: "About", value: s.description },
    );
  }
  if (snap.student) {
    const st = snap.student;
    rows.push(
      { label: "Affiliation", value: studentAffiliationLabel(st.stanford_affiliation) },
      { label: "Major", value: st.major },
      { label: "Class of", value: st.graduation_year ? String(st.graduation_year) : null },
      { label: "Headline", value: st.headline },
      { label: "Skills", value: st.skills?.join(", ") },
      { label: "Expertise", value: st.expertise?.map(studentExpertiseLabel).join(", ") },
      { label: "LinkedIn", value: st.linkedin_url, link: true },
    );
  }
  if (snap.investor) {
    const inv = snap.investor;
    rows.push(
      { label: "Investor", value: investorTypeLabel(inv.investor_type) },
      { label: "Firm", value: [inv.title, inv.firm_name].filter(Boolean).join(", ") },
      { label: "Stages", value: inv.stage_focus?.map(investorStageLabel).join(", ") },
      { label: "Focus", value: inv.industry_focus?.map(sectorLabel).join(", ") },
      { label: "Checks", value: investorCheckSizeLabel(inv.check_size) },
      { label: "LinkedIn", value: inv.linkedin_url, link: true },
    );
  }
  return rows.flatMap((r) => (r.value ? [{ label: r.label, value: r.value, link: r.link }] : []));
}
