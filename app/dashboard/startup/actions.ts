"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  maxFoundedYear,
  oneLine,
  readStartupValues,
  validateStartup,
  type ActionState,
  type StartupFormState,
} from "@/components/dashboard/founder/startup-model";
import { getMembership, getViewer, teamBlockMessage, TWO_FACTOR_NEEDED } from "@/lib/auth";
import { LOGO_BUCKET } from "@/lib/logos";
import { invalidatePublicStartups } from "@/lib/public-data";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Server Actions for the founder's startup profile: create, edit, visibility
// and delete (all from the founder's dashboard, /dashboard). Each one checks
// the session on the server, works only on the startup of the viewer's team
// (public.startup_members; deleting stays owner-only), normalizes URLs and validates every field through
// startup-model.ts, and writes with the session client so RLS is the final guard.

const SIGNED_OUT = "Your session has ended. Sign in again, then try once more.";
const ALREADY_HAVE_ONE = "This account already has a startup, and each account can list one. Open your dashboard to edit it.";
const NO_STARTUP = "There's no startup on your team yet. Create one from your dashboard.";
const FIELD_ERRORS = "Fix the highlighted fields.";
const MODERATION_HIDDEN = "Moderators hid this startup. Contact the Stanford Founders Club to restore it.";

/** Only a verified owner's startup can be public (startups_listed_needs_verified_owner). */
const OWNER_UNVERIFIED = "The owner needs a verified Stanford email before it can be listed.";

// The catalogue, the dossiers and their share images read startups through
// the public cache (expired by tag, so the founder sees the change at once);
// the dashboard reads them with the session.
function revalidateStartup(slug: string | null | undefined) {
  invalidatePublicStartups(slug);
  revalidatePath("/dashboard", "layout");
}

export async function createStartup(_prev: StartupFormState, formData: FormData): Promise<StartupFormState> {
  const values = readStartupValues(formData);
  // The Listed switch: listed unless the founder turned it off.
  const visibility = formData.get("listed");
  if (visibility !== null && visibility !== "listed" && visibility !== "unlisted") {
    return { status: "error", message: "Choose Listed or Unlisted.", values };
  }
  const listed = visibility !== "unlisted";
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT, values };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked, values };

  const result = validateStartup(values, maxFoundedYear(new Date()));
  if (!result.ok) {
    return { status: "error", message: FIELD_ERRORS, errors: result.errors, rowErrors: result.rowErrors, values };
  }

  const supabase = await createClient();
  // One startup per account, whether you own it or joined its team.
  if (await getMembership(viewer.id)) return { status: "error", message: ALREADY_HAVE_ONE, values };

  // created_by defaults to auth.uid() and RLS checks it.
  const { data, error } = await supabase
    .from("startups")
    // The slug is filled by a BEFORE INSERT trigger, so it's never sent; the
    // generated Insert type requires it.
    .insert({ ...result.fields, listed } as TablesInsert<"startups">)
    .select("id, slug")
    .single();
  if (error || !data) {
    if (error?.code === "23505" && error.message.includes("startups_one_per_owner")) {
      return { status: "error", message: ALREADY_HAVE_ONE, values };
    }
    if (error?.hint === "owner_unverified") return { status: "error", message: OWNER_UNVERIFIED, values };
    console.error("createStartup insert failed:", error?.code, error?.message);
    return { status: "error", message: "Couldn't create your startup. Please try again.", values };
  }

  revalidateStartup(data.slug);
  // The dashboard opens on the new startup's record and says it was created.
  redirect("/dashboard?created=1");
}

export async function updateStartup(_prev: StartupFormState, formData: FormData): Promise<StartupFormState> {
  const values = readStartupValues(formData);
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT, values };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked, values };

  const result = validateStartup(values, maxFoundedYear(new Date()));
  if (!result.ok) {
    return { status: "error", message: FIELD_ERRORS, errors: result.errors, rowErrors: result.rowErrors, values };
  }

  // One startup per team member, so the membership names it. RLS refusals
  // match no rows rather than failing, so check that one came back.
  const membership = await getMembership(viewer.id);
  if (!membership) return { status: "error", message: NO_STARTUP, values };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .update(result.fields)
    .eq("id", membership.startupId)
    .select("id, slug");
  if (error) {
    console.error("updateStartup failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your changes. Please try again.", values };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: NO_STARTUP, values };
  }

  revalidateStartup(data[0].slug);
  return { status: "saved", message: "Saved", values: result.values };
}

