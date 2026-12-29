"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, signInPath } from "@/lib/auth";
import { chooseRole } from "@/lib/choose-role";
import {
  cleanSingleLine,
  codePointLength,
  DISPLAY_NAME_MAX,
  FIRM_NAME_MAX,
  hasControlCharacters,
  httpsUrlProblem,
  isInvestorType,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  TITLE_MAX,
} from "@/lib/profiles";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Applying to be an investor (public.investor_applications). The database sets
// who applies and which attempt it is, and refuses a second open application
// or one sent too soon after a decision; an admin decides (app/actions/admin-approvals.ts).

const PATH = "/onboarding?role=investor";

export type InvestorField = "display_name" | "firm_name" | "title" | "investor_type" | "linkedin_url" | "website";
export type InvestorApplicationValues = Record<InvestorField, string>;
export type InvestorApplicationState = {
  status: "idle" | "error";
  message?: string;
  errors?: Partial<Record<InvestorField, string>>;
  /** What was sent, so the form keeps it without JavaScript. */
  values?: InvestorApplicationValues;
};

/** The database's refusals, in words. */
const REFUSALS: Record<string, string> = {
  already_pending: "Your application is already with us.",
  already_approved: "You're already an approved investor.",
  no_attempts_left: "You've used both applications.",
  too_soon: "You can apply again 30 days after the decision.",
  missing_fields: "Fill in every field.",
};

function lineProblem(value: string, max: number, missing: string): string | null {
  if (!value) return missing;
  if (codePointLength(value) > max) return `Use ${max} characters or fewer.`;
  return hasControlCharacters(value) ? "Remove the hidden characters." : null;
}

/** Send an investor application, then go to the dashboard, which says it's pending. */
export async function applyAsInvestor(
  _prev: InvestorApplicationState,
  formData: FormData,
): Promise<InvestorApplicationState> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(PATH));

  const read = (key: InvestorField) => {
    const value = formData.get(key);
    return typeof value === "string" ? cleanSingleLine(value) : "";
  };
  const values: InvestorApplicationValues = {
    display_name: read("display_name"),
    firm_name: read("firm_name"),
    title: read("title"),
    investor_type: read("investor_type"),
    linkedin_url: normalizeLinkedInUrl(read("linkedin_url")),
    website: normalizeHttpsUrl(read("website")),
  };

  const problems: Record<InvestorField, string | null> = {
    display_name: lineProblem(values.display_name, DISPLAY_NAME_MAX, "Enter your name."),
    firm_name: lineProblem(values.firm_name, FIRM_NAME_MAX, "Enter your firm, or Independent."),
    title: lineProblem(values.title, TITLE_MAX, "Enter your title."),
    investor_type: isInvestorType(values.investor_type) ? null : "Choose your investor type.",
    linkedin_url: values.linkedin_url ? linkedInUrlProblem(values.linkedin_url) : "Add your LinkedIn profile.",
    // Angels often don't have one.
    website: values.website
      ? httpsUrlProblem(values.website)
      : values.investor_type === "angel"
        ? null
        : "Add your firm's website.",
  };
  const errors = Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem)) as Partial<
    Record<InvestorField, string>
  >;
  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Fix the highlighted fields.", errors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("investor_applications").insert({
    firm_name: values.firm_name,
    title: values.title,
    investor_type: values.investor_type,
    linkedin_url: values.linkedin_url,
    website: values.website || null,
    // The database fills in who applies, so it's never sent; the generated type requires it.
  } as TablesInsert<"investor_applications">);
  if (error) {
    const refusal = error.hint ? REFUSALS[error.hint] : undefined;
    if (!refusal) console.error("applyAsInvestor failed:", error.code, error.message);
    return { status: "error", message: refusal ?? "Couldn't send your application. Please try again.", values };
  }

  // The application is in; failing to note the role or the name doesn't undo it.
  const profileError = await chooseRole(viewer, "investor", { display_name: values.display_name });
  if (profileError) console.error("applyAsInvestor: updating the profile failed:", profileError.code, profileError.message);

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
