"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { pacificLocalToIso } from "@/components/admin/event-time";
import { getAdmin } from "@/lib/admin";
import { kickEmailWorker } from "@/lib/email/worker";
import {
  EVENT_CAPACITY_MAX,
  EVENT_DESCRIPTION_MAX,
  EVENT_LOCATION_MAX,
  EVENT_QUESTION_LABEL_MAX,
  EVENT_QUESTIONS_MAX,
  EVENT_TITLE_MAX,
  REVIEW_NOTE_MAX,
  isEventApplicationStatus,
  isEventKind,
  isEventRole,
  parseQuestions,
  type EventApplicationStatus,
  type EventKind,
  type EventQuestion,
  type EventRole,
} from "@/lib/events";
import { invalidateEvents } from "@/lib/events-cache";
import { cleanMultiLine, cleanSingleLine, codePointLength, hasControlCharacters } from "@/lib/profiles";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Admin event management (Milestone 6): create, edit and delete events, change
// an application's status and keep your own score and note on it. Every action
// starts with getAdmin() (the admin allowlist), validates its input against the
// same rules as the database (events CHECK constraints and
// private.valid_event_questions) and checks that a write touched a row. RLS
// (private.is_admin) is the final guard, and triggers record every write in
// admin_audit_logs.
//
// Status and review saves don't revalidate the applications page: it reads
// through admin_event_applications(), which logs every read, so the list keeps
// its own state instead of re-reading after each click. saveReview re-reads
// just that application's reviews and returns them, so the row shows every
// reviewer's latest score and note.

const NOT_ALLOWED = "Not allowed.";
const CHECK_FIELDS = "Check the messages next to the fields.";

export type EventField =
  | "title"
  | "kind"
  | "startsAt"
  | "endsAt"
  | "location"
  | "capacity"
  | "description"
  | "eligibleRoles"
  | "questions"
  | "applicationsCloseAt";

export type EventQuestionInput = { id?: string | null; label: string; required: boolean; long: boolean };

/** What the event form sends: text values as typed ("" for empty). */
export type EventInput = {
  title: string;
  kind: string;
  /** datetime-local values in Stanford time. */
  startsAt: string;
  endsAt: string;
  location: string;
  capacity: string;
  description: string;
  eligibleRoles: string[];
  questions: EventQuestionInput[];
  applicationsOpen: boolean;
  applicationsCloseAt: string;
  published: boolean;
};

export type EventActionResult =
  | { ok: true; id: string; questions: EventQuestion[] }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<EventField, string>>;
      /** Messages for question rows, by index. */
      questionErrors?: Record<number, string>;
    };

export type SimpleResult = { ok: true } | { ok: false; error: string };

type EventValues = {
  title: string;
  kind: EventKind;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  capacity: number | null;
  description: string | null;
  eligible_roles: EventRole[];
  questions: EventQuestion[];
  applications_open: boolean;
  applications_close_at: string | null;
  published: boolean;
};

/** A database refusal, in words. */
function eventError(error: { code?: string; hint?: string | null }, fallback: string): string {
  if (error.code === "23514") {
    return "Some details weren't accepted. Check the dates, the eligible roles and the questions, then try again.";
  }
  if (error.code === "42501") return NOT_ALLOWED;
  return fallback;
}

const text = (v: unknown) => (typeof v === "string" ? v : "");

/** The readable start of a question id, from its label: [a-z0-9_]{1,31}, no trailing underscore. */
function questionIdFrom(label: string): string {
  const base = label
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 31)
    .replace(/_+$/g, "");
  return base || "question";
}

/**
 * A fresh id for a new question: its label's start plus 8 random hex
 * characters (40 characters at most, [a-z0-9_]). Answers are stored by
 * question id, so an id is never reused, even after a question is removed and
 * another with the same words is added.
 */
function newQuestionId(label: string, taken: Set<string>): string {
  for (;;) {
    const id = `${questionIdFrom(label)}_${randomBytes(4).toString("hex")}`;
    if (!taken.has(id)) return id;
  }
}

const QUESTION_ID = /^[a-z0-9_]{1,40}$/;

/**
 * Check the event form against the events constraints. `existingIds` are the
 * ids of the event's saved questions: only those are kept (so a form can't
 * bring back an old id), and every other question gets a new id.
 */
