// Events and event applications (Milestone 6): labels, limits and parsing,
// shared by Server Actions and the UI. The database enforces the same
// (events / event_applications CHECK constraints, private.valid_event_questions,
// the event_applications_prepare trigger and RLS).

import type { Json } from "@/lib/supabase/database.types";

export const EVENT_KINDS = [
  { value: "demo_day", label: "Demo Day" },
  { value: "vc_dinner", label: "VC dinner" },
  { value: "panel", label: "Panel" },
  { value: "site_visit", label: "Site visit" },
] as const;
export type EventKind = (typeof EVENT_KINDS)[number]["value"];
export const isEventKind = (v: unknown): v is EventKind => EVENT_KINDS.some((k) => k.value === v);
export const eventKindLabel = (v: string | null | undefined) => EVENT_KINDS.find((k) => k.value === v)?.label ?? "Event";

export const EVENT_ROLES = [
  { value: "founder", label: "Founders" },
  { value: "student", label: "Students" },
  { value: "investor", label: "Investors" },
] as const;
export type EventRole = (typeof EVENT_ROLES)[number]["value"];
export const isEventRole = (v: unknown): v is EventRole => EVENT_ROLES.some((r) => r.value === v);
export const eventRolesLabel = (roles: readonly string[]) =>
  EVENT_ROLES.filter((r) => roles.includes(r.value)).map((r) => r.label).join(", ");

export const EVENT_TITLE_MAX = 120;
export const EVENT_LOCATION_MAX = 160;
export const EVENT_DESCRIPTION_MAX = 4000;
export const EVENT_CAPACITY_MAX = 100_000;
export const EVENT_QUESTIONS_MAX = 10;
export const EVENT_QUESTION_LABEL_MAX = 200;
export const EVENT_ANSWER_MAX = 2000;

/** Public columns of an event (every column but created_by). */
export const EVENT_COLUMNS =
  "id, title, kind, starts_at, ends_at, location, capacity, description, eligible_roles, questions, applications_open, applications_close_at, published, created_at, updated_at";

export type EventQuestion = { id: string; label: string; required: boolean; long: boolean };

/** Read an event's questions defensively (jsonb). */
export function parseQuestions(raw: Json | null | undefined): EventQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((q) => {
    if (!q || typeof q !== "object" || Array.isArray(q)) return [];
    const o = q as Record<string, Json>;
    if (typeof o.id !== "string" || typeof o.label !== "string") return [];
    return [{ id: o.id, label: o.label, required: o.required === true, long: o.long === true }];
  });
}

/** An event without an end time counts as running this long after it starts. */
export const EVENT_DEFAULT_HOURS = 4;

/** When an event is over: its end time, or EVENT_DEFAULT_HOURS after it starts. Upcoming until then. */
export function eventEndMs(e: { starts_at: string; ends_at: string | null }): number {
  return e.ends_at ? Date.parse(e.ends_at) : Date.parse(e.starts_at) + EVENT_DEFAULT_HOURS * 3_600_000;
}

/** Whether applications are open right now (the trigger checks the same). */
export function applicationsOpen(
  e: { published: boolean; applications_open: boolean; applications_close_at: string | null },
  nowMs: number,
): boolean {
  return e.published && e.applications_open && (!e.applications_close_at || Date.parse(e.applications_close_at) > nowMs);
}

export type EventApplicationStatus = "submitted" | "under_review" | "accepted" | "waitlisted" | "not_selected";

export const EVENT_APPLICATION_STATUSES: readonly { value: EventApplicationStatus; label: string }[] = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "accepted", label: "Accepted" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "not_selected", label: "Not selected" },
];
export const isEventApplicationStatus = (v: unknown): v is EventApplicationStatus =>
  EVENT_APPLICATION_STATUSES.some((s) => s.value === v);
export const eventApplicationStatusLabel = (v: string) =>
  EVENT_APPLICATION_STATUSES.find((s) => s.value === v)?.label ?? "Submitted";

export const REVIEW_NOTE_MAX = 2000;

/** Columns of an event application its applicant or an admin may read. */
export const EVENT_APPLICATION_COLUMNS =
  "id, event_id, applicant_id, as_role, startup_id, answers, share_linkedin, applicant_snapshot, event_title, status, status_changed_at, created_at, updated_at";

/**
 * A CSV cell that spreadsheet apps won't run as a formula: quoted, inner
 * quotes doubled, and a leading = + - @ tab or carriage return defused with a
 * single quote, also after leading spaces (OWASP CSV injection guidance).
 */
export function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  if (/^[\s]*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// ---------------------------------------------------------------------------
// Draft dossiers and claim links
// ---------------------------------------------------------------------------

/** How long a claim link works. */
export const CLAIM_LINK_DAYS = 30;
