"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { getOwnStartupId, getViewer, teamBlockMessage } from "@/lib/auth";
import { LOGO_BUCKET, LOGO_MAX_BYTES, newLogoPath, sniffLogoType } from "@/lib/logos";
import { invalidatePublicStartups } from "@/lib/public-data";
import { createClient } from "@/lib/supabase/server";

// Uploading, replacing and removing the founder's logo (bucket startup-logos).
// Files are never overwritten: a new logo is a new file at a fresh path, the
// row is pointed at it, then the previous file is removed. The type comes
// from the file's bytes, never its name or declared type; SVG is never accepted.

const SIGNED_OUT = "Your session has ended. Sign in again, then try once more.";
const TOO_BIG = "Logo must be 1 MB or smaller.";
const WRONG_TYPE = "Use a PNG, JPEG or WebP image.";

// The logo shows on the catalogue folder, the dossier and its share image
// (cached publicly, expired by tag) and on the dashboard.
function revalidateLogo(slug: string) {
  invalidatePublicStartups(slug);
  revalidatePath("/dashboard", "layout");
}

export async function uploadLogo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const file = formData.get("logo");
  if (file === null || typeof file === "string" || file.size === 0) {
    return { status: "error", message: "Choose an image to upload." };
  }
  if (file.size > LOGO_MAX_BYTES) return { status: "error", message: TOO_BIG };

  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffLogoType(bytes);
  if (!type) return { status: "error", message: WRONG_TYPE };

  const supabase = await createClient();
  const teamStartupId = await getOwnStartupId(viewer.id);
  const { data: startup, error: loadError } = teamStartupId
    ? await supabase.from("startups").select("id, slug, logo_path").eq("id", teamStartupId).maybeSingle()
    : { data: null, error: null };
  if (loadError) {
    console.error("uploadLogo: loading the startup failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't upload your logo. Please try again." };
  }
  if (!startup) return { status: "error", message: "Create your startup first, then add its logo." };

  const bucket = supabase.storage.from(LOGO_BUCKET);
  const path = newLogoPath(startup.id, type);
  const { error: uploadError } = await bucket.upload(path, bytes, {
    contentType: type,
    upsert: false,
    // Each logo has its own path and never changes, so browsers can keep it.
    cacheControl: "31536000",
  });
  if (uploadError) {
    console.error("uploadLogo: upload failed:", uploadError.message);
    return { status: "error", message: "Couldn't upload your logo. Please try again." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("startups")
    .update({ logo_path: path })
    .eq("id", startup.id)
    .select("id");
  if (updateError || !updated || updated.length === 0) {
    console.error("uploadLogo: saving logo_path failed:", updateError?.code, updateError?.message);
    // Don't leave the new file behind.
    const { error: cleanupError } = await bucket.remove([path]);
    if (cleanupError) console.error("uploadLogo: removing the unused file failed:", cleanupError.message);
    return { status: "error", message: "Couldn't save your logo. Please try again." };
  }

  // The previous file is no longer used. If removing it fails, the new logo
  // still shows; the leftover goes when the startup is deleted.
  if (startup.logo_path && startup.logo_path !== path) {
    const { error: removeError } = await bucket.remove([startup.logo_path]);
    if (removeError) console.error("uploadLogo: removing the previous logo failed:", removeError.message);
  }

  revalidateLogo(startup.slug);
  return {
    status: "success",
    message: startup.logo_path ? "Logo replaced" : "Logo uploaded",
  };
}

export async function removeLogo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  void formData;
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { status: "error", message: blocked };

  const supabase = await createClient();
  const teamStartupId = await getOwnStartupId(viewer.id);
  const { data: startup, error: loadError } = teamStartupId
    ? await supabase.from("startups").select("id, slug, logo_path").eq("id", teamStartupId).maybeSingle()
    : { data: null, error: null };
  if (loadError) {
    console.error("removeLogo: loading the startup failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't remove your logo. Please try again." };
  }
  if (!startup) return { status: "error", message: "There's no startup on this account." };
  if (!startup.logo_path) return { status: "success", message: "Logo removed" };

  // Point the row away first, so the page never shows a missing file.
  const { data: updated, error: updateError } = await supabase
    .from("startups")
    .update({ logo_path: null })
    .eq("id", startup.id)
    .select("id");
  if (updateError || !updated || updated.length === 0) {
    console.error("removeLogo: clearing logo_path failed:", updateError?.code, updateError?.message);
    return { status: "error", message: "Couldn't remove your logo. Please try again." };
  }

  const { error: removeError } = await supabase.storage.from(LOGO_BUCKET).remove([startup.logo_path]);
  if (removeError) console.error("removeLogo: removing the file failed:", removeError.message);

  revalidateLogo(startup.slug);
  return { status: "success", message: "Logo removed" };
}
