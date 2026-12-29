"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { readUpdateValues, validateUpdate, type UpdateFormState } from "@/components/dashboard/founder/update-model";
import { getOwnStartupId, getViewer, teamBlockMessage } from "@/lib/auth";
import { kickEmailWorker } from "@/lib/email/worker";
import { invalidatePublicStartups } from "@/lib/public-data";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Server Actions for progress updates: post, edit and delete. Each checks the
// session, finds the startup of the viewer's team (public.startup_members) and
// only touches updates of that startup; RLS (team-only writes) is the final guard.
// They answer with a state rather than redirecting, so the founder's dashboard
// (where the composer and the list sit next to the record) stays mounted and
// keeps any unsaved edits.

const SIGNED_OUT = "Your session has ended. Sign in again, then try once more.";
const NOT_FOUND = "This update couldn't be found. It may have been deleted.";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The viewer's startup (id, and slug for cache invalidation), or a reason it couldn't be found. */
async function ownStartupId(supabase: Supabase, userId: string): Promise<{ id: string; slug: string } | { error: string }> {
  const startupId = await getOwnStartupId(userId);
  if (!startupId) return { error: "Create your startup first, then post updates from your dashboard." };
  const { data, error } = await supabase.from("startups").select("id, slug").eq("id", startupId).maybeSingle();
  if (error) {
    console.error("Finding the founder's startup failed:", error.code, error.message);
    return { error: "Couldn't reach your startup. Check your connection and try again." };
  }
  if (!data) return { error: "Create your startup first, then post updates from your dashboard." };
  return { id: data.id, slug: data.slug };
}

// Updates show on the dossier and move the startup up the catalogue (both
// cached publicly, expired by tag), and in followers' feeds and on the
// dashboard (read with the session).
function revalidateUpdates(slug: string) {
  invalidatePublicStartups(slug);
  revalidatePath("/dashboard", "layout");
}

export async function postUpdate(_prev: UpdateFormState, formData: FormData): Promise<UpdateFormState> {
  const values = readUpdateValues(formData);
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT, values };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked, values };

  const errors = validateUpdate(values);
  if (Object.keys(errors).length > 0) return { status: "error", message: "Fix the highlighted fields.", errors, values };

  const supabase = await createClient();
  const startup = await ownStartupId(supabase, viewer.id);
  if ("error" in startup) return { status: "error", message: startup.error, values };

  // author_id defaults to auth.uid(); RLS checks it and team membership.
  const { data, error } = await supabase
    .from("startup_updates")
    .insert({ startup_id: startup.id, title: values.title, body: values.body })
    .select("id")
    .single();
  if (error || !data) {
    console.error("postUpdate failed:", error?.code, error?.message);
    return { status: "error", message: "Couldn't post your update. Please try again.", values };
  }

  kickEmailWorker();
  revalidateUpdates(startup.slug);
  return { status: "posted", message: "Update posted" };
}

export async function saveUpdate(_prev: UpdateFormState, formData: FormData): Promise<UpdateFormState> {
  const id = formData.get("update_id");
  const values = readUpdateValues(formData);
  if (!isUuid(id)) return { status: "error", message: NOT_FOUND, values };
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT, values };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked, values };

  const errors = validateUpdate(values);
  if (Object.keys(errors).length > 0) return { status: "error", message: "Fix the highlighted fields.", errors, values };

  const supabase = await createClient();
  const startup = await ownStartupId(supabase, viewer.id);
  if ("error" in startup) return { status: "error", message: startup.error, values };

  const { data, error } = await supabase
    .from("startup_updates")
    .update({ title: values.title, body: values.body })
    .eq("id", id)
    .eq("startup_id", startup.id)
    .select("id");
  if (error) {
    console.error("saveUpdate failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save the update. Please try again.", values };
  }
  if (!data || data.length === 0) return { status: "error", message: NOT_FOUND, values };

  revalidateUpdates(startup.slug);
  return { status: "saved", message: "Update saved", values };
}

export async function deleteUpdate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = formData.get("update_id");
  if (!isUuid(id)) return { status: "error", message: NOT_FOUND };
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked };

  const supabase = await createClient();
  const startup = await ownStartupId(supabase, viewer.id);
  if ("error" in startup) return { status: "error", message: startup.error };

  const { data, error } = await supabase
    .from("startup_updates")
    .delete()
    .eq("id", id)
    .eq("startup_id", startup.id)
    .select("id");
  if (error) {
    console.error("deleteUpdate failed:", error.code, error.message);
    return { status: "error", message: "Couldn't delete the update. Please try again." };
  }
  if (!data || data.length === 0) {
    // RLS keeps the team from deleting an update moderators hid: say so rather than "not found".
    const { data: hidden } = await supabase
      .from("startup_updates")
      .select("moderation_hidden")
      .eq("id", id)
      .eq("startup_id", startup.id)
      .maybeSingle();
    if (hidden?.moderation_hidden) {
      return {
        status: "error",
        message: "Moderators hid this update, so it can't be deleted. Contact the Stanford Founders Club if you think this is a mistake.",
      };
    }
    return { status: "error", message: NOT_FOUND };
  }

  revalidateUpdates(startup.slug);
  return { status: "success", message: "Update deleted" };
}
