"use server";

import { revalidatePath } from "next/cache";
import { getMembership, getViewer, teamBlockMessage } from "@/lib/auth";
import { kickEmailWorker } from "@/lib/email/worker";
import { cleanIntroNote, isIntroInterest, type IntroKind } from "@/lib/intros";
import { RESUME_BUCKET, RESUME_SIGNED_URL_TTL } from "@/lib/resumes";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Intro requests (public.intro_requests). Investors ask for an intro, students
// say they're interested; the startup's team accepts or answers "Not now". The
// database builds the requester's summary, enforces one open request per
// person and startup, 10 a day, blocks, and who may answer (RLS + triggers).
// Contact emails come only from intro_contacts() once a request is accepted.

export type IntroActionResult = { ok: true } | { ok: false; error: string };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";

/** A database refusal, in words. */
function introError(error: { code?: string; hint?: string | null; message?: string }, fallback: string): string {
  switch (error.hint) {
    case "rate_limit":
      return "You've sent 10 requests today. Try again tomorrow.";
    case "blocked":
      return "This startup isn't taking requests from you.";
    case "profile_missing":
      return "Finish your profile first, then send it.";
    case "already_answered":
      return "This request has already been answered.";
  }
  if (error.code === "23505") return "You already have an open request with this startup.";
  if (error.code === "42501") return "You can't send a request to this startup.";
  return fallback;
}

export type IntroRequestInput = {
  startupId: string;
  kind: IntroKind;
  interest?: string | null;
  note?: string | null;
  shareResume?: boolean;
  shareLinkedin?: boolean;
};

/** Send an intro request (investor) or an expression of interest (student). */
export async function requestIntro(input: IntroRequestInput): Promise<IntroActionResult> {
  if (!input || !isUuid(input.startupId) || (input.kind !== "intro" && input.kind !== "interest")) {
    return { ok: false, error: "That startup couldn't be found." };
  }
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };

  // The database checks approval and verification again.
  if (input.kind === "intro" && !viewer.roles.includes("investor")) {
    return { ok: false, error: "Intro requests are for approved investors. You can apply in Settings." };
  }
  if (input.kind === "interest" && !viewer.roles.includes("student")) {
    return { ok: false, error: "This is for verified students. You can add the role in Settings." };
  }
  const interest = input.kind === "interest" ? input.interest : null;
  if (input.kind === "interest" && !isIntroInterest(interest)) {
    return { ok: false, error: "Choose what you're interested in." };
  }
  const note = cleanIntroNote(input.note);
  if (!note.ok) return { ok: false, error: note.error };

  const membership = await getMembership(viewer.id);
  if (membership?.startupId === input.startupId) {
    return { ok: false, error: "This is your own startup." };
  }

  const supabase = await createClient();
  const student = input.kind === "interest";
  const { error } = await supabase.from("intro_requests").insert({
    startup_id: input.startupId,
    kind: input.kind,
    interest: student ? interest : null,
    note: note.note,
    share_resume: student && input.shareResume === true,
    share_linkedin: student && input.shareLinkedin === true,
  });
  if (error) {
    console.error("requestIntro failed:", error.code, error.message);
    return { ok: false, error: introError(error, "Couldn't send it. Please try again.") };
  }
  kickEmailWorker();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Accept a request, or answer "Not now" (status declined). Team members only. */
export async function answerIntro(requestId: string, accept: boolean): Promise<IntroActionResult> {
  if (!isUuid(requestId) || typeof accept !== "boolean") return { ok: false, error: "That request couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (!membership) return { ok: false, error: "Only the startup's team can answer requests." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("intro_requests")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("id", requestId)
    .eq("startup_id", membership.startupId)
    .eq("status", "pending")
    .select("id");
  if (error) {
    console.error("answerIntro failed:", error.code, error.message);
    return { ok: false, error: introError(error, "Couldn't save your answer. Please try again.") };
  }
  if (!data?.length) return { ok: false, error: "This request has already been answered." };
  kickEmailWorker();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

const BLOCKED_NOT_CLOSED = "Blocked, but couldn't close their open requests. Please try again.";

/**
 * Block a requester from the startup: no new requests or applications from
 * them. Everything they still have waiting here is closed: pending requests are
 * answered "Not now" and open role applications become not a fit (blockApplicant
 * in applicants.ts does the same). Team members only.
 */
export async function blockRequester(requestId: string): Promise<IntroActionResult> {
  if (!isUuid(requestId)) return { ok: false, error: "That request couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (!membership) return { ok: false, error: "Only the startup's team can block people." };

  const supabase = await createClient();
  const { data: request, error: loadError } = await supabase
    .from("intro_requests")
    .select("requester_id, status")
    .eq("id", requestId)
    .eq("startup_id", membership.startupId)
    .maybeSingle();
  if (loadError || !request) {
    if (loadError) console.error("blockRequester load failed:", loadError.code, loadError.message);
    return { ok: false, error: "That request couldn't be found." };
  }
  const { error } = await supabase
    .from("startup_blocks")
    .insert({ startup_id: membership.startupId, blocked_user_id: request.requester_id });
  if (error && error.code !== "23505") {
    console.error("blockRequester failed:", error.code, error.message);
    return { ok: false, error: "Couldn't block them. Please try again." };
  }
  // Close everything still waiting from them at this startup, not only this request:
  // pending intro requests are declined and open role applications become not a fit.
  const { error: requestsError } = await supabase
    .from("intro_requests")
    .update({ status: "declined" })
    .eq("startup_id", membership.startupId)
    .eq("requester_id", request.requester_id)
    .eq("status", "pending");
  if (requestsError) {
    console.error("blockRequester declining requests failed:", requestsError.code, requestsError.message);
    revalidatePath("/dashboard", "layout");
    return { ok: false, error: BLOCKED_NOT_CLOSED };
  }
  const { error: applicationsError } = await supabase
    .from("role_applications")
    .update({ status: "not_a_fit" })
    .eq("startup_id", membership.startupId)
    .eq("applicant_id", request.requester_id)
    .in("status", ["new", "reviewing"]);
  revalidatePath("/dashboard", "layout");
  if (applicationsError) {
    console.error("blockRequester closing applications failed:", applicationsError.code, applicationsError.message);
    return { ok: false, error: BLOCKED_NOT_CLOSED };
  }
  return { ok: true };
}

export type SharedResumeResult = { ok: true; url: string; filename: string } | { ok: false; error: string };

/**
 * A 60-second link to the resume a student shared with this request. Only the
 * startup's team gets one, and only while the request shares it (the storage
 * policy checks the same with private.can_read_shared_resume).
 */
export async function getSharedResumeUrl(requestId: string): Promise<SharedResumeResult> {
  if (!isUuid(requestId)) return { ok: false, error: "That request couldn't be found." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("intro_shared_resume", { target_request_id: requestId });
  const shared = data?.[0];
  if (error || !shared) {
    if (error) console.error("intro_shared_resume failed:", error.code, error.message);
    return { ok: false, error: "This resume isn't available." };
  }
  const { data: signed, error: signError } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(shared.resume_path, RESUME_SIGNED_URL_TTL, { download: shared.resume_name || "resume.pdf" });
  if (signError || !signed?.signedUrl) {
    if (signError) console.error("Signing a shared resume failed:", signError.message);
    return { ok: false, error: "Couldn't open the resume. Please try again." };
  }
  return { ok: true, url: signed.signedUrl, filename: shared.resume_name || "resume.pdf" };
}
