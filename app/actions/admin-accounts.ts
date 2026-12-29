"use server";

import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin";
import { cleanMultiLine, cleanSingleLine, codePointLength, hasControlCharacters } from "@/lib/profiles";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Admin decisions about people: approving or declining investor applications,
// and finding an account to reset its two-factor. The database functions check
// the admin allowlist and two-factor again and record each one in
// admin_audit_logs.

const NOT_ALLOWED = "Not allowed.";
const REASON_MAX = 500;
const CONFIRMED_MIN = 5;
const CONFIRMED_MAX = 300;

export type AdminResult = { ok: true } | { ok: false; error: string };

/** Approve or decline an investor application. The reason is optional and the applicant sees it. */
export async function decideInvestor(input: {
  applicationId: string;
  decision: "approve" | "decline";
  reason?: string;
}): Promise<AdminResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };
  if (!input || !isUuid(input.applicationId) || (input.decision !== "approve" && input.decision !== "decline")) {
    return { ok: false, error: "That application couldn't be found." };
  }
  const reason = typeof input.reason === "string" ? cleanMultiLine(input.reason) : "";
  if (codePointLength(reason) > REASON_MAX) return { ok: false, error: `Keep the reason to ${REASON_MAX} characters.` };
  if (hasControlCharacters(reason, true)) return { ok: false, error: "Remove the hidden characters from the reason." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_decide_investor", {
    target_application_id: input.applicationId,
    decision: input.decision,
    decline_reason: reason || undefined,
  });
  if (error) {
    console.error("admin_decide_investor failed:", error.code, error.message);
    if (error.hint === "already_decided") return { ok: false, error: "Someone already decided this one. Reload the page." };
    if (error.hint === "not_found") return { ok: false, error: "That application is gone. Reload the page." };
    if (error.code === "42501") return { ok: false, error: NOT_ALLOWED };
    return { ok: false, error: "Couldn't save the decision. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export type FoundAccount = {
  id: string;
  email: string;
  name: string | null;
  joinedAt: string;
  lastSignInAt: string | null;
  verified: boolean;
  investorStatus: string | null;
  startup: { name: string; role: string } | null;
  isAdmin: boolean;
  authenticators: number;
};

export type FindAccountState = {
  status: "idle" | "found" | "none" | "error";
  message?: string;
  account?: FoundAccount;
  /** The address searched, kept in the field. */
  email?: string;
};

/** Find one account by its exact email (each lookup is audited). */
export async function findAccount(_prev: FindAccountState, formData: FormData): Promise<FindAccountState> {
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim() : "";
  const admin = await getAdmin();
  if (!admin) return { status: "error", message: NOT_ALLOWED, email };
  if (!email || email.length > 320 || !email.includes("@")) {
    return { status: "error", message: "Enter the account's email.", email };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_find_account", { address: email });
  if (error) {
    console.error("admin_find_account failed:", error.code, error.message);
    return { status: "error", message: "Couldn't look it up. Please try again.", email };
  }
  const row = data?.[0];
  if (!row) return { status: "none", message: "No account uses that email.", email };
  return {
    status: "found",
    email,
    account: {
      id: row.user_id,
      email: row.email,
      name: row.display_name,
      joinedAt: row.joined_at,
      lastSignInAt: row.last_sign_in_at,
      verified: row.stanford_verified,
      investorStatus: row.investor_status,
      startup: row.startup_name ? { name: row.startup_name, role: row.startup_role } : null,
      isAdmin: row.is_admin,
      authenticators: row.authenticators,
    },
  };
}

/** Remove someone's authenticators and sign them out, after confirming who they are. */
export async function resetTwoFactor(userId: string, confirmedBy: string): Promise<AdminResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };
  if (!isUuid(userId)) return { ok: false, error: "That account couldn't be found." };
  const how = typeof confirmedBy === "string" ? cleanSingleLine(confirmedBy) : "";
  const length = codePointLength(how);
  if (length < CONFIRMED_MIN || length > CONFIRMED_MAX || hasControlCharacters(how)) {
    return { ok: false, error: "Say how you confirmed who they are." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_reset_two_factor", { target_user_id: userId, confirmed_by: how });
  if (error) {
    console.error("admin_reset_two_factor failed:", error.code, error.message);
    if (error.hint === "own_account") return { ok: false, error: "Manage your own authenticators in Settings." };
    if (error.hint === "confirmation_missing") return { ok: false, error: "Say how you confirmed who they are." };
    if (error.hint === "not_found") return { ok: false, error: "That account couldn't be found." };
    if (error.code === "42501") return { ok: false, error: NOT_ALLOWED };
    return { ok: false, error: "Couldn't reset it. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
