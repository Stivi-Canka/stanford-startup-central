"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, signInPath } from "@/lib/auth";
import {
  DISPLAY_NAME_MAX,
  FIRM_DESCRIPTION_MAX,
  FIRM_NAME_MAX,
  MAJOR_MAX,
  TITLE_MAX,
  cleanMultiLine,
  cleanSingleLine,
  codePointLength,
  hasControlCharacters,
  httpsUrlProblem,
  isFounderAffiliation,
  isFounderRole,
  isInvestorAffiliation,
  isInvestorType,
  isStudentAffiliation,
  isStudentConnection,
  isStudentExpertise,
  isStudentOpportunity,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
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
// - Every field, URL (normalized to https://), and multi-select allowlist is
//   validated on the server. Disabled "Soon" options are never accepted or saved.
// - Never authorizes on `profiles.role` or `user_metadata`.

export type ProfileSavedValues = {
  display_name?: string;
  stanford_affiliation?: string;
  major?: string;
  founder_role?: string;
  investor_type?: string;
  firm_name?: string;
  title?: string;
  firm_description?: string;
  linkedin_url?: string;
  website_url?: string;
  firm_website?: string;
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

/**
 * Ensure `public.profiles` has a row for `userId` (FK parent of role tables)
 * and optionally update `display_name`.
 */
async function ensureProfileRow(userId: string, displayName?: string | null) {
  const supabase = await createClient();
  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (selectError) return selectError;

  if (!existing) {
    const { error: insertError } = await supabase.from("profiles").insert({ id: userId });
    if (insertError && insertError.code !== "23505") return insertError;
  }

  if (displayName !== undefined) {
    const { data: updated, error: updateError } = await supabase
      .from("profiles")
      .update({ display_name: displayName })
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
  if (problem) {
    errors[field] = problem;
  }
  return normalized;
}

function validateOptionalHttpsUrl(raw: string, field: string, errors: Record<string, string>): string | null {
  const normalized = normalizeHttpsUrl(raw);
  if (!normalized) return null;
  const problem = httpsUrlProblem(raw);
  if (problem) {
    errors[field] = problem;
  }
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
    if (mode === "onboarding") redirect(signInPath("/onboarding"));
    return SIGNED_OUT;
  }

  const errors: Record<string, string> = {};
  // The brief requires only affiliation / role / investor type; the name stays optional.
  const requireDisplayName = false;
  const displayName = validateOptionalDisplayName(formData, requireDisplayName, errors);

  const affiliation = readSingle(formData, "stanford_affiliation");
  if (!isStudentAffiliation(affiliation)) {
    errors.stanford_affiliation = "Choose your Stanford affiliation.";
  }

  const includeAll = mode === "profile";

  const hasMajor = includeAll || formData.has("major");
  const major = hasMajor ? readSingle(formData, "major") : undefined;
  if (major) {
    if (codePointLength(major) > MAJOR_MAX) {
      errors.major = `Keep your major to ${MAJOR_MAX} characters or fewer.`;
    } else if (hasControlCharacters(major)) {
      errors.major = "Remove hidden control characters from your major.";
    }
  }

  const hasLinkedin = includeAll || formData.has("linkedin_url");
  const linkedin = hasLinkedin ? validateOptionalLinkedIn(readSingle(formData, "linkedin_url"), "linkedin_url", errors) : undefined;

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

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: FIX_FIELDS, errors };
  }

  const profileErr = await ensureProfileRow(viewer.id, displayName);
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
      ...(hasMajor ? { major: major || null } : {}),
      ...(hasLinkedin ? { linkedin_url: linkedin ?? null } : {}),
      ...(hasOpportunities ? { opportunities } : {}),
      ...(hasIndustries ? { preferred_industries: preferredIndustries } : {}),
      ...(hasExpertise ? { expertise } : {}),
      ...(hasConnections ? { connections } : {}),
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
      major: major || null,
      linkedin_url: linkedin ?? null,
      opportunities: opportunities ?? [],
      preferred_industries: preferredIndustries ?? [],
      expertise: expertise ?? [],
      connections: connections ?? [],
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
    ...(hasMajor ? { major: major ?? "" } : {}),
    ...(hasLinkedin ? { linkedin_url: linkedin ?? "" } : {}),
    ...(hasOpportunities ? { opportunities: opportunities ?? [] } : {}),
    ...(hasIndustries ? { preferred_industries: preferredIndustries ?? [] } : {}),
    ...(hasExpertise ? { expertise: expertise ?? [] } : {}),
    ...(hasConnections ? { connections: connections ?? [] } : {}),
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
    if (mode === "onboarding") redirect(signInPath("/onboarding"));
    return SIGNED_OUT;
  }

  const errors: Record<string, string> = {};
  // The brief requires only affiliation / role / investor type; the name stays optional.
  const requireDisplayName = false;
  const displayName = validateOptionalDisplayName(formData, requireDisplayName, errors);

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

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: FIX_FIELDS, errors };
  }

  const profileErr = await ensureProfileRow(viewer.id, displayName);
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
    if (mode === "onboarding") redirect(signInPath("/onboarding"));
    return SIGNED_OUT;
  }

  const errors: Record<string, string> = {};
  // The brief requires only affiliation / role / investor type; the name stays optional.
  const requireDisplayName = false;
  const displayName = validateOptionalDisplayName(formData, requireDisplayName, errors);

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

  const profileErr = await ensureProfileRow(viewer.id, displayName);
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
