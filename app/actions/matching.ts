"use server";

import { revalidatePath } from "next/cache";
import type { CofounderSide } from "@/components/matching/data";
import { getViewer } from "@/lib/auth";
import { kickEmailWorker } from "@/lib/email/worker";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Cofounder matching (public.cofounder_decide). Saying yes or no to a suggested
// cofounder. The database checks both people take part (Stanford-verified,
// opted in), caps changes at 30 a day and reports whether the yes is mutual.
// Emails are never returned here: they come only from cofounder_matches().
// joinCofounderMatching turns on the viewer's own opt-ins in one step.

export type CofounderChoice = "yes" | "no";

export type DecideCofounderResult = { ok: true; mutual: boolean } | { ok: false; error: string };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";
const JOIN_FAILED = "Couldn't join matching. Please try again.";
const NOT_AVAILABLE = "This person isn't available for matching anymore.";

/** A database refusal, in words. */
function decideError(error: { code?: string; hint?: string | null }): string {
  switch (error.hint) {
    case "not_available":
      return NOT_AVAILABLE;
    case "rate_limit":
      return "You've made 30 choices today. Try again tomorrow.";
    case "invalid_choice":
      return "Choose Interested or Not interested.";
  }
  if (error.code === "42501") return SIGNED_OUT;
  return "Couldn't save your choice. Please try again.";
}

export type JoinMatchingResult = { ok: true } | { ok: false; error: string };

/**
 * Join matching: turn on, together, the profile settings it needs on one side
 * (a student's founder visibility and Open to cofounding, or a founder's
 * Looking for a cofounder). The button lists them first; each can be turned off
 * again in the profile. The database decides who actually takes part.
 */
export async function joinCofounderMatching(side: CofounderSide): Promise<JoinMatchingResult> {
  if (side !== "student" && side !== "founder") return { ok: false, error: JOIN_FAILED };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  if (!viewer.stanfordVerified || !viewer.roles.includes(side)) {
    return { ok: false, error: "Verify your Stanford email to join matching." };
  }

  const supabase = await createClient();
  const { data, error } =
    side === "student"
      ? await supabase
          .from("student_profiles")
          .update({ visibility: "verified_founders", open_to_cofounding: true })
          .eq("user_id", viewer.id)
          .select("user_id")
      : await supabase
          .from("founder_profiles")
          .update({ looking_for_cofounder: true })
          .eq("user_id", viewer.id)
          .select("user_id");
  if (error || data.length === 0) {
    console.error("joinCofounderMatching failed:", error?.code ?? "no row", error?.message ?? "");
    return { ok: false, error: JOIN_FAILED };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Say yes ("Interested") or no ("Not interested") to a suggested cofounder. */
export async function decideCofounder(targetUserId: string, choice: CofounderChoice): Promise<DecideCofounderResult> {
  if (!isUuid(targetUserId)) return { ok: false, error: NOT_AVAILABLE };
  if (choice !== "yes" && choice !== "no") return { ok: false, error: "Choose Interested or Not interested." };

  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  if (targetUserId === viewer.id) return { ok: false, error: NOT_AVAILABLE };
  // A yes needs a Stanford-verified account (the database checks this and the
  // opt-ins too); taking back an earlier choice always works.
  if (choice === "yes" && !viewer.stanfordVerified) {
    return { ok: false, error: "Cofounder matching is for Stanford-verified accounts." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cofounder_decide", { target_user_id: targetUserId, choice });
  if (error) {
    console.error("decideCofounder failed:", error.code, error.message);
    return { ok: false, error: decideError(error) };
  }
  // The function either records the choice (or finds it already recorded) and
  // returns whether it is mutual, or raises; there is no silent no-op.
  if (typeof data !== "boolean") return { ok: false, error: "Couldn't save your choice. Please try again." };
  if (data) kickEmailWorker();

  revalidatePath("/dashboard", "layout");
  return { ok: true, mutual: data };
}