function validateEvent(input: EventInput, existingIds: ReadonlySet<string>):
  | { ok: true; values: EventValues }
  | { ok: false; fieldErrors: Partial<Record<EventField, string>>; questionErrors: Record<number, string> } {
  const errors: Partial<Record<EventField, string>> = {};
  const questionErrors: Record<number, string> = {};

  const title = cleanSingleLine(text(input?.title));
  if (!title) errors.title = "Give the event a title.";
  else if (codePointLength(title) > EVENT_TITLE_MAX) errors.title = `Keep the title to ${EVENT_TITLE_MAX} characters.`;
  else if (hasControlCharacters(title)) errors.title = "Remove the unusual characters from the title.";

  const kind = input?.kind;
  if (!isEventKind(kind)) errors.kind = "Choose the kind of event.";

  const startsRaw = text(input?.startsAt).trim();
  const startsAt = startsRaw ? pacificLocalToIso(startsRaw) : null;
  if (!startsRaw) errors.startsAt = "Choose when the event starts.";
  else if (!startsAt) errors.startsAt = "Enter a real date and time.";

  const endsRaw = text(input?.endsAt).trim();
  const endsAt = endsRaw ? pacificLocalToIso(endsRaw) : null;
  if (endsRaw && !endsAt) errors.endsAt = "Enter a real date and time.";
  else if (startsAt && endsAt && Date.parse(endsAt) < Date.parse(startsAt)) {
    errors.endsAt = "The event can't end before it starts.";
  }

  const location = cleanSingleLine(text(input?.location));
  if (codePointLength(location) > EVENT_LOCATION_MAX) {
    errors.location = `Keep the location to ${EVENT_LOCATION_MAX} characters.`;
  } else if (hasControlCharacters(location)) errors.location = "Remove the unusual characters from the location.";

  const capacityRaw = text(input?.capacity).replace(/[\s,]/g, "");
  let capacity: number | null = null;
  if (capacityRaw) {
    const n = /^\d{1,6}$/.test(capacityRaw) ? Number(capacityRaw) : NaN;
    if (!Number.isInteger(n) || n < 1 || n > EVENT_CAPACITY_MAX) {
      errors.capacity = `Enter a whole number from 1 to ${EVENT_CAPACITY_MAX.toLocaleString("en-US")}, or leave it empty.`;
    } else capacity = n;
  }

  const description = cleanMultiLine(text(input?.description));
  if (codePointLength(description) > EVENT_DESCRIPTION_MAX) {
    errors.description = `Keep the description to ${EVENT_DESCRIPTION_MAX.toLocaleString("en-US")} characters.`;
  } else if (hasControlCharacters(description, true)) {
    errors.description = "Remove the unusual characters from the description.";
  }

  const roles = Array.isArray(input?.eligibleRoles) ? input.eligibleRoles : [];
  const eligible = [...new Set(roles.filter(isEventRole))];
  if (eligible.length === 0 || eligible.length !== new Set(roles).size) {
    errors.eligibleRoles = "Choose at least one group who can apply.";
  }

  const rawQuestions = Array.isArray(input?.questions) ? input.questions : [];
  const questions: EventQuestion[] = [];
  if (rawQuestions.length > EVENT_QUESTIONS_MAX) {
    errors.questions = `Ask up to ${EVENT_QUESTIONS_MAX} questions.`;
  } else {
    // Existing questions keep their ids when edited (answers are stored by
    // id); new ones get a fresh id that was never used.
    const taken = new Set<string>(existingIds);
    const used = new Set<string>();
    const kept = rawQuestions.map((q) => {
      const id =
        typeof q?.id === "string" && QUESTION_ID.test(q.id) && existingIds.has(q.id) && !used.has(q.id) ? q.id : null;
      if (id) used.add(id);
      return id;
    });
    rawQuestions.forEach((q, i) => {
      const label = cleanSingleLine(text(q?.label));
      if (!label) questionErrors[i] = "Write the question, or remove it.";
      else if (codePointLength(label) > EVENT_QUESTION_LABEL_MAX) {
        questionErrors[i] = `Keep questions to ${EVENT_QUESTION_LABEL_MAX} characters.`;
      } else if (hasControlCharacters(label)) questionErrors[i] = "Remove the unusual characters from the question.";
      let id = kept[i];
      if (!id) {
        id = newQuestionId(label, taken);
        taken.add(id);
      }
      questions.push({ id, label, required: q?.required === true, long: q?.long === true });
    });
    if (Object.keys(questionErrors).length > 0) errors.questions = "Check the questions.";
  }

  const closeRaw = text(input?.applicationsCloseAt).trim();
  const closeAt = closeRaw ? pacificLocalToIso(closeRaw) : null;
  if (closeRaw && !closeAt) errors.applicationsCloseAt = "Enter a real date and time.";

  if (Object.keys(errors).length > 0 || !isEventKind(kind) || !startsAt) {
    return { ok: false, fieldErrors: errors, questionErrors };
  }
  return {
    ok: true,
    values: {
      title,
      kind,
      starts_at: startsAt,
      ends_at: endsAt,
      location: location || null,
      capacity,
      description: description || null,
      eligible_roles: eligible,
      questions,
      applications_open: input.applicationsOpen === true,
      applications_close_at: closeAt,
      published: input.published === true,
    },
  };
}

