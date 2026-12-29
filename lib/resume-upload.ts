"use client";

import {
  finishResumeUpload,
  prepareResumeUpload,
  removeResume,
  type ResumeActionState,
} from "@/app/actions/resumes";
import { RESUME_BUCKET, RESUME_MAX_BYTES, RESUME_MIME } from "@/lib/resumes";
import { loadClient } from "@/lib/supabase/lazy";

// Browser side of a resume upload. The file goes straight from the browser to
// the private `resumes` bucket (owner-only insert policy, server-issued path),
// because Vercel caps Function request bodies at 4.5 MB and resumes may be
// 5 MB. The server then verifies the stored object before saving it.
// Never throws: transport failures come back as an error state.

const FAILED = "Couldn't upload your resume. Please try again.";

export async function uploadResumeFile(file: File): Promise<ResumeActionState> {
  if (file.size === 0) return { status: "error", message: "Choose a PDF file to upload." };
  if (file.size > RESUME_MAX_BYTES) {
    return { status: "error", message: "That file is over 5 MB. Export a smaller PDF and upload it again." };
  }
  try {
    const ticket = await prepareResumeUpload();
    if (!ticket.ok) return { status: "error", message: ticket.error };

    const { error } = await (await loadClient())
      .storage.from(RESUME_BUCKET)
      .upload(ticket.path, file, { contentType: RESUME_MIME, upsert: false });
    if (error) {
      console.error("uploadResumeFile: storage upload failed:", error.message);
      return { status: "error", message: FAILED };
    }

    return await finishResumeUpload(ticket.path, file.name);
  } catch (error) {
    console.error("uploadResumeFile:", error);
    return { status: "error", message: FAILED };
  }
}

export async function removeResumeFile(): Promise<ResumeActionState> {
  try {
    return await removeResume({ status: "idle" });
  } catch (error) {
    console.error("removeResumeFile:", error);
    return { status: "error", message: "Couldn't remove your resume. Please try again." };
  }
}