export async function setVisibility(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const choice = formData.get("visibility");
  if (choice !== "listed" && choice !== "unlisted") return { status: "error", message: "Choose Listed or Unlisted." };
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked };

  const listed = choice === "listed";
  const membership = await getMembership(viewer.id);
  if (!membership) return { status: "error", message: NO_STARTUP };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .update({ listed })
    .eq("id", membership.startupId)
    .select("id, slug");
  if (error) {
    // A startup hidden by moderators stays unlisted (startups_keep_moderated_unlisted).
    if (error.hint === "owner_unverified") return { status: "error", message: OWNER_UNVERIFIED };
    if (error.hint === "moderation_hidden") return { status: "error", message: MODERATION_HIDDEN };
    console.error("setVisibility failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save the visibility. Please try again." };
  }
  if (!data || data.length === 0) return { status: "error", message: "There's no startup on this account. Create one from your dashboard." };

  revalidateStartup(data[0].slug);
  return {
    status: "success",
    message: listed ? "Listed in the catalogue" : "Unlisted, visible to your team",
  };
}

/**
 * Delete the founder's startup (its owner only). The form must repeat the startup's name.
 * Logo files go first: Storage checks ownership through the startups row, so
 * they can't be removed once it's gone. Updates and follows cascade.
 */
export async function deleteStartup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const typed = formData.get("confirm_name");
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };
  // Taking your own data down needs two-factor, not verification.
  if (!viewer.twoFactor) return { status: "error", message: TWO_FACTOR_NEEDED };

  const supabase = await createClient();
  const { data: startup, error: loadError } = await supabase
    .from("startups")
    .select("id, slug, name, logo_path, moderation_hidden")
    .eq("created_by", viewer.id)
    .maybeSingle();
  if (loadError) {
    console.error("deleteStartup: loading failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't delete your startup. Please try again." };
  }
  if (!startup) {
    const membership = await getMembership(viewer.id);
    return {
      status: "error",
      message: membership ? "Only the startup's owner can delete it." : "There's no startup on this account to delete.",
    };
  }
  // Checked before any logo file is touched: RLS refuses to delete a startup
  // hidden by moderators (it would also erase the reports about it).
  if (startup.moderation_hidden) {
    return { status: "error", message: "Hidden by moderators, so it can't be deleted." };
  }
  if (typeof typed !== "string" || oneLine(typed) !== oneLine(startup.name)) {
    return { status: "error", message: `Type the name exactly as shown, "${oneLine(startup.name)}", to confirm.` };
  }

  const UNCHANGED = "Couldn't delete your startup. Nothing was changed. Please try again.";
  const LOGO_ONLY = "Couldn't delete your startup. Its logo was taken off; everything else is unchanged. Please try again.";

  // 1. Find every file in the startup's folder: the current logo and any leftovers.
  const bucket = supabase.storage.from(LOGO_BUCKET);
  const { data: files, error: listError } = await bucket.list(startup.id, { limit: 1000 });
  if (listError) {
    console.error("deleteStartup: listing logo files failed:", listError.message);
    return { status: "error", message: UNCHANGED };
  }
  const paths = new Set((files ?? []).filter((f) => f.id).map((f) => `${startup.id}/${f.name}`));
  if (startup.logo_path) paths.add(startup.logo_path);

  // 2. Stop pointing at the logo, so a later failure never leaves a broken image.
  if (startup.logo_path) {
    const { error } = await supabase.from("startups").update({ logo_path: null }).eq("id", startup.id).eq("created_by", viewer.id);
    if (error) {
      console.error("deleteStartup: clearing logo_path failed:", error.code, error.message);
      return { status: "error", message: UNCHANGED };
    }
  }
  const changed = Boolean(startup.logo_path);

  // 3. Remove the files.
  if (paths.size > 0) {
    const { error: removeError } = await bucket.remove([...paths]);
    if (removeError) {
      console.error("deleteStartup: removing logo files failed:", removeError.message);
      if (changed) revalidateStartup(startup.slug);
      return { status: "error", message: changed ? LOGO_ONLY : UNCHANGED };
    }
  }

  // 4. The row itself; its updates and follows go with it (on delete cascade).
  const { data: deleted, error: deleteError } = await supabase
    .from("startups")
    .delete()
    .eq("id", startup.id)
    .eq("created_by", viewer.id)
    .select("id");
  if (deleteError || !deleted || deleted.length === 0) {
    console.error("deleteStartup: delete failed:", deleteError?.code, deleteError?.message);
    if (changed) revalidateStartup(startup.slug);
    return { status: "error", message: changed ? LOGO_ONLY : UNCHANGED };
  }

  revalidateStartup(startup.slug);
  redirect("/dashboard");
}
