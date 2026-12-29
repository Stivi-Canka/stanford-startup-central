"use server";

import { revalidatePath } from "next/cache";
import { getMembership, getViewer, teamBlockMessage } from "@/lib/auth";
import { kickEmailWorker } from "@/lib/email/worker";
import { RESUME_BUCKET, RESUME_SIGNED_URL_TTL } from "@/lib/resumes";
import { isApplicationStatus } from "@/lib/roles";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// The startup's side of role applications (public.role_applications): the team
// moves an application through New, Reviewing, Contacted and Not a fit, opens a
// shared resume, and blocks an applicant. RLS lets only team members update the
// status column; the database records who changed it and notifies the applicant
// when they're contacted or marked not a fit. Contact emails come only from
// application_contacts() once an application is contacted.

export type ApplicantActionResult = { ok: true } | { ok: false; error: string };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";
const NOT_FOUND = "That application couldn't be found.";

/** Change an application's status. Team members only. */
export async function setApplicationStatus(applicationId: string, status: string): Promise<ApplicantActionResult> {
  if (!isUuid(applicationId)) return { ok: false, error: NOT_FOUND };
  if (!isApplicationStatus(status)) return { ok: false, error: "Choose a status." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (!membership) return { ok: false, error: "Only the startup's team can review applications." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("role_applications")
    .update({ status })
    .eq("id", applicationId)
    .eq("startup_id", membership.startupId)
    .select("id");
  if (error) {
    console.error("setApplicationStatus failed:", error.code, error.message);
    if (error.code === "42501") return { ok: false, error: "Only the startup's team can review applications." };
    return { ok: false, error: "Couldn't save the status. Please try again." };
  }
  if (!data?.length) return { ok: false, error: NOT_FOUND };
  kickEmailWorker();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export type ApplicationResumeResult = { ok: true; url: string; filename: string } | { ok: false; error: string };

/**
 * A 60-second link to the resume an applicant shared. Only the startup's team
 * gets one, and only while the application shares it and isn't marked not a
 * fit (application_shared_resume and the storage policy check the same).
 */
export async function getApplicationResumeUrl(applicationId: string): Promise<ApplicationResumeResult> {
  if (!isUuid(applicationId)) return { ok: false, error: NOT_FOUND };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const membership = await getMembership(viewer.id);
  if (!membership) return { ok: false, error: "This resume isn't available." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("application_shared_resume", { target_application_id: applicationId });
  const shared = data?.[0];
  if (error || !shared) {
    if (error) console.error("application_shared_resume failed:", error.code, error.message);
    return { ok: false, error: "This resume isn't available." };
  }
  const filename = shared.resume_name || "resume.pdf";
  const { data: signed, error: signError } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(shared.resume_path, RESUME_SIGNED_URL_TTL, { download: filename });
  if (signError || !signed?.signedUrl) {
    if (signError) console.error("Signing an applicant's resume failed:", signError.message);
    return { ok: false, error: "Couldn't open the resume. Please try again." };
  }
  return { ok: true, url: signed.signedUrl, filename };
}

const BLOCKED_NOT_CLOSED = "Blocked, but couldn't close their open requests. Please try again.";

/**
 * After blocking someone, close what they still have waiting at the startup:
 * applications that are new or reviewing become not a fit (which also ends
 * access to a shared resume) and pending intro requests are declined. Returns
 * true when either update failed. Kept private: a "use server" export would be
 * callable from the browser. blockRequester (intros.ts) does the same.
 */
async function closeOpenFromPerson(
  supabase: Awaited<ReturnType<typeof createClient>>,
  startupId: string,
  personId: string,
): Promise<boolean> {
  const { error: applicationsError } = await supabase
    .from("role_applications")
    .update({ status: "not_a_fit" })
    .eq("startup_id", startupId)
    .eq("applicant_id", personId)
    .in("status", ["new", "reviewing"]);
  if (applicationsError) {
    console.error("Closing a blocked person's applications failed:", applicationsError.code, applicationsError.message);
    return true;
  }
  const { error: requestsError } = await supabase
    .from("intro_requests")
    .update({ status: "declined" })
    .eq("startup_id", startupId)
    .eq("requester_id", personId)
    .eq("status", "pending");
  if (requestsError) {
    console.error("Closing a blocked person's requests failed:", requestsError.code, requestsError.message);
    return true;
  }
  return false;
}

/**
 * Block an applicant from the startup: no more applications or requests from
 * them. Everything they still have waiting here (applications that are new or
 * reviewing, pending intro requests) is closed. Team members only.
 */
export async function blockApplicant(applicationId: string): Promise<ApplicantActionResult> {
  if (!isUuid(applicationId)) return { ok: false, error: NOT_FOUND };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { ok: false, error: blocked };
  const membership = await getMembership(viewer.id);
  if (!membership) return { ok: false, error: "Only the startup's team can block people." };

  const supabase = await createClient();
  const { data: application, error: loadError } = await supabase
    .from("role_applications")
    .select("applicant_id, status")
    .eq("id", applicationId)
    .eq("startup_id", membership.startupId)
    .maybeSingle();
  if (loadError || !application) {
    if (loadError) console.error("blockApplicant load failed:", loadError.code, loadError.message);
    return { ok: false, error: NOT_FOUND };
  }
  if (application.applicant_id === viewer.id) return { ok: false, error: "You can't block yourself." };

  const { error } = await supabase
    .from("startup_blocks")
    .insert({ startup_id: membership.startupId, blocked_user_id: application.applicant_id });
  if (error && error.code !== "23505") {
    console.error("blockApplicant failed:", error.code, error.message);
    return { ok: false, error: "Couldn't block them. Please try again." };
  }
  // Close everything still waiting from them at this startup, not only this application.
  const closeError = await closeOpenFromPerson(supabase, membership.startupId, application.applicant_id);
  if (closeError) {
    revalidatePath("/dashboard", "layout");
    return { ok: false, error: BLOCKED_NOT_CLOSED };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
