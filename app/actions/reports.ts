"use server";

import { getViewer } from "@/lib/auth";
import { REPORT_NOTE_MAX, isReportReason, isReportTarget, type ReportReason, type ReportTarget } from "@/lib/intros";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Reports (public.reports): anyone signed in can report a startup, an update or
// an intro request they can see, once each, at most 10 a day. Reports wait in
// the moderation queue (Milestone 6); reporters only ever see their own.

export type ReportResult = { ok: true } | { ok: false; error: string; signIn?: boolean };

export async function createReport(input: {
  target: ReportTarget;
  targetId: string;
  reason: ReportReason;
  note?: string | null;
}): Promise<ReportResult> {
  if (!input || !isReportTarget(input.target) || !isUuid(input.targetId)) {
    return { ok: false, error: "That couldn't be found." };
  }
  if (!isReportReason(input.reason)) return { ok: false, error: "Choose a reason." };
  if (input.note != null && typeof input.note !== "string") return { ok: false, error: "Write the note as text." };
  const note = (input.note ?? "").replace(/\r\n?/g, "\n").trim() || null;
  if (note && Array.from(note).length > REPORT_NOTE_MAX) {
    return { ok: false, error: `Keep the note under ${REPORT_NOTE_MAX} characters.` };
  }
  if (note && /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note)) {
    return { ok: false, error: "Remove the unusual characters from the note." };
  }

  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Sign in to report this.", signIn: true };

  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    target_kind: input.target,
    startup_id: input.target === "startup" ? input.targetId : null,
    update_id: input.target === "update" ? input.targetId : null,
    intro_request_id: input.target === "intro_request" ? input.targetId : null,
    reason: input.reason,
    note,
  });
  if (error) {
    // 23505: already reported, which is the outcome they wanted.
    if (error.code === "23505") return { ok: true };
    console.error("createReport failed:", error.code, error.message);
    if (error.hint === "rate_limit") return { ok: false, error: "You've sent 10 reports today. Try again tomorrow." };
    return { ok: false, error: "Couldn't send the report. Please try again." };
  }
  return { ok: true };
}