/** Expire every page that shows this event. */
function revalidateEvent(id: string) {
  invalidateEvents();
  revalidatePath("/events");
  revalidatePath(`/events/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${id}`);
}

/** Create an event. Returns its id (the form then opens it for editing). */
export async function createEvent(input: EventInput): Promise<EventActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };
  const checked = validateEvent(input, new Set());
  if (!checked.ok) {
    return { ok: false, error: CHECK_FIELDS, fieldErrors: checked.fieldErrors, questionErrors: checked.questionErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("events").insert(checked.values).select("id, questions").maybeSingle();
  if (error || !data) {
    if (error) console.error("createEvent failed:", error.code, error.message);
    return { ok: false, error: error ? eventError(error, "Couldn't create the event. Please try again.") : NOT_ALLOWED };
  }
  revalidateEvent(data.id);
  return { ok: true, id: data.id, questions: parseQuestions(data.questions) };
}

/** Save changes to an event. */
export async function updateEvent(eventId: string, input: EventInput): Promise<EventActionResult> {
  if (!isUuid(eventId)) return { ok: false, error: "This event couldn't be found." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  // The saved questions' ids: only these may be kept.
  const { data: current, error: currentError } = await supabase
    .from("events")
    .select("questions")
    .eq("id", eventId)
    .maybeSingle();
  if (currentError) {
    console.error("updateEvent (load) failed:", currentError.code, currentError.message);
    return { ok: false, error: "Couldn't save the event. Please try again." };
  }
  if (!current) return { ok: false, error: "This event couldn't be found. It may have been deleted." };
  const existingIds = new Set(parseQuestions(current.questions).map((q) => q.id));

  const checked = validateEvent(input, existingIds);
  if (!checked.ok) {
    return { ok: false, error: CHECK_FIELDS, fieldErrors: checked.fieldErrors, questionErrors: checked.questionErrors };
  }

  const { data, error } = await supabase
    .from("events")
    .update(checked.values)
    .eq("id", eventId)
    .select("id, questions")
    .maybeSingle();
  if (error) {
    console.error("updateEvent failed:", error.code, error.message);
    return { ok: false, error: eventError(error, "Couldn't save the event. Please try again.") };
  }
  if (!data) return { ok: false, error: "This event couldn't be found. It may have been deleted." };
  revalidateEvent(data.id);
  return { ok: true, id: data.id, questions: parseQuestions(data.questions) };
}

/** Delete an event and, through the foreign key, all its applications and reviews. */
export async function deleteEvent(eventId: string): Promise<SimpleResult> {
  if (!isUuid(eventId)) return { ok: false, error: "This event couldn't be found." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  const { data, error } = await supabase.from("events").delete().eq("id", eventId).select("id");
  if (error) {
    console.error("deleteEvent failed:", error.code, error.message);
    return { ok: false, error: eventError(error, "Couldn't delete the event. Please try again.") };
  }
  if (!data?.length) return { ok: false, error: "This event couldn't be found. It may have been deleted already." };
  revalidateEvent(eventId);
  return { ok: true };
}

/**
 * Change an application's status. Accepted, waitlisted and not selected notify
 * the applicant and, for a founder, every teammate on their startup.
 */
export async function setEventApplicationStatus(applicationId: string, status: EventApplicationStatus): Promise<SimpleResult> {
  if (!isUuid(applicationId)) return { ok: false, error: "This application couldn't be found." };
  if (!isEventApplicationStatus(status)) return { ok: false, error: "Choose a status." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("event_applications")
    .update({ status })
    .eq("id", applicationId)
    .select("id");
  if (error) {
    console.error("setEventApplicationStatus failed:", error.code, error.message);
    return { ok: false, error: error.code === "42501" ? NOT_ALLOWED : "Couldn't change the status. Please try again." };
  }
  if (!data?.length) return { ok: false, error: "This application couldn't be found. It may have been withdrawn." };
  kickEmailWorker();
  return { ok: true };
}

/** Another admin's review of an application, as the list shows it. */
export type OtherReview = { reviewerId: string; score: number | null; note: string | null; updatedAt: string };

export type ReviewResult =
  | {
      ok: true;
      /** Your saved review, or null when it was removed. */
      review: { score: number | null; note: string | null } | null;
      /** Every other admin's review, re-read after saving, oldest first (null if that read failed). */
      otherReviews: OtherReview[] | null;
      reviewCount: number;
      averageScore: number | null;
    }
  | { ok: false; error: string };

/**
 * Save your own score (1-5) and note on an application. Either is enough;
 * clearing both removes your review. Other admins' reviews are untouched.
 */
export async function saveReview(applicationId: string, score: number | null, note: string | null): Promise<ReviewResult> {
  if (!isUuid(applicationId)) return { ok: false, error: "This application couldn't be found." };
  if (score !== null && !(Number.isInteger(score) && score >= 1 && score <= 5)) {
    return { ok: false, error: "Choose a score from 1 to 5." };
  }
  if (note !== null && typeof note !== "string") return { ok: false, error: "Check your note." };
  const cleanNote = note === null ? null : cleanMultiLine(note) || null;
  if (cleanNote && codePointLength(cleanNote) > REVIEW_NOTE_MAX) {
    return { ok: false, error: `Keep your note to ${REVIEW_NOTE_MAX.toLocaleString("en-US")} characters.` };
  }
  if (cleanNote && hasControlCharacters(cleanNote, true)) {
    return { ok: false, error: "Remove the unusual characters from your note." };
  }
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  let review: { score: number | null; note: string | null } | null = null;
  if (score === null && cleanNote === null) {
    const { error } = await supabase
      .from("event_application_reviews")
      .delete()
      .eq("application_id", applicationId)
      .eq("reviewer_id", admin.id);
    if (error) {
      console.error("saveReview (remove) failed:", error.code, error.message);
      return { ok: false, error: "Couldn't remove your review. Please try again." };
    }
  } else {
    const { data, error } = await supabase
      .from("event_application_reviews")
      .upsert({ application_id: applicationId, score, note: cleanNote }, { onConflict: "application_id,reviewer_id" })
      .select("score, note")
      .maybeSingle();
    if (error || !data) {
      if (error) console.error("saveReview failed:", error.code, error.message);
      if (error?.code === "23503") return { ok: false, error: "This application couldn't be found. It may have been withdrawn." };
      if (error?.code === "42501" || !data) return { ok: false, error: NOT_ALLOWED };
      return { ok: false, error: "Couldn't save your review. Please try again." };
    }
    review = { score: data.score, note: data.note };
  }

  // Every admin's review, re-read (admins read all reviews): the new summary
  // and the latest of the others' scores and notes.
  const { data: all, error: summaryError } = await supabase
    .from("event_application_reviews")
    .select("reviewer_id, score, note, updated_at")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: true });
  if (summaryError) console.error("Reading review summary failed:", summaryError.code, summaryError.message);
  const scores = (all ?? []).map((r) => r.score).filter((s): s is number => typeof s === "number");
  const averageScore = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null;
  const otherReviews: OtherReview[] | null = summaryError
    ? null
    : (all ?? [])
        .filter((r) => r.reviewer_id !== admin.id)
        .map((r) => ({ reviewerId: r.reviewer_id, score: r.score, note: r.note, updatedAt: r.updated_at }));
  return { ok: true, review, otherReviews, reviewCount: all?.length ?? (review ? 1 : 0), averageScore };
}

