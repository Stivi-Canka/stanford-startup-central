"use server";

import { revalidatePath } from "next/cache";
import { getMembership, getViewer } from "@/lib/auth";
import { kickEmailWorker } from "@/lib/email/worker";
import { APPLICATION_NOTE_MAX } from "@/lib/roles";
import { isUuid } from "@/lib/startups";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Applying to a startup's open role (public.role_applications). The database
// fills in the startup, the applicant and their profile summary (only what
// they chose to share), and enforces one application per role, 10 a day,
// blocks, an open role on a listed startup, and that the team can't apply to
// its own roles (RLS + the role_applications_prepare trigger).

/** `applied`: the viewer had already applied to this role. */
export type ApplyResult = { ok: true } | { ok: false; error: string; applied?: boolean };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";

/** A database refusal, in words. */
function applicationError(error: { code?: string; hint?: string | null }): string {
  switch (error.hint) {
    case "rate_limit":
      return "You've sent 10 applications today. Try again tomorrow.";
    case "blocked":
      return "This startup isn't taking applications from you.";
    case "profile_missing":
      return "Finish your student profile first, then apply.";
    case "role_closed":
      return "This role is no longer open.";
  }
  if (error.code === "23505") return "You already applied to this role.";
  if (error.code === "42501") return "You can't apply to this role.";
  return "Couldn't send your application. Please try again.";
}

/** The note as sent: trimmed, line endings normalized, no other control characters. */
function cleanNote(raw: unknown): { ok: true; note: string | null } | { ok: false; error: string } {
  if (raw != null && typeof raw !== "string") return { ok: false, error: "Write the note as text." };
  const note = (raw ?? "").replace(/\r\n?/g, "\n").trim();
  if (!note) return { ok: true, note: null };
  if (Array.from(note).length > APPLICATION_NOTE_MAX) {
    return { ok: false, error: `Keep the note under ${APPLICATION_NOTE_MAX} characters.` };
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note)) {
    return { ok: false, error: "Remove the unusual characters from the note." };
  }
  return { ok: true, note };
}

export type ApplyInput = {
  roleId: string;
  note?: string | null;
  shareResume?: boolean;
  shareWorkAuthorization?: boolean;
  shareLinkedin?: boolean;
};

/** Apply to an open role with the student profile, sharing only what the student chose. */
export async function applyToRole(input: ApplyInput): Promise<ApplyResult> {
  if (!input || !isUuid(input.roleId)) return { ok: false, error: "That role couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  // Roles are only a preference; the database checks for the student profile row.
  if (!viewer.roles.includes("student")) {
    return { ok: false, error: "Applying is for student accounts. You can add the role in Settings." };
  }
  const note = cleanNote(input.note);
  if (!note.ok) return { ok: false, error: note.error };

  const supabase = await createClient();
  // The role, as the viewer may see it (RLS: open on a listed startup, or their own team's).
  const { data: role, error: roleError } = await supabase
    .from("startup_roles")
    .select("startup_id, is_open")
    .eq("id", input.roleId)
    .maybeSingle();
  if (roleError) {
    console.error("applyToRole role lookup failed:", roleError.code, roleError.message);
    return { ok: false, error: "Couldn't send your application. Please try again." };
  }
  if (!role || !role.is_open) return { ok: false, error: "This role is no longer open." };
  const membership = await getMembership(viewer.id);
  if (membership?.startupId === role.startup_id) {
    return { ok: false, error: "This role is at your own startup." };
  }

  // Only the granted columns; the trigger sets startup_id, applicant_id and the snapshot.
  const { data, error } = await supabase
    .from("role_applications")
    .insert({
      role_id: input.roleId,
      note: note.note,
      share_resume: input.shareResume === true,
      share_work_authorization: input.shareWorkAuthorization === true,
      share_linkedin: input.shareLinkedin === true,
    } as TablesInsert<"role_applications">)
    .select("id");
  if (error) {
    console.error("applyToRole failed:", error.code, error.message);
    return { ok: false, error: applicationError(error), applied: error.code === "23505" || undefined };
  }
  if (!data?.length) return { ok: false, error: "Couldn't send your application. Please try again." };
  kickEmailWorker();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
