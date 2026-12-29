"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, hasProfileForRole, teamBlockMessage } from "@/lib/auth";
import { invalidatePublicStartups } from "@/lib/public-data";
import { createClient } from "@/lib/supabase/server";

// Claiming a draft dossier with the one-time link an admin sent
// (/claim/[token]). public.claim_startup_draft() checks the token, creates the
// startup unlisted and owned by the claimant, and adds the Founder role.

export type ClaimState = { status: "idle" | "error"; message?: string };

const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;
const INVALID = "This link expired or was already used. Ask the club for a new one.";

/** Claim a startup listing with the token from a claim link (the /claim/[token] form). */
export async function claimStartup(_prev: ClaimState, formData: FormData): Promise<ClaimState> {
  const token = formData.get("token");
  if (typeof token !== "string" || !TOKEN.test(token)) return { status: "error", message: INVALID };

  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=${encodeURIComponent(`/claim/${token}`)}`);

  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked };

  const supabase = await createClient();
  const { data: startupId, error } = await supabase.rpc("claim_startup_draft", { claim_token: token });
  if (error || !startupId) {
    if (error) console.error("claim_startup_draft failed:", error.code, error.message);
    if (error?.hint === "already_on_team") {
      return { status: "error", message: "You're already on a startup's team. Leave it first to claim another." };
    }
    if (error && error.hint !== "invalid_claim") {
      return { status: "error", message: "Couldn't claim the listing. Please try again." };
    }
    return { status: "error", message: INVALID };
  }

  // The new startup is unlisted, but its owner's dashboard and header change.
  invalidatePublicStartups();
  revalidatePath("/", "layout");
  // A new founder fills in their founder profile first.
  const onboarded = await hasProfileForRole(viewer.id, "founder");
  redirect(onboarded ? "/dashboard" : "/onboarding?role=founder");
}
