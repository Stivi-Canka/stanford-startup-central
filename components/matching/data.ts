import "server-only";

import { getOwnFounderProfile, getOwnStudentProfile, type Viewer } from "@/lib/auth";
import { matchReason } from "@/lib/matching";
import {
  availabilityCommitmentLabel,
  availabilityWhenLabel,
  cofounderSkillLabel,
  cofounderStatusLabel,
  founderAffiliationLabel,
  studentAffiliationLabel,
} from "@/lib/profiles";
import { isSector, sectorLabel } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Cofounder matching data (Milestone 5), read in the viewer's own session:
// whether they take part, their mutual matches (public.cofounder_matches, the
// only place an email appears), suggestions (public.cofounder_suggestions,
// never emails or links) and how many of their yeses are still unanswered.
// Call only inside <Suspense>.

export type CofounderSide = "student" | "founder";

/**
 * A setting that keeps the viewer out of matching (named as the state needed),
 * with where to change it. `joins`: an opt-in the Join button turns on, so it
 * needs no trip to the profile; `hint` says what turning it on shows.
 */
export type MissingSetting = { id: string; text: string; href: string; linkLabel: string; joins?: true; hint?: string };

export type CofounderEligibility =
  /** `detailsHref`: where to say what you bring and need, while the profile doesn't (it ranks suggestions). */
  | { eligible: true; detailsHref: string | null }
  | { eligible: false; matchesAsStudent?: undefined; missing: MissingSetting[] }
  /** Founder side only: the account already matches as a student (the database checks that side first). */
  | { eligible: false; matchesAsStudent: true };

/** One suggestion, with every label resolved on the server (plain, serializable). */
export type SuggestionCard = {
  userId: string;
  name: string | null;
  side: CofounderSide;
  verified: boolean;
  affiliation: string | null;
  headline: string | null;
  major: string | null;
  skills: string[];
  bring: string[];
  lookingFor: string[];
  industries: string[];
  availability: string | null;
  status: string | null;
  reason: string | null;
};

export type MatchCard = {
  userId: string;
  name: string | null;
  verified: boolean;
  headline: string | null;
  email: string | null;
  matchedAt: string | null;
};

export type CofounderBoardData =
  | { status: "ok"; matches: MatchCard[]; suggestions: SuggestionCard[]; waiting: number }
  | { status: "error" };

/** The profile editor for a role (with ?role= when the account holds several). */
export function profileHref(viewer: Pick<Viewer, "roles">, role: CofounderSide, anchor?: string): string {
  const base = viewer.roles.length > 1 ? `/dashboard/profile?role=${role}` : "/dashboard/profile";
  return anchor ? `${base}#${anchor}` : base;
}

const NOT_VERIFIED: MissingSetting = {
  id: "verified",
  text: "Verified Stanford email",
  href: "/dashboard/account#secondary-email",
  linkLabel: "Verify email",
};

/**
 * Whether the viewer takes part in cofounder matching on this side, and if
 * not, exactly which settings are missing. Mirrors private.cofounder_side():
 * a student needs the student role, visibility "Visible to Stanford-verified
 * founders", Open to cofounding and a Stanford-verified account; a founder
 * needs Looking for a cofounder and a Stanford-verified account. The database
 * checks the student side first, so on the founder side an account that also
 * qualifies as a student gets { matchesAsStudent: true }: its suggestions and
 * matches are the student ones, shown on /dashboard/matches.
 */
