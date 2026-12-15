"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin";
import { CLAIM_LINK_DAYS } from "@/lib/events";
import { cleanSingleLine, hasControlCharacters } from "@/lib/profiles";
import { siteUrl } from "@/lib/site";
import { MAX_SECTORS, NAME_MAX, ONE_LINER_MAX, charLength, isSector, isStage, isUuid, isWebUrl } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { normalizeHttpsUrl } from "@/lib/urls";

// Draft dossiers (public.startup_drafts, Milestone 6). Admins prepare a draft
// listing and make a one-time claim link for it (only a SHA-256 of the token is
// stored, so the link is shown once). Claiming runs
// public.claim_startup_draft() from /claim/[token]. RLS limits every write
// here to admins and to drafts nobody has claimed; triggers audit each write.

const DRAFTS_PATH = "/admin/drafts";
const NOT_ALLOWED = "Not allowed.";
const WEBSITE_MAX = 2048;

export type DraftField = "name" | "one_liner" | "website" | "stage" | "sectors";

export type DraftFormState =
  | { status: "idle" }
  | { status: "saved"; id: string; created: boolean }
  | { status: "error"; message?: string; fieldErrors?: Partial<Record<DraftField, string>> };

export type DraftResult = { ok: true } | { ok: false; error: string };
export type ClaimLinkResult = { ok: true; url: string; expiresAt: string } | { ok: false; error: string };

type DraftValues = { name: string; one_liner: string; website: string | null; stage: string | null; sectors: string[] };

/** Read and check the draft form, mirroring the startup_drafts CHECK constraints. */
function readDraft(formData: FormData): { values: DraftValues } | { fieldErrors: Partial<Record<DraftField, string>> } {
  const fieldErrors: Partial<Record<DraftField, string>> = {};
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };

  const name = cleanSingleLine(text("name"));
  if (!name) fieldErrors.name = "Enter the startup's name.";
  else if (charLength(name) > NAME_MAX) fieldErrors.name = `Keep the name to ${NAME_MAX} characters.`;
  else if (hasControlCharacters(name)) fieldErrors.name = "Remove the special characters from the name.";

  const oneLiner = cleanSingleLine(text("one_liner"));
  if (!oneLiner) fieldErrors.one_liner = "Enter a one-liner.";
  else if (charLength(oneLiner) > ONE_LINER_MAX) fieldErrors.one_liner = `Keep the one-liner to ${ONE_LINER_MAX} characters.`;
  else if (hasControlCharacters(oneLiner)) fieldErrors.one_liner = "Remove the special characters from the one-liner.";

  const rawWebsite = text("website").trim();
  let website: string | null = null;
  if (rawWebsite) {
    const normalized = normalizeHttpsUrl(rawWebsite);
    if (charLength(normalized) > WEBSITE_MAX) fieldErrors.website = "Keep the link under 2,048 characters.";
    else if (!isWebUrl(normalized)) fieldErrors.website = "Enter a valid website address, like example.com.";
    else website = normalized;
  }

  const rawStage = text("stage");
  let stage: string | null = null;
  if (rawStage) {
    if (isStage(rawStage)) stage = rawStage;
    else fieldErrors.stage = "Choose a stage from the list.";
  }

  const sectors = [...new Set(formData.getAll("sectors").filter((v): v is string => typeof v === "string"))];
  if (sectors.some((s) => !isSector(s))) fieldErrors.sectors = "Choose sectors from the list.";
  else if (sectors.length > MAX_SECTORS) fieldErrors.sectors = `Choose up to ${MAX_SECTORS} sectors.`;

  if (Object.keys(fieldErrors).length) return { fieldErrors };
  return { values: { name, one_liner: oneLiner, website, stage, sectors } };
}

