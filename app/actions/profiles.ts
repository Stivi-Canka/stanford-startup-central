"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, signInPath } from "@/lib/auth";
import {
  DISPLAY_NAME_MAX,
  FIRM_DESCRIPTION_MAX,
  FIRM_NAME_MAX,
  HEADLINE_MAX,
  MAJOR_MAX,
  TITLE_MAX,
  cleanMultiLine,
  cleanSingleLine,
  codePointLength,
  githubUrlProblem,
  hasControlCharacters,
  httpsUrlProblem,
  isAvailabilityCommitment,
  isAvailabilityWhen,
  isCofounderSkill,
  isCofounderStatus,
  isFounderAffiliation,
  isFounderRole,
  isInvestorAffiliation,
  isInvestorCheckSize,
  isInvestorGeography,
  isInvestorStage,
  isInvestorType,
  isStudentAffiliation,
  isStudentConnection,
  isStudentExpertise,
  isStudentOpportunity,
  isStudentVisibility,
  isWorkAuthorization,
  isWorkLocation,
  linkedInUrlProblem,
  normalizeGitHubUrl,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  normalizeRoles,
  normalizeSkills,
  skillsProblem,
  validateGraduationYear,
  type Role,
} from "@/lib/profiles";
import { isSector } from "@/lib/startups";
import type { TablesInsert, TablesUpdate } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Server Actions for role-specific profiles (`student_profiles`,
// `founder_profiles`, `investor_profiles`) and onboarding flows.
//
// Security rules (CLAUDE.md):
// - Every action checks the session via `getViewer()` (verified JWT).
// - Every write targets ONLY the viewer's own `user_id` (RLS is the final guard).
// - Every field, URL (normalized to https://), skill tag, and multi-select
//   allowlist is validated on the server.
// - Never authorizes on `profiles.role` or `user_metadata`.

export type ProfileSavedValues = {
  display_name?: string;
  stanford_affiliation?: string;
  major?: string;
  headline?: string;
  graduation_year?: string;
  founder_role?: string;
  looking_for_cofounder?: boolean;
  cofounder_needs?: string[];
  investor_type?: string;
  firm_name?: string;
  title?: string;
  firm_description?: string;
  stage_focus?: string[];
  check_size?: string;
  geography?: string[];
  currently_investing?: boolean;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  website_url?: string;
  firm_website?: string;
  availability_when?: string;
  availability_commitment?: string;
  work_location?: string;
  work_authorization?: string;
  skills?: string[];
  open_to_cofounding?: boolean;
  cofounder_status?: string;
  cofounder_bring?: string[];
  cofounder_looking_for?: string[];
  visibility?: string;
  opportunities?: string[];
  preferred_industries?: string[];
  expertise?: string[];
  connections?: string[];
  industry_focus?: string[];
};

export type ProfileActionState = {
  status: "idle" | "ok" | "error";
  message?: string;
  /** Field-level validation errors keyed by input name. */
  errors?: Record<string, string>;
  /** Exact normalized values saved on the server so forms stay in sync. */
  values?: ProfileSavedValues;
};

const SIGNED_OUT: ProfileActionState = {
  status: "error",
  message: "Your session has ended. Sign in again, then retry.",
};
const FIX_FIELDS = "Some fields need a fix. Check the messages next to them.";

function readSingle(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? cleanSingleLine(raw) : "";
}

function readMultiLine(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? cleanMultiLine(raw) : "";
}

function readStringArray(formData: FormData, key: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of formData.getAll(key)) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function readBoolean(formData: FormData, key: string, defaultValue = false): boolean {
  const raw = formData.get(key);
  if (raw === "true" || raw === "1" || raw === "yes" || raw === "on") return true;
  if (raw === "false" || raw === "0" || raw === "no") return false;
  return defaultValue;
}

/**
 * Ensure `public.profiles` has a row for `userId`, optionally updating
 * `display_name` and ensuring `activateRole` is present in `roles` (and active).
 */
async function ensureProfileRow(
  userId: string,
  displayName?: string | null,
  activateRole?: Role,
  existingRoles?: readonly Role[],
) {
  const supabase = await createClient();
  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("id, roles")
    .eq("id", userId)
    .maybeSingle();
  if (selectError) return selectError;

  const currentRoles = normalizeRoles(existing?.roles ?? existingRoles ?? []);
  const nextRoles = activateRole ? normalizeRoles([...currentRoles, activateRole]) : undefined;

  if (!existing) {
    const { error: insertError } = await supabase.from("profiles").insert({
      id: userId,
      ...(activateRole ? { role: activateRole, roles: nextRoles } : {}),
    });
    if (insertError && insertError.code !== "23505") return insertError;
  }

  const patch: TablesUpdate<"profiles"> = {};
  if (displayName !== undefined) patch.display_name = displayName;
  if (activateRole) {
    patch.role = activateRole;
    patch.roles = nextRoles;
  }

  if (Object.keys(patch).length > 0) {
    const { data: updated, error: updateError } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", userId)
      .select("id");
    if (updateError) return updateError;
    if (!updated || updated.length === 0) {
      return { code: "PGRST000", message: "No profile row updated" };
    }
  }
  return null;
}

function validateOptionalDisplayName(
  formData: FormData,
  required: boolean,
  errors: Record<string, string>,
): string | null | undefined {
  if (!formData.has("display_name")) {
    if (required) errors.display_name = "Enter your name.";
    return undefined;
  }
  const value = readSingle(formData, "display_name");
  if (!value) {
    if (required) errors.display_name = "Enter your name.";
    return null;
  }
  if (codePointLength(value) > DISPLAY_NAME_MAX) {
    errors.display_name = `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
  } else if (hasControlCharacters(value)) {
    errors.display_name = "Remove hidden control characters from your name.";
  }
  return value;
}

function validateOptionalLinkedIn(raw: string, field: string, errors: Record<string, string>): string | null {
  const normalized = normalizeLinkedInUrl(raw);
  if (!normalized) return null;
  const problem = linkedInUrlProblem(raw);
  if (problem) errors[field] = problem;
  return normalized;
}

function validateOptionalGitHub(raw: string, field: string, errors: Record<string, string>): string | null {
  const normalized = normalizeGitHubUrl(raw);
  if (!normalized) return null;
  const problem = githubUrlProblem(raw);
  if (problem) errors[field] = problem;
  return normalized;
}

function validateOptionalHttpsUrl(raw: string, field: string, errors: Record<string, string>): string | null {
  const normalized = normalizeHttpsUrl(raw);
  if (!normalized) return null;
  const problem = httpsUrlProblem(raw);
  if (problem) errors[field] = problem;
  return normalized;
}

function isCompleting(formData: FormData): boolean {
  const flag = formData.get("complete");
  return flag === "1" || flag === "true";
}

// ---------------------------------------------------------------------------
// Student profile & onboarding
// ---------------------------------------------------------------------------

async function handleStudentSave(formData: FormData, mode: "profile" | "onboarding"): Promise<ProfileActionState> {
  const viewer = await getViewer();
  if (!viewer) {
    if (mode === "onboarding") redirect(signInPath("/onboarding?role=student"));
    return SIGNED_OUT;
  }

  const errors: Record<string, string> = {};
  const displayName = validateOptionalDisplayName(formData, false, errors);

  const affiliation = readSingle(formData, "stanford_affiliation");
  if (!isStudentAffiliation(affiliation)) {
    errors.stanford_affiliation = "Choose your Stanford affiliation.";
  }

  const includeAll = mode === "profile";

  const hasHeadline = includeAll || formData.has("headline");
  const headline = hasHeadline ? readSingle(formData, "headline") : undefined;
  if (headline) {
    if (codePointLength(headline) > HEADLINE_MAX) {
      errors.headline = `Keep your headline to ${HEADLINE_MAX} characters or fewer.`;
    } else if (hasControlCharacters(headline)) {
      errors.headline = "Remove hidden control characters from your headline.";
    }
  }

  const hasMajor = includeAll || formData.has("major");
  const major = hasMajor ? readSingle(formData, "major") : undefined;
  if (major) {
    if (codePointLength(major) > MAJOR_MAX) {
      errors.major = `Keep your major to ${MAJOR_MAX} characters or fewer.`;
    } else if (hasControlCharacters(major)) {
      errors.major = "Remove hidden control characters from your major.";
    }
  }

  const hasGradYear = includeAll || formData.has("graduation_year");
  const gradYearCheck = hasGradYear ? validateGraduationYear(readSingle(formData, "graduation_year")) : null;
  if (gradYearCheck?.error) {
    errors.graduation_year = gradYearCheck.error;
  }

  const hasLinkedin = includeAll || formData.has("linkedin_url");
  const linkedin = hasLinkedin ? validateOptionalLinkedIn(readSingle(formData, "linkedin_url"), "linkedin_url", errors) : undefined;

  const hasGithub = includeAll || formData.has("github_url");
  const github = hasGithub ? validateOptionalGitHub(readSingle(formData, "github_url"), "github_url", errors) : undefined;

  const hasPortfolio = includeAll || formData.has("portfolio_url");
  const portfolio = hasPortfolio ? validateOptionalHttpsUrl(readSingle(formData, "portfolio_url"), "portfolio_url", errors) : undefined;

  const hasAvailabilityWhen = includeAll || formData.has("availability_when");
  const availabilityWhen = hasAvailabilityWhen ? readSingle(formData, "availability_when") : undefined;
  if (availabilityWhen && !isAvailabilityWhen(availabilityWhen)) {
    errors.availability_when = "Choose an availability timing from the list.";
  }

  const hasAvailabilityCommitment = includeAll || formData.has("availability_commitment");
  const availabilityCommitment = hasAvailabilityCommitment ? readSingle(formData, "availability_commitment") : undefined;
  if (availabilityCommitment && !isAvailabilityCommitment(availabilityCommitment)) {
    errors.availability_commitment = "Choose a commitment level from the list.";
  }

  const hasWorkLocation = includeAll || formData.has("work_location");
  const workLocation = hasWorkLocation ? readSingle(formData, "work_location") : undefined;
  if (workLocation && !isWorkLocation(workLocation)) {
    errors.work_location = "Choose a work location preference from the list.";
  }

  const hasWorkAuth = includeAll || formData.has("work_authorization");
  const workAuth = hasWorkAuth ? readSingle(formData, "work_authorization") : undefined;
  if (workAuth && !isWorkAuthorization(workAuth)) {
    errors.work_authorization = "Choose a work authorization option from the list.";
  }

  const hasSkills = includeAll || formData.has("skills") || formData.has("skills_present");
  const skills = hasSkills ? normalizeSkills(readStringArray(formData, "skills")) : undefined;
  if (skills) {
    const skillErr = skillsProblem(skills);
    if (skillErr) errors.skills = skillErr;
  }

  const hasOpportunities = includeAll || formData.has("opportunities") || formData.has("opportunities_present");
  const opportunities = hasOpportunities ? readStringArray(formData, "opportunities") : undefined;
  if (opportunities && opportunities.some((v) => !isStudentOpportunity(v))) {
    errors.opportunities = "Choose opportunities from the list.";
  }

  const hasIndustries = includeAll || formData.has("preferred_industries") || formData.has("preferred_industries_present");
  const preferredIndustries = hasIndustries ? readStringArray(formData, "preferred_industries") : undefined;
  if (preferredIndustries && preferredIndustries.some((v) => !isSector(v))) {
    errors.preferred_industries = "Choose preferred industries from the list.";
  }

  const hasExpertise = includeAll || formData.has("expertise") || formData.has("expertise_present");
  const expertise = hasExpertise ? readStringArray(formData, "expertise") : undefined;
  if (expertise && expertise.some((v) => !isStudentExpertise(v))) {
    errors.expertise = "Choose areas of expertise from the list.";
  }

  const hasConnections = includeAll || formData.has("connections") || formData.has("connections_present");
  const connections = hasConnections ? readStringArray(formData, "connections") : undefined;
  if (connections && connections.some((v) => !isStudentConnection(v))) {
    errors.connections = "Choose available connection options from the list.";
  }

  const hasCofounder = includeAll || formData.has("open_to_cofounding") || formData.has("cofounder_present");
  const openToCofounding = hasCofounder ? readBoolean(formData, "open_to_cofounding", false) : undefined;
  const rawCofounderStatus = hasCofounder ? readSingle(formData, "cofounder_status") : undefined;
  const cofounderStatus = hasCofounder
    ? openToCofounding && rawCofounderStatus
      ? rawCofounderStatus
      : null
    : undefined;
  if (cofounderStatus && !isCofounderStatus(cofounderStatus)) {
    errors.cofounder_status = "Choose your cofounder status from the list.";
  }

  const rawCofounderBring = hasCofounder ? readStringArray(formData, "cofounder_bring") : undefined;
  const cofounderBring = hasCofounder ? (openToCofounding ? (rawCofounderBring ?? []) : []) : undefined;
  if (cofounderBring && cofounderBring.some((v) => !isCofounderSkill(v))) {
    errors.cofounder_bring = "Choose skills you bring from the list.";
  }

  const rawCofounderLookingFor = hasCofounder ? readStringArray(formData, "cofounder_looking_for") : undefined;
  const cofounderLookingFor = hasCofounder ? (openToCofounding ? (rawCofounderLookingFor ?? []) : []) : undefined;
  if (cofounderLookingFor && cofounderLookingFor.some((v) => !isCofounderSkill(v))) {
    errors.cofounder_looking_for = "Choose what you're looking for from the list.";
  }

  const hasVisibility = includeAll || formData.has("visibility");
  const visibility = hasVisibility ? (readSingle(formData, "visibility") || "private") : undefined;
  if (visibility !== undefined && !isStudentVisibility(visibility)) {
    errors.visibility = "Choose Private or Visible to Stanford-Verified Founders.";
  }

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: FIX_FIELDS, errors };
  }

  const profileErr = await ensureProfileRow(
    viewer.id,
    displayName,
    mode === "onboarding" ? "student" : undefined,
    viewer.roles,
  );
  if (profileErr) {
    console.error("saveStudentProfile: updating profiles failed:", profileErr.code, profileErr.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  const supabase = await createClient();
  const { data: existing, error: loadError } = await supabase
    .from("student_profiles")
    .select("user_id")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (loadError) {
    console.error("saveStudentProfile: loading failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  if (existing) {
    const patch: TablesUpdate<"student_profiles"> = {
      stanford_affiliation: affiliation,
      ...(hasHeadline ? { headline: headline || null } : {}),
      ...(hasMajor ? { major: major || null } : {}),
      ...(hasGradYear ? { graduation_year: gradYearCheck?.value ?? null } : {}),
      ...(hasLinkedin ? { linkedin_url: linkedin ?? null } : {}),
      ...(hasGithub ? { github_url: github ?? null } : {}),
      ...(hasPortfolio ? { portfolio_url: portfolio ?? null } : {}),
      ...(hasAvailabilityWhen ? { availability_when: availabilityWhen || null } : {}),
      ...(hasAvailabilityCommitment ? { availability_commitment: availabilityCommitment || null } : {}),
      ...(hasWorkLocation ? { work_location: workLocation || null } : {}),
      ...(hasWorkAuth ? { work_authorization: workAuth || null } : {}),
      ...(hasSkills ? { skills: skills ?? [] } : {}),
      ...(hasOpportunities ? { opportunities } : {}),
      ...(hasIndustries ? { preferred_industries: preferredIndustries } : {}),
      ...(hasExpertise ? { expertise } : {}),
      ...(hasConnections ? { connections } : {}),
      ...(hasCofounder
        ? {
            open_to_cofounding: Boolean(openToCofounding),
            cofounder_status: cofounderStatus ?? null,
            cofounder_bring: cofounderBring ?? [],
            cofounder_looking_for: cofounderLookingFor ?? [],
          }
        : {}),
      ...(hasVisibility && visibility ? { visibility } : {}),
    };
    const { data: updated, error: updateError } = await supabase
      .from("student_profiles")
      .update(patch)
      .eq("user_id", viewer.id)
      .select("user_id");
    if (updateError || !updated || updated.length === 0) {
      console.error("saveStudentProfile: update failed:", updateError?.code, updateError?.message);
      return { status: "error", message: "Couldn't save your profile. Please try again." };
    }
  } else {
    const row: TablesInsert<"student_profiles"> = {
      user_id: viewer.id,
      stanford_affiliation: affiliation,
      headline: headline || null,
      major: major || null,
      graduation_year: gradYearCheck?.value ?? null,
      linkedin_url: linkedin ?? null,
      github_url: github ?? null,
      portfolio_url: portfolio ?? null,
      availability_when: availabilityWhen || null,
      availability_commitment: availabilityCommitment || null,
      work_location: workLocation || null,
      work_authorization: workAuth || null,
      skills: skills ?? [],
      opportunities: opportunities ?? [],
      preferred_industries: preferredIndustries ?? [],
      expertise: expertise ?? [],
      connections: connections ?? [],
      open_to_cofounding: Boolean(openToCofounding),
      cofounder_status: cofounderStatus ?? null,
      cofounder_bring: cofounderBring ?? [],
      cofounder_looking_for: cofounderLookingFor ?? [],
      visibility: visibility ?? "private",
    };
    const { data: inserted, error: insertError } = await supabase
      .from("student_profiles")
      .insert(row)
      .select("user_id");
    if (insertError || !inserted || inserted.length === 0) {
      console.error("saveStudentProfile: insert failed:", insertError?.code, insertError?.message);
      return { status: "error", message: "Couldn't save your profile. Please try again." };
    }
  }

  if (mode === "onboarding" && isCompleting(formData)) {
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  revalidatePath("/", "layout");
  if (mode === "onboarding") revalidatePath("/onboarding");

  const values: ProfileSavedValues = {
    ...(displayName !== undefined ? { display_name: displayName ?? "" } : {}),
    stanford_affiliation: affiliation,
    ...(hasHeadline ? { headline: headline ?? "" } : {}),
    ...(hasMajor ? { major: major ?? "" } : {}),
    ...(hasGradYear ? { graduation_year: gradYearCheck?.value != null ? String(gradYearCheck.value) : "" } : {}),
    ...(hasLinkedin ? { linkedin_url: linkedin ?? "" } : {}),
    ...(hasGithub ? { github_url: github ?? "" } : {}),
    ...(hasPortfolio ? { portfolio_url: portfolio ?? "" } : {}),
    ...(hasAvailabilityWhen ? { availability_when: availabilityWhen ?? "" } : {}),
    ...(hasAvailabilityCommitment ? { availability_commitment: availabilityCommitment ?? "" } : {}),
    ...(hasWorkLocation ? { work_location: workLocation ?? "" } : {}),
    ...(hasWorkAuth ? { work_authorization: workAuth ?? "" } : {}),
    ...(hasSkills ? { skills: skills ?? [] } : {}),
    ...(hasOpportunities ? { opportunities: opportunities ?? [] } : {}),
    ...(hasIndustries ? { preferred_industries: preferredIndustries ?? [] } : {}),
    ...(hasExpertise ? { expertise: expertise ?? [] } : {}),
    ...(hasConnections ? { connections: connections ?? [] } : {}),
    ...(hasCofounder
      ? {
          open_to_cofounding: Boolean(openToCofounding),
          cofounder_status: cofounderStatus ?? "",
          cofounder_bring: cofounderBring ?? [],
          cofounder_looking_for: cofounderLookingFor ?? [],
        }
      : {}),
    ...(hasVisibility && visibility ? { visibility } : {}),
  };

  return { status: "ok", message: mode === "onboarding" ? "Saved." : "Profile saved.", values };
}

/** Save the signed-in student's profile on `/dashboard/profile`. */
export async function saveStudentProfile(_prev: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  return handleStudentSave(formData, "profile");
}

/** Save a student onboarding step (pass `complete="1"` on the final step to redirect to `/dashboard`). */
export async function saveStudentOnboarding(_prev: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  return handleStudentSave(formData, "onboarding");
}

// ---------------------------------------------------------------------------
// Founder personal profile & onboarding
// ---------------------------------------------------------------------------

async function handleFounderSave(formData: FormData, mode: "profile" | "onboarding"): Promise<ProfileActionState> {
  const viewer = await getViewer();
  if (!viewer) {
    if (mode === "onboarding") redirect(signInPath("/onboarding?role=founder"));
    return SIGNED_OUT;
  }

  const errors: Record<string, string> = {};
  const displayName = validateOptionalDisplayName(formData, false, errors);

  const affiliation = readSingle(formData, "stanford_affiliation");
  if (!isFounderAffiliation(affiliation)) {
    errors.stanford_affiliation = "Choose your Stanford affiliation.";
  }

  const currentRole = readSingle(formData, "founder_role");
  if (!isFounderRole(currentRole)) {
    errors.founder_role = "Choose your current role.";
  }

  const includeAll = mode === "profile";
  const hasLinkedin = includeAll || formData.has("linkedin_url");
  const linkedin = hasLinkedin ? validateOptionalLinkedIn(readSingle(formData, "linkedin_url"), "linkedin_url", errors) : undefined;

  const hasWebsite = includeAll || formData.has("website_url");
  const website = hasWebsite ? validateOptionalHttpsUrl(readSingle(formData, "website_url"), "website_url", errors) : undefined;

  const hasCofounder = includeAll || formData.has("looking_for_cofounder") || formData.has("cofounder_present");
  const lookingForCofounder = hasCofounder ? readBoolean(formData, "looking_for_cofounder", false) : undefined;
  const rawCofounderNeeds = hasCofounder ? readStringArray(formData, "cofounder_needs") : undefined;
  const cofounderNeeds = hasCofounder ? (lookingForCofounder ? (rawCofounderNeeds ?? []) : []) : undefined;
  if (cofounderNeeds && cofounderNeeds.some((v) => !isCofounderSkill(v))) {
    errors.cofounder_needs = "Choose cofounder skills from the list.";
  }

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: FIX_FIELDS, errors };
  }

  const profileErr = await ensureProfileRow(
    viewer.id,
    displayName,
    mode === "onboarding" ? "founder" : undefined,
    viewer.roles,
  );
  if (profileErr) {
    console.error("saveFounderProfile: updating profiles failed:", profileErr.code, profileErr.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  const supabase = await createClient();
  const { data: existing, error: loadError } = await supabase
    .from("founder_profiles")
    .select("user_id")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (loadError) {
    console.error("saveFounderProfile: loading failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  if (existing) {
    const patch: TablesUpdate<"founder_profiles"> = {
      stanford_affiliation: affiliation,
      founder_role: currentRole,
      ...(hasLinkedin ? { linkedin_url: linkedin ?? null } : {}),
      ...(hasWebsite ? { website_url: website ?? null } : {}),
      ...(hasCofounder
        ? {
            looking_for_cofounder: Boolean(lookingForCofounder),
            cofounder_needs: cofounderNeeds ?? [],
          }
        : {}),
    };
    const { data: updated, error: updateError } = await supabase
      .from("founder_profiles")
      .update(patch)
      .eq("user_id", viewer.id)
      .select("user_id");
    if (updateError || !updated || updated.length === 0) {
      console.error("saveFounderProfile: update failed:", updateError?.code, updateError?.message);
      return { status: "error", message: "Couldn't save your profile. Please try again." };
    }
  } else {
    const row: TablesInsert<"founder_profiles"> = {
      user_id: viewer.id,
      stanford_affiliation: affiliation,
      founder_role: currentRole,
      linkedin_url: linkedin ?? null,
      website_url: website ?? null,
      looking_for_cofounder: Boolean(lookingForCofounder),
      cofounder_needs: cofounderNeeds ?? [],
    };
    const { data: inserted, error: insertError } = await supabase
      .from("founder_profiles")
      .insert(row)
      .select("user_id");
    if (insertError || !inserted || inserted.length === 0) {
      console.error("saveFounderProfile: insert failed:", insertError?.code, insertError?.message);
      return { status: "error", message: "Couldn't save your profile. Please try again." };
    }
  }

  if (mode === "onboarding" && isCompleting(formData)) {
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  revalidatePath("/", "layout");
  if (mode === "onboarding") revalidatePath("/onboarding");

  const values: ProfileSavedValues = {
    ...(displayName !== undefined ? { display_name: displayName ?? "" } : {}),
    stanford_affiliation: affiliation,
    founder_role: currentRole,
    ...(hasLinkedin ? { linkedin_url: linkedin ?? "" } : {}),
    ...(hasWebsite ? { website_url: website ?? "" } : {}),
    ...(hasCofounder
      ? {
          looking_for_cofounder: Boolean(lookingForCofounder),
          cofounder_needs: cofounderNeeds ?? [],
        }
      : {}),
  };

  return { status: "ok", message: mode === "onboarding" ? "Saved." : "Profile saved.", values };
}

/** Save the signed-in founder's personal profile on `/dashboard/profile`. */
export async function saveFounderProfile(_prev: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  return handleFounderSave(formData, "profile");
}

/** Save a founder onboarding step (pass `complete="1"` on the final step to redirect to `/dashboard`). */
export async function saveFounderOnboarding(_prev: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  return handleFounderSave(formData, "onboarding");
}

// ---------------------------------------------------------------------------
// Investor profile & onboarding
// ---------------------------------------------------------------------------

async function handleInvestorSave(formData: FormData, mode: "profile" | "onboarding"): Promise<ProfileActionState> {
  const viewer = await getViewer();
  if (!viewer) {
    if (mode === "onboarding") redirect(signInPath("/onboarding?role=investor"));
    return SIGNED_OUT;
  }

  const errors: Record<string, string> = {};
  const displayName = validateOptionalDisplayName(formData, false, errors);

  const investorType = readSingle(formData, "investor_type");
  if (!isInvestorType(investorType)) {
    errors.investor_type = "Choose your investor type.";
  }

  const includeAll = mode === "profile";

  const hasFirmName = includeAll || formData.has("firm_name");
  const firmName = hasFirmName ? readSingle(formData, "firm_name") : undefined;
  if (firmName) {
    if (codePointLength(firmName) > FIRM_NAME_MAX) {
      errors.firm_name = `Keep the firm name to ${FIRM_NAME_MAX} characters or fewer.`;
    } else if (hasControlCharacters(firmName)) {
      errors.firm_name = "Remove hidden control characters from the firm name.";
    }
  }

  const hasTitle = includeAll || formData.has("title");
  const title = hasTitle ? readSingle(formData, "title") : undefined;
  if (title) {
    if (codePointLength(title) > TITLE_MAX) {
      errors.title = `Keep your position to ${TITLE_MAX} characters or fewer.`;
    } else if (hasControlCharacters(title)) {
      errors.title = "Remove hidden control characters from your position.";
    }
  }

  const hasAffiliation = includeAll || formData.has("stanford_affiliation");
  const affiliation = hasAffiliation ? readSingle(formData, "stanford_affiliation") : undefined;
  if (affiliation && !isInvestorAffiliation(affiliation)) {
    errors.stanford_affiliation = "Choose a Stanford affiliation from the list.";
  }

  const hasStages = includeAll || formData.has("stage_focus") || formData.has("stage_focus_present");
  const stageFocus = hasStages ? readStringArray(formData, "stage_focus") : undefined;
  if (stageFocus && stageFocus.some((v) => !isInvestorStage(v))) {
    errors.stage_focus = "Choose stages from the list.";
  }

  const hasCheckSize = includeAll || formData.has("check_size");
  const checkSize = hasCheckSize ? readSingle(formData, "check_size") : undefined;
  if (checkSize && !isInvestorCheckSize(checkSize)) {
    errors.check_size = "Choose a check size from the list.";
  }

  const hasGeography = includeAll || formData.has("geography") || formData.has("geography_present");
  const geography = hasGeography ? readStringArray(formData, "geography") : undefined;
  if (geography && geography.some((v) => !isInvestorGeography(v))) {
    errors.geography = "Choose geographies from the list.";
  }

  const hasCurrentlyInvesting = includeAll || formData.has("currently_investing");
  const currentlyInvesting = hasCurrentlyInvesting ? readBoolean(formData, "currently_investing", true) : undefined;

  const hasIndustries = includeAll || formData.has("industry_focus") || formData.has("industry_focus_present");
  const industryFocus = hasIndustries ? readStringArray(formData, "industry_focus") : undefined;
  if (industryFocus && industryFocus.some((v) => !isSector(v))) {
    errors.industry_focus = "Choose industries from the list.";
  }

  const hasFirmDescription = includeAll || formData.has("firm_description");
  const firmDescription = hasFirmDescription ? readMultiLine(formData, "firm_description") : undefined;
  if (firmDescription) {
    if (codePointLength(firmDescription) > FIRM_DESCRIPTION_MAX) {
      errors.firm_description = `Keep the description to ${FIRM_DESCRIPTION_MAX.toLocaleString("en-US")} characters or fewer.`;
    } else if (hasControlCharacters(firmDescription, true)) {
      errors.firm_description = "Remove hidden control characters from the description.";
    }
  }

  const hasLinkedin = includeAll || formData.has("linkedin_url");
  const linkedin = hasLinkedin ? validateOptionalLinkedIn(readSingle(formData, "linkedin_url"), "linkedin_url", errors) : undefined;

  const hasFirmWebsite = includeAll || formData.has("firm_website");
  const firmWebsite = hasFirmWebsite ? validateOptionalHttpsUrl(readSingle(formData, "firm_website"), "firm_website", errors) : undefined;

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: FIX_FIELDS, errors };
  }

  const profileErr = await ensureProfileRow(
    viewer.id,
    displayName,
    mode === "onboarding" ? "investor" : undefined,
    viewer.roles,
  );
  if (profileErr) {
    console.error("saveInvestorProfile: updating profiles failed:", profileErr.code, profileErr.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  const supabase = await createClient();
  const { data: existing, error: loadError } = await supabase
    .from("investor_profiles")
    .select("user_id")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (loadError) {
    console.error("saveInvestorProfile: loading failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  if (existing) {
    const patch: TablesUpdate<"investor_profiles"> = {
      investor_type: investorType,
      ...(hasFirmName ? { firm_name: firmName || null } : {}),
      ...(hasTitle ? { title: title || null } : {}),
      ...(hasAffiliation ? { stanford_affiliation: affiliation || null } : {}),
      ...(hasStages ? { stage_focus: stageFocus } : {}),
      ...(hasCheckSize ? { check_size: checkSize || null } : {}),
      ...(hasGeography ? { geography } : {}),
      ...(hasCurrentlyInvesting ? { currently_investing: Boolean(currentlyInvesting) } : {}),
      ...(hasIndustries ? { industry_focus: industryFocus } : {}),
      ...(hasFirmDescription ? { firm_description: firmDescription || null } : {}),
      ...(hasLinkedin ? { linkedin_url: linkedin ?? null } : {}),
      ...(hasFirmWebsite ? { firm_website: firmWebsite ?? null } : {}),
    };
    const { data: updated, error: updateError } = await supabase
      .from("investor_profiles")
      .update(patch)
      .eq("user_id", viewer.id)
      .select("user_id");
    if (updateError || !updated || updated.length === 0) {
      console.error("saveInvestorProfile: update failed:", updateError?.code, updateError?.message);
      return { status: "error", message: "Couldn't save your profile. Please try again." };
    }
  } else {
    const row: TablesInsert<"investor_profiles"> = {
      user_id: viewer.id,
      investor_type: investorType,
      firm_name: firmName || null,
      title: title || null,
      stanford_affiliation: affiliation || null,
      stage_focus: stageFocus ?? [],
      check_size: checkSize || null,
      geography: geography ?? [],
      currently_investing: currentlyInvesting ?? true,
      industry_focus: industryFocus ?? [],
      firm_description: firmDescription || null,
      linkedin_url: linkedin ?? null,
      firm_website: firmWebsite ?? null,
    };
    const { data: inserted, error: insertError } = await supabase
      .from("investor_profiles")
      .insert(row)
      .select("user_id");
    if (insertError || !inserted || inserted.length === 0) {
      console.error("saveInvestorProfile: insert failed:", insertError?.code, insertError?.message);
      return { status: "error", message: "Couldn't save your profile. Please try again." };
    }
  }

  if (mode === "onboarding" && isCompleting(formData)) {
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  revalidatePath("/", "layout");
  if (mode === "onboarding") revalidatePath("/onboarding");

  const values: ProfileSavedValues = {
    ...(displayName !== undefined ? { display_name: displayName ?? "" } : {}),
    investor_type: investorType,
    ...(hasFirmName ? { firm_name: firmName ?? "" } : {}),
    ...(hasTitle ? { title: title ?? "" } : {}),
    ...(hasAffiliation ? { stanford_affiliation: affiliation ?? "" } : {}),
    ...(hasStages ? { stage_focus: stageFocus ?? [] } : {}),
    ...(hasCheckSize ? { check_size: checkSize ?? "" } : {}),
    ...(hasGeography ? { geography: geography ?? [] } : {}),
    ...(hasCurrentlyInvesting ? { currently_investing: Boolean(currentlyInvesting) } : {}),
    ...(hasIndustries ? { industry_focus: industryFocus ?? [] } : {}),
    ...(hasFirmDescription ? { firm_description: firmDescription ?? "" } : {}),
    ...(hasLinkedin ? { linkedin_url: linkedin ?? "" } : {}),
    ...(hasFirmWebsite ? { firm_website: firmWebsite ?? "" } : {}),
  };

  return { status: "ok", message: mode === "onboarding" ? "Saved." : "Profile saved.", values };
}

/** Save the signed-in investor's profile on `/dashboard/profile`. */
export async function saveInvestorProfile(_prev: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  return handleInvestorSave(formData, "profile");
}

/** Save an investor onboarding step (pass `complete="1"` on the final step to redirect to `/dashboard`). */
export async function saveInvestorOnboarding(_prev: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  return handleInvestorSave(formData, "onboarding");
}
