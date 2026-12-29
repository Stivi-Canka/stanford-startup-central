"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { saveFollowNote } from "./notes";

// Following and unfollowing a startup (public.follows), for every signed-in
// account. Follows are private: RLS lets people see and change only their own.

/** An investor's private note and stage, which live on the follow and go with it. */
export type FollowNotes = { note: string | null; stage: string | null };

export type FollowResult =
  | {
      ok: true;
      following: boolean;
      /** After unfollowing: what was written on it, to hand back if they follow again. */
      dropped: FollowNotes | null;
      /** After following with `restore`: false when the notes couldn't be put back. */
      restored: boolean;
    }
  | { ok: false; error: string };

/**
 * Follow (`follow: true`) or unfollow a listed startup as the signed-in account.
 * Following again right after unfollowing passes `restore`, the notes that
 * unfollowing removed.
 */
export async function setFollowing(startupId: string, follow: boolean, restore?: FollowNotes | null): Promise<FollowResult> {
  if (!isUuid(startupId) || typeof follow !== "boolean") {
    return { ok: false, error: "That startup couldn't be found." };
  }
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Sign in to follow startups." };
  const supabase = await createClient();
  let dropped: FollowNotes | null = null;
  let restored = true;
  if (follow) {
    const { error } = await supabase.from("follows").insert({ startup_id: startupId });
    // 23505: already following, which is the state we wanted.
    if (error && error.code !== "23505") {
      console.error("Follow failed:", error.code, error.message);
      // 42501: RLS refused, e.g. the startup is unlisted or gone.
      return { ok: false, error: error.code === "42501" ? "This startup can't be followed right now." : "Couldn't follow. Please try again." };
    }
    if (restore) restored = (await saveFollowNote(startupId, restore.note ?? "", restore.stage ?? "")).ok;
  } else {
    const { data, error } = await supabase
      .from("follows")
      .delete()
      .eq("startup_id", startupId)
      .eq("follower_id", viewer.id)
      .select("note, pipeline_stage");
    if (error) {
      console.error("Unfollow failed:", error.code, error.message);
      return { ok: false, error: "Couldn't unfollow. Please try again." };
    }
    const row = data[0];
    if (row && (row.note || row.pipeline_stage)) dropped = { note: row.note, stage: row.pipeline_stage };
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, following: follow, dropped, restored };
}
