// Milestones on a startup's journey. Keep the rules in step with the check
// constraints on public.milestones (supabase/migrations/*_create_milestones.sql).

import type { Tables } from "@/lib/supabase/database.types";

export type Milestone = Tables<"milestones">;

export const MILESTONE_TITLE_MAX = 80;
export const MILESTONE_DETAILS_MAX = 280;
/** App-only limit, so a journey stays readable. */
export const MAX_MILESTONES = 40;

/** Kinds, in the usual order of a journey. Stored as the key; shown as the label. */
export const MILESTONE_KINDS = [
  { value: "founded", label: "Founded" },
  { value: "first_users", label: "First users" },
  { value: "launched", label: "Launched" },
  { value: "revenue", label: "First revenue" },
  { value: "raised", label: "Raised a round" },
  { value: "hire", label: "Key hire" },
  { value: "award", label: "Award or program" },
  { value: "other", label: "Other" },
] as const;
export type MilestoneKind = (typeof MILESTONE_KINDS)[number]["value"];

export const isMilestoneKind = (value: unknown): value is MilestoneKind => MILESTONE_KINDS.some((k) => k.value === value);
export const milestoneKindLabel = (value: string) => MILESTONE_KINDS.find((k) => k.value === value)?.label ?? value;

/**
 * Milestones are kept to the month. The database stores the first day of the
 * month ("2025-03-01"); forms use an <input type="month"> value ("2025-03").
 */
export const monthToDate = (month: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? `${month}-01` : null);
export const dateToMonth = (date: string) => date.slice(0, 7);

/** "Mar 2025" (UTC, so server and browser agree). */
export function formatMonth(date: string) {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

/** The columns the timeline and cards need. */
export const MILESTONE_COLUMNS = "id, startup_id, kind, title, details, happened_on";

/** The earliest month the database accepts (milestones_happened_on_valid). */
export const MILESTONE_MONTH_MIN = "1900-01";

/** This month in UTC ("2026-12"). Milestones are things that have happened, so none later. */
export function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}
