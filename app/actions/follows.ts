"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Following and unfollowing a startup (public.follows). Follows are private:
// RLS lets people see and change only their own. Only investor accounts follow
// (the dashboards are built around it); RLS doesn't need the role, because a
// follow only ever affects the follower.

export type FollowResult = { ok: true; following: boolean } | { ok: false; error: string };

/** Follow (`follow: true`) or unfollow a listed startup as the signed-in investor. */
export async function setFollowing(startupId: string, follow: boolean): Promise<FollowResult> {
  if (!isUuid(startupId) || typeof follow !== "boolean") {
    return { ok: false, error: "That startup couldn't be found." };
  }
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Sign in to follow startups." };
  if (viewer.role !== "investor") {
    return { ok: false, error: "Following is for investor accounts. You can switch in Settings." };
  }

  const supabase = await createClient();
  if (follow) {
    const { error } = await supabase.from("follows").insert({ startup_id: startupId });
    // 23505: already following, which is the state we wanted.
    if (error && error.code !== "23505") {
      console.error("Follow failed:", error.code, error.message);
      // 42501: RLS refused, e.g. the startup is unlisted or gone.
      return { ok: false, error: error.code === "42501" ? "This startup can't be followed right now." : "Couldn't follow. Please try again." };
    }
  } else {
    const { error } = await supabase.from("follows").delete().eq("startup_id", startupId).eq("follower_id", viewer.id);
    if (error) {
      console.error("Unfollow failed:", error.code, error.message);
      return { ok: false, error: "Couldn't unfollow. Please try again." };
    }
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, following: follow };
}
