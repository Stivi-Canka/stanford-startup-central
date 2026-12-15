"use server";

import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin";
import { invalidatePublicStartups } from "@/lib/public-data";
import { isSlug, isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Moderation (Milestone 6): admins dismiss a report, or hide or restore the
// startup or update it points at, through public.admin_moderate(), which
// checks the admin allowlist again, changes the report's status and records
// the decision in admin_audit_logs. Hiding a startup also unlists it (and the
// database keeps it unlisted until it's restored).

export type ModerationDecision = "dismiss" | "hide_startup" | "hide_update" | "restore_startup" | "restore_update";
export type ModerationResult = { ok: true } | { ok: false; error: string };

const DECISIONS: readonly ModerationDecision[] = [
  "dismiss",
  "hide_startup",
  "hide_update",
  "restore_startup",
  "restore_update",
];
const isDecision = (v: unknown): v is ModerationDecision => DECISIONS.includes(v as ModerationDecision);

const NOT_ALLOWED = "Not allowed.";

function moderationError(error: { code?: string; hint?: string | null }): string {
  switch (error.hint) {
    case "not_found":
      return "This report couldn't be found. Reload the page.";
    case "no_target":
      return "This report doesn't point at that. Reload the page.";
    case "invalid_decision":
      return "That isn't a moderation choice.";
  }
  if (error.code === "42501") return NOT_ALLOWED;
  return "Couldn't save the decision. Please try again.";
}

/**
 * Apply a moderation decision to one report. `slug` is the reported
 * startup's, used only to expire its cached public dossier (the catalogue's
 * shared tag is expired regardless).
 */
export async function moderateReport(input: {
  reportId: string;
  decision: ModerationDecision;
  slug?: string | null;
}): Promise<ModerationResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };
  if (!input || !isUuid(input.reportId) || !isDecision(input.decision)) {
    return { ok: false, error: "That report couldn't be found." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_moderate", {
    target_report_id: input.reportId,
    decision: input.decision,
  });
  if (error) {
    console.error("admin_moderate failed:", error.code, error.message);
    return { ok: false, error: moderationError(error) };
  }

  if (input.decision !== "dismiss") {
    // Public pages (catalogue, dossier, feeds of followers) show the change at once.
    invalidatePublicStartups(isSlug(input.slug) ? input.slug : null);
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
