"use server";

import { revalidatePath } from "next/cache";
import { checkEventAnswers } from "@/components/events/answers";
import { getViewer } from "@/lib/auth";
import { applicationsOpen, eventEndMs, isEventRole, parseQuestions, type EventRole } from "@/lib/events";
import { isUuid } from "@/lib/startups";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Applying to a club event (public.event_applications). The database fills in
// the applicant, their startup (founders) or profile summary (students and
// investors, LinkedIn only when shared), the event's title and the status, and
// enforces a published event with applications open, an eligible role, the
// answers, one application per person per event, one founder application per
// startup per event and 10 a day (RLS + the event_applications_prepare trigger).

export type ApplyToEventInput = {
  eventId: string;
  asRole: string;
  answers: Record<string, unknown>;
  shareLinkedin?: boolean;
};

export type ApplyToEventResult =
  | { ok: true; status: string; createdAt: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";

const PROFILE_MISSING: Record<EventRole, string> = {
  founder: "List your startup first, then apply.",
  student: "Finish your student profile first, then apply.",
  investor: "Finish your investor profile first, then apply.",
};

/** A database refusal, in words. */
function eventApplicationError(
  error: { code?: string; hint?: string | null; message?: string },
  asRole: EventRole,
): string {
  switch (error.hint) {
    case "closed":
      return "Applications for this event are closed.";
    case "not_eligible":
      return "This event isn't open to that role.";
    case "rate_limit":
      return "You've sent 10 applications today. Try again tomorrow.";
    case "invalid_answers":
      return "Some answers couldn't be saved. Check them and try again.";
    case "missing_answers":
      return "Answer the required questions.";
    case "profile_missing":
      return PROFILE_MISSING[asRole];
    case "already_applied_for_startup":
      return "A teammate already applied for your startup.";
  }
  if (error.code === "23505") {
    // The unique index on (event, startup) for founder applications, if two teammates race.
    if (error.message?.includes("one_per_startup")) return "A teammate already applied for your startup.";
    return "You already applied to this event.";
  }
  if (error.code === "42501") return "You can't apply to this event.";
  return "Couldn't send your application. Please try again.";
}

/** Apply to an event as one of the roles the viewer holds and the event accepts. */
export async function applyToEvent(input: ApplyToEventInput): Promise<ApplyToEventResult> {
  if (!input || typeof input !== "object" || !isUuid(input.eventId)) {
    return { ok: false, error: "That event couldn't be found." };
  }
  if (!isEventRole(input.asRole)) return { ok: false, error: "Choose who you're applying as." };
  const asRole = input.asRole;
  const eventId = input.eventId.toLowerCase();

  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: SIGNED_OUT };
  // Roles are a preference, not authorization: the database checks the profile or team.
  if (!viewer.roles.includes(asRole)) {
    return { ok: false, error: "Add that role to your account in Settings, then apply." };
  }

  const supabase = await createClient();
  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, published, applications_open, applications_close_at, eligible_roles, questions, starts_at, ends_at")
    .eq("id", eventId)
    .eq("published", true)
    .maybeSingle();
  if (eventError) {
    console.error("applyToEvent: loading the event failed:", eventError.code, eventError.message);
    return { ok: false, error: "Couldn't send your application. Please try again." };
  }
  if (!event) return { ok: false, error: "That event couldn't be found." };

  // createClient() has awaited io(), so the clock is per request.
  const nowMs = Date.now();
  const end = eventEndMs(event);
  if (Number.isFinite(end) && end < nowMs) return { ok: false, error: "This event has ended." };
  if (!applicationsOpen(event, nowMs)) return { ok: false, error: "Applications for this event are closed." };
  if (!event.eligible_roles.includes(asRole)) return { ok: false, error: "This event isn't open to that role." };

  const checked = checkEventAnswers(parseQuestions(event.questions), input.answers);
  if (!checked.ok) return { ok: false, error: checked.error, fieldErrors: checked.fieldErrors };

  const row: TablesInsert<"event_applications"> = {
    event_id: eventId,
    as_role: asRole,
    answers: checked.answers,
    share_linkedin: asRole !== "founder" && input.shareLinkedin === true,
  };
  const { data, error } = await supabase.from("event_applications").insert(row).select("status, created_at").single();
  if (error) {
    console.error("applyToEvent failed:", error.code, error.message);
    return { ok: false, error: eventApplicationError(error, asRole) };
  }
  if (!data) return { ok: false, error: "Couldn't send your application. Please try again." };

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard", "layout");
  return { ok: true, status: data.status, createdAt: data.created_at };
}
