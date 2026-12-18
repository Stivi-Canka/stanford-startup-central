"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { FOLLOW_NOTE_MAX, isPipelineStage } from "@/lib/intros";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Private notes and a pipeline stage on a followed startup (columns on
// public.follows). RLS keeps follows to their owner, so founders never see them.

export type NoteResult = { ok: true; savedAt: string } | { ok: false; error: string };

export async function saveFollowNote(startupId: string, rawNote: string, rawStage: string): Promise<NoteResult> {
  if (!isUuid(startupId)) return { ok: false, error: "That startup couldn't be found." };
  if (typeof rawNote !== "string" || typeof rawStage !== "string") return { ok: false, error: "Couldn't read the note." };
  const note = rawNote.replace(/\r\n?/g, "\n").trim() || null;
  if (note && Array.from(note).length > FOLLOW_NOTE_MAX) {
    return { ok: false, error: `Keep notes under ${FOLLOW_NOTE_MAX.toLocaleString("en-US")} characters.` };
  }
  if (note && /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note)) {
    return { ok: false, error: "Remove the unusual characters from the note." };
  }
  const stage = rawStage === "" ? null : rawStage;
  if (stage !== null && !isPipelineStage(stage)) return { ok: false, error: "Choose a stage from the list." };

  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Your session has ended. Sign in again, then retry." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .update({ note, pipeline_stage: stage })
    .eq("follower_id", viewer.id)
    .eq("startup_id", startupId)
    .select("notes_updated_at");
  if (error) {
    console.error("saveFollowNote failed:", error.code, error.message);
    return { ok: false, error: "Couldn't save your notes." };
  }
  if (!data?.length) return { ok: false, error: "Follow this startup to keep notes on it." };
  revalidatePath("/dashboard", "layout");
  return { ok: true, savedAt: data[0].notes_updated_at ?? new Date().toISOString() };
}
