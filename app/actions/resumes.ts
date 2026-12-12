"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import {
  RESUME_BUCKET,
  RESUME_MAX_BYTES,
  RESUME_SIGNED_URL_TTL,
  isOwnResumePath,
  newResumePath,
  sanitizeResumeFilename,
  sniffPdf,
} from "@/lib/resumes";
import { createClient } from "@/lib/supabase/server";

// Private student resume uploads, removals, and 60-second signed downloads
// (private bucket `resumes`, owner-only RLS). Never overwrites existing files:
// the browser uploads to a fresh random path (prepareResumeUpload), then
// finishResumeUpload verifies size and PDF magic bytes (`%PDF-`) on the server,
// points student_profiles at it, and deletes the user's other resume files.
// Client code calls these through uploadResumeFile (lib/resume-upload.ts).

export type ResumeActionState = {
  status: "idle" | "ok" | "error";
  message?: string;
  resumeName?: string | null;
  resumeUploadedAt?: string | null;
};

export type SignedResumeUrlResult =
  | { ok: true; url: string; filename: string }
  | { ok: false; error: string };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";
const TOO_BIG = "That file is over 5 MB. Export a smaller PDF and upload it again.";
const WRONG_TYPE = "That file isn't a valid PDF. Upload a PDF file (up to 5 MB).";

export type ResumeUploadTicket = { ok: true; path: string } | { ok: false; error: string };

/**
 * Step 1 of a resume upload: check the session and the student profile, then
 * hand back a fresh `<uid>/resume-<16 hex>.pdf` path. The browser uploads the
 * file straight to the private bucket (owner-only insert policy), because a
 * 5 MB body is over Vercel's 4.5 MB Function request limit.
 */
export async function prepareResumeUpload(): Promise<ResumeUploadTicket> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };

  const supabase = await createClient();
  const { data: existing, error } = await supabase
    .from("student_profiles")
    .select("user_id")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (error) {
    console.error("prepareResumeUpload: loading student profile failed:", error.code, error.message);
    return { ok: false, error: "Couldn't upload your resume. Please try again." };
  }
  if (!existing) {
    return { ok: false, error: "Save your basic student profile first, then upload your resume." };
  }
  return { ok: true, path: newResumePath(viewer.id) };
}

/**
 * Step 2 of a resume upload, after the browser has put the file at `path`:
 * re-check ownership, read the object back and verify size and PDF magic bytes
 * (`%PDF-`) on the server, point student_profiles at it, then delete every
 * other resume file in the user's folder (the previous one and any orphans
 * left by an interrupted upload, which would otherwise count toward the cap).
 */
export async function finishResumeUpload(path: string, rawName: string): Promise<ResumeActionState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };
  if (typeof path !== "string" || !isOwnResumePath(viewer.id, path)) {
    return { status: "error", message: "Couldn't upload your resume. Please try again." };
  }

  const supabase = await createClient();
  const bucket = supabase.storage.from(RESUME_BUCKET);

  const { data: blob, error: downloadError } = await bucket.download(path);
  if (downloadError || !blob) {
    console.error("finishResumeUpload: reading uploaded file failed:", downloadError?.message);
    return { status: "error", message: "Couldn't upload your resume. Please try again." };
  }
  const rejectWith = async (message: string): Promise<ResumeActionState> => {
    const { error } = await bucket.remove([path]);
    if (error) console.error("finishResumeUpload: removing rejected file failed:", error.message);
    return { status: "error", message };
  };
  if (blob.size === 0) return rejectWith(WRONG_TYPE);
  if (blob.size > RESUME_MAX_BYTES) return rejectWith(TOO_BIG);
  if (!sniffPdf(new Uint8Array(await blob.slice(0, 5).arrayBuffer()))) return rejectWith(WRONG_TYPE);

  const { data: existing, error: loadError } = await supabase
    .from("student_profiles")
    .select("user_id, resume_path")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (loadError || !existing) {
    if (loadError) console.error("finishResumeUpload: loading student profile failed:", loadError.code, loadError.message);
    return rejectWith(
      existing === null && !loadError
        ? "Save your basic student profile first, then upload your resume."
        : "Couldn't save your resume. Please try again.",
    );
  }

  const resumeName = sanitizeResumeFilename(typeof rawName === "string" ? rawName : "");
  const uploadedAt = new Date().toISOString();
  const { data: updated, error: updateError } = await supabase
    .from("student_profiles")
    .update({ resume_path: path, resume_name: resumeName, resume_uploaded_at: uploadedAt })
    .eq("user_id", viewer.id)
    .select("user_id");
  if (updateError || !updated || updated.length === 0) {
    console.error("finishResumeUpload: saving resume metadata failed:", updateError?.code, updateError?.message);
    return rejectWith("Couldn't save your resume. Please try again.");
  }

  await sweepResumes(supabase, viewer.id, path);

  revalidatePath("/dashboard", "layout");
  revalidatePath("/onboarding");
  return {
    status: "ok",
    message: existing.resume_path ? "Resume replaced." : "Resume uploaded.",
    resumeName,
    resumeUploadedAt: uploadedAt,
  };
}