export async function cofounderEligibility(viewer: Viewer, side: CofounderSide): Promise<CofounderEligibility> {
  const missing: MissingSetting[] = [];
  let detailsHref: string | null = null;
  if (side === "student") {
    const profile = await getOwnStudentProfile(viewer.id);
    if (!profile || !viewer.roles.includes("student")) {
      return {
        eligible: false,
        missing: [{ id: "profile", text: "Finished student profile", href: "/onboarding?role=student", linkLabel: "Finish profile" }],
      };
    }
    if (profile.visibility !== "verified_founders") {
      missing.push({
        id: "visibility",
        text: "Visible to verified founders",
        href: profileHref(viewer, "student", "visibility"),
        linkLabel: "Update visibility",
        joins: true,
        hint: "Resume and work authorization stay private.",
      });
    }
    if (!profile.open_to_cofounding) {
      missing.push({
        id: "open",
        text: "Open to cofounding",
        href: profileHref(viewer, "student", "cofounder"),
        linkLabel: "Edit profile",
        joins: true,
        hint: "Verified founders and students can be matched with you.",
      });
    }
    if (profile.cofounder_bring.length === 0 || profile.cofounder_looking_for.length === 0) {
      detailsHref = profileHref(viewer, "student", "cofounder");
    }
  } else {
    const [profile, studentProfile] = await Promise.all([
      getOwnFounderProfile(viewer.id),
      viewer.roles.includes("student") ? getOwnStudentProfile(viewer.id) : Promise.resolve(null),
    ]);
    if (
      studentProfile &&
      studentProfile.visibility === "verified_founders" &&
      studentProfile.open_to_cofounding === true &&
      viewer.stanfordVerified
    ) {
      return { eligible: false, matchesAsStudent: true };
    }
    if (!profile || !viewer.roles.includes("founder")) {
      return {
        eligible: false,
        missing: [{ id: "profile", text: "Finished founder profile", href: "/onboarding?role=founder", linkLabel: "Finish profile" }],
      };
    }
    if (!profile.looking_for_cofounder) {
      missing.push({
        id: "looking",
        text: "Looking for a cofounder",
        href: profileHref(viewer, "founder", "founder-cofounder"),
        linkLabel: "Edit profile",
        joins: true,
        hint: "Verified students see your name and your startup's sectors.",
      });
    }
    if (profile.cofounder_needs.length === 0) detailsHref = profileHref(viewer, "founder", "founder-cofounder");
  }
  if (!viewer.stanfordVerified) missing.push(NOT_VERIFIED);
  return missing.length ? { eligible: false, missing } : { eligible: true, detailsHref };
}

const text = (v: string | null | undefined) => v?.trim() || null;
const list = (v: readonly string[] | null | undefined) => (v ?? []).filter((x) => typeof x === "string" && x.trim());

/** Mutual matches, suggestions (up to 20) and the count of unanswered yeses. */
export async function loadCofounderBoard(viewerId: string): Promise<CofounderBoardData> {
  const supabase = await createClient();
  const [matchesRes, suggestionsRes, yesRes] = await Promise.all([
    supabase.rpc("cofounder_matches"),
    supabase.rpc("cofounder_suggestions", { max_results: 20 }),
    supabase
      .from("cofounder_decisions")
      .select("to_user_id")
      .eq("from_user_id", viewerId)
      .eq("decision", "yes")
      .limit(1000),
  ]);
  const failed = matchesRes.error ?? suggestionsRes.error ?? yesRes.error;
  if (failed) {
    console.error("Loading cofounder matching failed:", failed.code, failed.message);
    return { status: "error" };
  }

  // createClient() awaited io(), so reading the clock is fine here (the
  // upcoming summer's label depends on today's date).
  const now = new Date();

  const matches: MatchCard[] = (matchesRes.data ?? []).map((m) => ({
    userId: m.user_id,
    name: text(m.display_name),
    verified: m.stanford_verified === true,
    headline: text(m.headline),
    email: text(m.email),
    matchedAt: m.matched_at ?? null,
  }));
  const matched = new Set(matches.map((m) => m.userId));

  const suggestions: SuggestionCard[] = (suggestionsRes.data ?? []).map((s) => {
    const side: CofounderSide = s.side === "founder" ? "founder" : "student";
    const availability = [availabilityWhenLabel(s.availability_when, now), availabilityCommitmentLabel(s.availability_commitment)]
      .filter(Boolean)
      .join(", ");
    return {
      userId: s.user_id,
      name: text(s.display_name),
      side,
      verified: s.stanford_verified === true,
      affiliation:
        side === "student" ? studentAffiliationLabel(s.stanford_affiliation) : founderAffiliationLabel(s.stanford_affiliation),
      headline: text(s.headline),
      major: text(s.major),
      skills: list(s.skills),
      bring: list(s.bring).map(cofounderSkillLabel),
      lookingFor: list(s.looking_for).map(cofounderSkillLabel),
      industries: list(s.industries).filter(isSector).map(sectorLabel),
      availability: availability || null,
      // Founders always have an idea (their startup); the status reads only for students.
      status: side === "student" ? cofounderStatusLabel(s.cofounder_status) : null,
      reason: matchReason(list(s.complements), list(s.shared_industries).filter(isSector)),
    };
  });

  const waiting = (yesRes.data ?? []).filter((d) => !matched.has(d.to_user_id)).length;
  return { status: "ok", matches, suggestions, waiting };
}
