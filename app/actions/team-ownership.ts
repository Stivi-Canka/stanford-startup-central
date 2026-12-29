"use server";

import { revalidatePath } from "next/cache";
import { getMembership, getViewer, teamBlockMessage } from "@/lib/auth";
import { invalidatePublicStartups } from "@/lib/public-data";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Handing a startup to a teammate: public.transfer_startup_ownership() makes
// the chosen editor the owner (startup_members.role and startups.created_by)
// and the current owner an editor, in one transaction. The function checks
// that the caller owns the startup and that the new owner is one of its
// editors; this action checks the session and the input first so the common
// mistakes get a plain answer.

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";
const NOT_OWNER = "Only the startup's owner can hand it to a teammate.";
const NOT_EDITOR = "Choose someone who is on your team now. They may have left; refresh to see the current team.";

export type TransferResult = { ok: true } | { ok: false; error: string };

/** Make an editor the startup's owner; the caller becomes an editor. Owner only. */
export async function transferStartupOwnership(newOwnerId: string): Promise<TransferResult> {
  if (!isUuid(newOwnerId)) return { ok: false, error: "That teammate couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  if (newOwnerId === viewer.id) return { ok: false, error: "You already own this startup." };
  const membership = await getMembership(viewer.id);
  if (membership?.role !== "owner") return { ok: false, error: NOT_OWNER };

  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_startup_ownership", { new_owner: newOwnerId });
  if (error) {
    console.error("transfer_startup_ownership failed:", error.code, error.message);
    if (error.hint === "not_owner") return { ok: false, error: NOT_OWNER };
    if (error.hint === "owner_unverified") return { ok: false, error: "They need a verified Stanford email first." };
    if (error.hint === "not_editor") return { ok: false, error: NOT_EDITOR };
    return { ok: false, error: "Couldn't hand over the startup. Nothing was changed. Please try again." };
  }

  // The function changes every row or raises. Confirm the handover through the
  // team list anyway (RLS can hide a failure as zero rows); as an editor now,
  // the former owner still reads the team and the slug.
  const [{ data: handed, error: checkError }, { data: startup }] = await Promise.all([
    supabase
      .from("startup_members")
      .select("user_id")
      .eq("startup_id", membership.startupId)
      .eq("user_id", newOwnerId)
      .eq("role", "owner"),
    supabase.from("startups").select("slug").eq("id", membership.startupId).maybeSingle(),
  ]);
  invalidatePublicStartups(startup?.slug ?? null);
  revalidatePath("/dashboard", "layout");
  if (checkError || !handed?.length) {
    if (checkError) console.error("transferStartupOwnership: checking the team failed:", checkError.code, checkError.message);
    return { ok: false, error: "Couldn't confirm the handover. Refresh to see who owns the startup now." };
  }
  return { ok: true };
}