/** Delete every resume file in the user's folder except `keep` (null: delete all). */
async function sweepResumes(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  keep: string | null,
) {
  const bucket = supabase.storage.from(RESUME_BUCKET);
  const folder = userId.toLowerCase();
  const { data: files, error } = await bucket.list(folder, { limit: 100 });
  if (error) {
    console.error("sweepResumes: listing files failed:", error.message);
    return;
  }
  const stale = (files ?? [])
    .map((file) => `${folder}/${file.name}`)
    .filter((name) => name !== keep && isOwnResumePath(userId, name));
  if (stale.length === 0) return;
  const { error: removeError } = await bucket.remove(stale);
  if (removeError) console.error("sweepResumes: removing old files failed:", removeError.message);
}

/** Remove the signed-in student's private PDF resume from Storage and profile metadata. */
export async function removeResume(_prev: ResumeActionState, formData?: FormData): Promise<ResumeActionState> {
  void formData;
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };

  const supabase = await createClient();
  const { data: existing, error: loadError } = await supabase
    .from("student_profiles")
    .select("user_id, resume_path")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (loadError) {
    console.error("removeResume: loading student profile failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't remove your resume. Please try again." };
  }
  if (!existing || !existing.resume_path) {
    await sweepResumes(supabase, viewer.id, null);
    return { status: "ok", message: "Resume removed.", resumeName: null, resumeUploadedAt: null };
  }

  // Clear DB reference first so UI never points at a deleted file.
  const { data: updated, error: updateError } = await supabase
    .from("student_profiles")
    .update({
      resume_path: null,
      resume_name: null,
      resume_uploaded_at: null,
    })
    .eq("user_id", viewer.id)
    .select("user_id");
  if (updateError || !updated || updated.length === 0) {
    console.error("removeResume: clearing resume metadata failed:", updateError?.code, updateError?.message);
    return { status: "error", message: "Couldn't remove your resume. Please try again." };
  }

  await sweepResumes(supabase, viewer.id, null);

  revalidatePath("/dashboard", "layout");
  revalidatePath("/onboarding");
  return { status: "ok", message: "Resume removed.", resumeName: null, resumeUploadedAt: null };
}

/**
 * Create a short-lived (60s) signed URL for the signed-in student's own resume.
 * Verifies session ownership and strict `<uid>/resume-<16 hex>.pdf` path prefix.
 */
export async function getResumeSignedUrl(): Promise<SignedResumeUrlResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_profiles")
    .select("resume_path, resume_name")
    .eq("user_id", viewer.id)
    .maybeSingle();
  if (error) {
    console.error("getResumeSignedUrl: loading student profile failed:", error.code, error.message);
    return { ok: false, error: "Couldn't open your resume. Please try again." };
  }
  if (!data?.resume_path || !isOwnResumePath(viewer.id, data.resume_path)) {
    return { ok: false, error: "No resume uploaded yet." };
  }

  const filename = data.resume_name || "resume.pdf";
  const { data: signed, error: signError } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(data.resume_path, RESUME_SIGNED_URL_TTL, { download: filename });
  if (signError || !signed?.signedUrl) {
    console.error("getResumeSignedUrl: signing failed:", signError?.message);
    return { ok: false, error: "Couldn't create a download link. Please try again." };
  }

  return { ok: true, url: signed.signedUrl, filename };
}