/** Create a draft, or edit an unclaimed one (when the form carries its id). */
export async function saveDraft(_prev: DraftFormState, formData: FormData): Promise<DraftFormState> {
  const admin = await getAdmin();
  if (!admin) return { status: "error", message: NOT_ALLOWED };

  const rawId = formData.get("id");
  const id = typeof rawId === "string" && rawId ? rawId : null;
  if (id !== null && !isUuid(id)) return { status: "error", message: "That draft couldn't be found." };

  const read = readDraft(formData);
  if ("fieldErrors" in read) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: read.fieldErrors };
  }

  const supabase = await createClient();
  if (id === null) {
    const { data, error } = await supabase.from("startup_drafts").insert(read.values).select("id").single();
    if (error || !data) {
      if (error) console.error("saveDraft insert failed:", error.code, error.message);
      return { status: "error", message: "Couldn't create the draft. Please try again." };
    }
    revalidatePath(DRAFTS_PATH);
    return { status: "saved", id: data.id, created: true };
  }

  const { data, error } = await supabase
    .from("startup_drafts")
    .update(read.values)
    .eq("id", id)
    .is("claimed_at", null)
    .select("id");
  if (error) {
    console.error("saveDraft update failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save the draft. Please try again." };
  }
  if (!data?.length) return { status: "error", message: "That draft was claimed or deleted, so it can't be edited." };
  revalidatePath(DRAFTS_PATH);
  return { status: "saved", id, created: false };
}

/**
 * Make a one-time claim link for an unclaimed, unarchived draft. Replaces any
 * earlier link. The token is returned once and only its hash is stored.
 */
export async function makeClaimLink(draftId: string): Promise<ClaimLinkResult> {
  if (!isUuid(draftId)) return { ok: false, error: "That draft couldn't be found." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const expiresAt = new Date(Date.now() + CLAIM_LINK_DAYS * 86_400_000).toISOString();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_drafts")
    .update({ claim_token_hash: tokenHash, claim_expires_at: expiresAt })
    .eq("id", draftId)
    .is("claimed_at", null)
    .eq("archived", false)
    .select("claim_expires_at");
  if (error) {
    console.error("makeClaimLink failed:", error.code, error.message);
    return { ok: false, error: "Couldn't make a claim link. Please try again." };
  }
  const row = data?.[0];
  if (!row?.claim_expires_at) return { ok: false, error: "That draft was claimed, archived or deleted." };
  revalidatePath(DRAFTS_PATH);
  return { ok: true, url: `${siteUrl()}/claim/${token}`, expiresAt: row.claim_expires_at };
}

/** Revoke a draft's claim link, so it stops working at once. */
export async function revokeClaimLink(draftId: string): Promise<DraftResult> {
  if (!isUuid(draftId)) return { ok: false, error: "That draft couldn't be found." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_drafts")
    .update({ claim_token_hash: null, claim_expires_at: null })
    .eq("id", draftId)
    .is("claimed_at", null)
    .not("claim_expires_at", "is", null)
    .select("id");
  if (error) {
    console.error("revokeClaimLink failed:", error.code, error.message);
    return { ok: false, error: "Couldn't revoke the link. Please try again." };
  }
  if (!data?.length) return { ok: false, error: "That draft has no claim link to revoke." };
  revalidatePath(DRAFTS_PATH);
  return { ok: true };
}

/** Archive or unarchive an unclaimed draft. Archiving also revokes its claim link. */
export async function setDraftArchived(draftId: string, archived: boolean): Promise<DraftResult> {
  if (!isUuid(draftId) || typeof archived !== "boolean") return { ok: false, error: "That draft couldn't be found." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  const changes = archived ? { archived: true, claim_token_hash: null, claim_expires_at: null } : { archived: false };
  const { data, error } = await supabase
    .from("startup_drafts")
    .update(changes)
    .eq("id", draftId)
    .is("claimed_at", null)
    .eq("archived", !archived)
    .select("id");
  if (error) {
    console.error("setDraftArchived failed:", error.code, error.message);
    return { ok: false, error: archived ? "Couldn't archive the draft. Please try again." : "Couldn't restore the draft. Please try again." };
  }
  if (!data?.length) {
    return { ok: false, error: archived ? "That draft was claimed, archived or deleted." : "That draft isn't archived any more." };
  }
  revalidatePath(DRAFTS_PATH);
  return { ok: true };
}

/** Delete an unclaimed draft (its claim link stops working with it). */
export async function deleteDraft(draftId: string): Promise<DraftResult> {
  if (!isUuid(draftId)) return { ok: false, error: "That draft couldn't be found." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_drafts")
    .delete()
    .eq("id", draftId)
    .is("claimed_at", null)
    .select("id");
  if (error) {
    console.error("deleteDraft failed:", error.code, error.message);
    return { ok: false, error: "Couldn't delete the draft. Please try again." };
  }
  if (!data?.length) return { ok: false, error: "That draft was claimed or already deleted." };
  revalidatePath(DRAFTS_PATH);
  return { ok: true };
}
