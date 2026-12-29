"use client";

import { useId, useRef, useState, useTransition } from "react";
import { applyToEvent } from "@/app/actions/event-applications";
import { Button } from "@/components/paper/button";
import { ChoiceList } from "@/components/paper/choice-list";
import { Field, Input, Textarea } from "@/components/paper/field";
import { focusHeading } from "@/components/paper/form";
import { useToast } from "@/components/paper/toast";
import { FOCUS, LABEL, SMALL } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { EVENT_ANSWER_MAX, type EventQuestion, type EventRole } from "@/lib/events";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";
import { answerLength, APPLY_HEADING_ID, checkEventAnswers } from "./answers";
import { EventApplicationStatusCard } from "./application-status";

// The apply form on an event page, for a signed-in viewer who holds at least
// one role the event accepts: who they apply as (only when there's a choice),
// what is shared (founders: their startup's dossier; students and investors:
// their profile summary and, if they choose, their LinkedIn), then the event's
// questions. Checked here for quick feedback and again on the server.

export type ApplyRoleOption = {
  role: EventRole;
  /** "Founder", "Student" or "Investor". */
  label: string;
  /** False when the account can't apply as this role yet (see `reason`). */
  available: boolean;
  reason?: string;
  /** Founders: the startup they apply for. */
  startupName?: string;
  /** Students and investors: whether their profile has a LinkedIn to share. */
  hasLinkedin: boolean;
};

export function ApplyForm({
  eventId,
  eventTitle,
  options,
  questions,
}: {
  eventId: string;
  eventTitle: string;
  options: ApplyRoleOption[];
  questions: EventQuestion[];
}) {
  const formId = useId();
  const { toast } = useToast();
  const firstAvailable = options.find((o) => o.available)?.role ?? null;
  const [role, setRole] = useState<EventRole | null>(firstAvailable);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [shareLinkedin, setShareLinkedin] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ asRole: EventRole; status: string; createdAt: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const controls = useRef(new Map<string, HTMLInputElement | HTMLTextAreaElement>());
  useUnsavedChangesWarning(!sent && Object.values(answers).some((answer) => answer.trim()));

  if (sent) {
    return (
      // A short rise as the status card replaces the form (none with reduced motion).
      <div
        aria-live="polite"
        className="motion-safe:duration-200 motion-safe:ease-out motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1"
      >
        <EventApplicationStatusCard asRole={sent.asRole} status={sent.status} createdAt={sent.createdAt} />
      </div>
    );
  }

  const chosen = options.find((o) => o.role === role) ?? null;
  const single = options.length === 1 ? options[0] : null;

  const focusFirstInvalid = (errors: Record<string, string>) => {
    const first = questions.find((q) => errors[q.id]);
    if (first) controls.current.get(first.id)?.focus();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!chosen?.available) return setError("Choose who you're applying as.");
    const checked = checkEventAnswers(questions, answers);
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors);
      setError(checked.error);
      focusFirstInvalid(checked.fieldErrors);
      return;
    }
    setFieldErrors({});
    setError(null);
    startTransition(async () => {
      const result = await reach(() =>
        applyToEvent({
          eventId,
          asRole: chosen.role,
          answers: checked.answers,
          shareLinkedin: chosen.role !== "founder" && chosen.hasLinkedin && shareLinkedin,
        }),
      );
      if (!result.ok) {
        setError(result.error);
        if ("fieldErrors" in result && result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
          focusFirstInvalid(result.fieldErrors);
        }
        return;
      }
      focusHeading(APPLY_HEADING_ID);
      toast({ message: "Application sent", tone: "ok" });
      setSent({ asRole: chosen.role, status: result.status, createdAt: result.createdAt });
    });
  };

  const setAnswer = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    if (fieldErrors[id]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
    if (error) setError(null);
  };

  const checkbox = cn("size-4 shrink-0 accent-[var(--ink)] [@media(pointer:fine)]:mt-[3px]", FOCUS);

  return (
    <form onSubmit={submit} noValidate aria-label={`Apply to ${eventTitle}`} className="space-y-6">
      {single ? (
        <p className={SMALL}>
          Applying as {single.role === "investor" ? "an" : "a"} {single.label.toLowerCase()}
        </p>
      ) : (
        <ChoiceList<EventRole>
          name={`${formId}-role`}
          legend="Apply as"
          options={options.map((o) => ({
            value: o.role,
            title: o.label,
            description: o.available ? (o.role === "founder" && o.startupName ? o.startupName : undefined) : o.reason,
            disabled: !o.available,
          }))}
          value={role}
          onChange={(value) => {
            setRole(value);
            if (error) setError(null);
          }}
          columns={options.length === 3 ? 3 : 2}
        />
      )}

      {chosen && chosen.available && (
        <div className="space-y-3">
          <p className={LABEL}>Shared with the club</p>
          {chosen.role === "founder" ? (
            <p className={cn(SMALL, "text-ink-2")}>
              {chosen.startupName ? (
                <>
                  The <strong className="font-semibold text-ink [overflow-wrap:anywhere]">{chosen.startupName}</strong>{" "}
                  dossier, your name and email.
                </>
              ) : (
                "Your startup's dossier, your name and email."
              )}
            </p>
          ) : (
            <>
              <p className={cn(SMALL, "text-ink-2")}>Your {chosen.label.toLowerCase()} profile, name and email.</p>
              {chosen.hasLinkedin && (
                // 44px tall on touch screens; the box sits on the text's first line elsewhere.
                <label className="flex items-start gap-3 text-sm leading-5 text-ink [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center">
                  <input
                    type="checkbox"
                    className={checkbox}
                    checked={shareLinkedin}
                    onChange={(e) => setShareLinkedin(e.target.checked)}
                  />
                  <span>Share my LinkedIn</span>
                </label>
              )}
            </>
          )}
        </div>
      )}

      {chosen && !chosen.available && chosen.reason && (
        <p className={cn(SMALL, "text-ink-2")}>{chosen.reason}</p>
      )}

      {questions.length > 0 && (
        <div className="space-y-5">
          {questions.map((q) => {
            const id = `${formId}-q-${q.id}`;
            const value = answers[q.id] ?? "";
            const register = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
              if (el) controls.current.set(q.id, el);
              else controls.current.delete(q.id);
            };
            return (
              <Field
                key={q.id}
                id={id}
                // Admin-written questions are sentences: Schibsted, not the mono field label.
                label={
                  <span className="font-sans text-sm font-medium leading-5 text-ink [overflow-wrap:anywhere] [text-wrap:pretty]">
                    {q.label}
                  </span>
                }
                tag={q.required ? "Required" : "Optional"}
                error={fieldErrors[q.id] ?? null}
                count={answerLength(value)}
                max={EVENT_ANSWER_MAX}
              >
                {(control) =>
                  q.long ? (
                    <Textarea
                      {...control}
                      ref={register}
                      value={value}
                      aria-required={q.required || undefined}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                      className="min-h-32"
                    />
                  ) : (
                    <Input
                      {...control}
                      ref={register}
                      value={value}
                      aria-required={q.required || undefined}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                    />
                  )
                }
              </Field>
            );
          })}
        </div>
      )}

      <p role="alert" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" loading={pending} loadingLabel="Sending…" aria-disabled={!chosen?.available || undefined}>
          Apply
        </Button>
        <p className={cn(SMALL, "text-ink-3")}>
          {chosen?.role === "founder"
            ? "One per startup. Status shows here."
            : "One per person. Status shows here."}
        </p>
      </div>
    </form>
  );
}
