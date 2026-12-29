"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getMembership, getViewer, hasProfileForRole, teamBlockMessage, TWO_FACTOR_NEEDED } from "@/lib/auth";
import { kickEmailWorker } from "@/lib/email/worker";
import { invalidatePublicStartups } from "@/lib/public-data";
import { siteUrl } from "@/lib/site";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Startup teams (public.startup_members, public.startup_invites). The owner
// makes one-time invite links (only a SHA-256 of the token is stored, so the
// link is shown once), revokes them and removes editors; editors can leave.
// Joining runs public.accept_startup_invite(), which checks the token, adds the
// editor and gives them the founder role.

const TEAM_PATH = "/dashboard/startup/team";
const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";

export type InviteResult = { ok: true; url: string; expiresAt: string } | { ok: false; error: string };
export type TeamResult = { ok: true } | { ok: false; error: string };

async function slugOf(startupId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("startups").select("slug").eq("id", startupId).maybeSingle();
  return data?.slug ?? null;
}

/** Make a one-time invite link (valid 7 days). Owner only. */
export async function createInvite(): Promise<InviteResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (membership?.role !== "owner") return { ok: false, error: "Only the startup's owner can invite teammates." };

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_invites")
    .insert({ startup_id: membership.startupId, token_hash: tokenHash })
    .select("expires_at")
    .single();
  if (error || !data) {
    if (error) console.error("createInvite failed:", error.code, error.message);
    if (error?.hint === "invite_limit") return { ok: false, error: "You have 10 open invites. Revoke one first." };
    return { ok: false, error: "Couldn't make an invite link. Please try again." };
  }
  revalidatePath(TEAM_PATH);
  return { ok: true, url: `${siteUrl()}/join/${token}`, expiresAt: data.expires_at };
}

/** Revoke an unused invite link. Owner only (RLS). */
export async function revokeInvite(inviteId: string): Promise<TeamResult> {
  if (!isUuid(inviteId)) return { ok: false, error: "That invite couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (membership?.role !== "owner") return { ok: false, error: "Only the startup's owner can revoke invites." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("startup_id", membership.startupId)
    .is("used_at", null)
    .is("revoked_at", null)
    .select("id");
  if (error) {
    console.error("revokeInvite failed:", error.code, error.message);
    return { ok: false, error: "Couldn't revoke it. Please try again." };
  }
  if (!data?.length) return { ok: false, error: "That invite was already used or revoked." };
  revalidatePath(TEAM_PATH);
  return { ok: true };
}

/** Remove an editor from the team. Owner only; the owner can't be removed. */
export async function removeMember(userId: string): Promise<TeamResult> {
  if (!isUuid(userId)) return { ok: false, error: "That teammate couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (membership?.role !== "owner") return { ok: false, error: "Only the startup's owner can remove teammates." };
  if (userId === viewer.id) return { ok: false, error: "The owner can't be removed." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_members")
    .delete()
    .eq("startup_id", membership.startupId)
    .eq("user_id", userId)
    .eq("role", "editor")
    .select("user_id");
  if (error) {
    console.error("removeMember failed:", error.code, error.message);
    return { ok: false, error: "Couldn't remove them. Please try again." };
  }
  if (!data?.length) return { ok: false, error: "That teammate couldn't be found." };
  invalidatePublicStartups(await slugOf(membership.startupId));
  revalidatePath(TEAM_PATH);
  return { ok: true };
}

/** Leave the team as an editor. */
export async function leaveTeam(): Promise<TeamResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (!membership) return { ok: false, error: "You're not on a team." };
  if (membership.role === "owner") return { ok: false, error: "Owners can't leave their startup. Make a teammate the owner first, or delete the startup." };
  const slug = await slugOf(membership.startupId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_members")
    .delete()
    .eq("startup_id", membership.startupId)
    .eq("user_id", viewer.id)
    .select("user_id");
  if (error || !data?.length) {
    if (error) console.error("leaveTeam failed:", error.code, error.message);
    return { ok: false, error: "Couldn't leave the team. Please try again." };
  }
  invalidatePublicStartups(slug);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export type JoinState = { status: "idle" | "error"; message?: string };

/** Join a startup's team with an invite token (the /join/[token] form). */
export async function joinTeam(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const token = formData.get("token");
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
    return { status: "error", message: "This invite link isn't valid. Ask for a new one." };
  }
  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=${encodeURIComponent(`/join/${token}`)}`);

  if (!viewer.twoFactor) return { status: "error", message: TWO_FACTOR_NEEDED };

  const supabase = await createClient();
  const { data: startupId, error } = await supabase.rpc("accept_startup_invite", { invite_token: token });
  if (error || !startupId) {
    if (error) console.error("accept_startup_invite failed:", error.code, error.message);
    if (error?.hint === "already_on_team") {
      return { status: "error", message: "You're already on a startup's team. Leave it first to join another." };
    }
    return { status: "error", message: "This invite link has expired or was already used. Ask for a new one." };
  }
  invalidatePublicStartups(await slugOf(startupId));
  kickEmailWorker();
  revalidatePath("/", "layout");
  // A new founder fills in their founder profile first.
  const onboarded = await hasProfileForRole(viewer.id, "founder");
  redirect(onboarded ? "/dashboard" : "/onboarding?role=founder");
}
