import { EVENT_ANSWER_MAX, type EventQuestion } from "@/lib/events";

// Answers to an event's questions, checked the same way in the apply form and
// in applyToEvent (the event_applications_prepare trigger checks again): an
// object keyed by known question ids, text only, line endings normalized,
// trimmed, at most EVENT_ANSWER_MAX characters (code points, like Postgres
// char_length), no control characters but newlines and tabs, and every
// required question answered. Empty optional answers are left out.

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** The Apply section's heading on the event page. It stays when the status replaces the form, so focus goes to it. */
export const APPLY_HEADING_ID = "event-apply-title";

export const answerLength = (value: string) => Array.from(value).length;

export const cleanAnswer = (value: string) => value.replace(/\r\n?/g, "\n").trim();

export type AnswersCheck =
  | { ok: true; answers: Record<string, string> }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

export function checkEventAnswers(questions: readonly EventQuestion[], raw: unknown): AnswersCheck {
  if (raw == null) raw = {};
  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Some answers couldn't be read. Reload the page and try again.", fieldErrors: {} };
  }
  const input = raw as Record<string, unknown>;
  const known = new Set(questions.map((q) => q.id));
  if (Object.keys(input).some((key) => !known.has(key))) {
    return { ok: false, error: "The questions changed. Reload the page and try again.", fieldErrors: {} };
  }

  const answers: Record<string, string> = {};
  const fieldErrors: Record<string, string> = {};
  for (const q of questions) {
    const value = input[q.id];
    if (value != null && typeof value !== "string") {
      fieldErrors[q.id] = "Write your answer as text.";
      continue;
    }
    const answer = cleanAnswer(value ?? "");
    if (!answer) {
      if (q.required) fieldErrors[q.id] = "Answer this question.";
      continue;
    }
    if (answerLength(answer) > EVENT_ANSWER_MAX) {
      fieldErrors[q.id] = `Keep it under ${EVENT_ANSWER_MAX.toLocaleString("en-US")} characters.`;
      continue;
    }
    if (CONTROL.test(answer)) {
      fieldErrors[q.id] = "Remove the unusual characters from your answer.";
      continue;
    }
    answers[q.id] = answer;
  }
  if (Object.keys(fieldErrors).length > 0) {
    const missing = Object.values(fieldErrors).every((e) => e === "Answer this question.");
    return { ok: false, error: missing ? "Answer the required questions." : "Check your answers.", fieldErrors };
  }
  return { ok: true, answers };
}
