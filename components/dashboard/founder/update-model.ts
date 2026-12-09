// A progress update as typed, read from FormData and validated before it is
// written. Mirrors the check constraints on public.startup_updates (lib/updates.ts).

import { charLength } from "@/lib/startups";
import { UPDATE_BODY_MAX, UPDATE_TITLE_MAX } from "@/lib/updates";

export type UpdateField = "title" | "body";
export type UpdateValues = { title: string; body: string };

export type UpdateFormState = {
  /** "posted" after a new update, "saved" after an edit. */
  status: "idle" | "error" | "posted" | "saved";
  message?: string;
  errors?: Partial<Record<UpdateField, string>>;
  /** Echoed back so the form keeps what was typed. */
  values?: UpdateValues;
};

/**
 * Browsers send a textarea's line breaks as CRLF, which Postgres would count
 * as two characters; keep them as LF, so the counter in the form and the
 * database agree.
 */
export const normalizeBody = (value: string) => value.replace(/\r\n?/g, "\n").trim();

export function readUpdateValues(formData: FormData): UpdateValues {
  const title = formData.get("title");
  const body = formData.get("body");
  return {
    title: typeof title === "string" ? title.replace(/\s+/g, " ").trim() : "",
    body: typeof body === "string" ? normalizeBody(body) : "",
  };
}

export function validateUpdate(values: UpdateValues): Partial<Record<UpdateField, string>> {
  const errors: Partial<Record<UpdateField, string>> = {};
  if (!values.title) errors.title = "Give the update a title.";
  else if (charLength(values.title) > UPDATE_TITLE_MAX) errors.title = `Keep the title to ${UPDATE_TITLE_MAX} characters or fewer.`;
  if (!values.body) errors.body = "Write the update. A few sentences on what changed is plenty.";
  else if (charLength(values.body) > UPDATE_BODY_MAX) errors.body = `Keep the update to ${UPDATE_BODY_MAX.toLocaleString("en-US")} characters or fewer.`;
  return errors;
}

/** A short plain-text excerpt for lists: whitespace collapsed, cut at a word near `max` characters. */
export function excerpt(body: string, max = 180) {
  const flat = body.replace(/\s+/g, " ").trim();
  const chars = [...flat];
  if (chars.length <= max) return flat;
  const cut = chars.slice(0, max).join("");
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, "")}…`;
}
