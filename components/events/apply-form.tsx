"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { applyToEvent } from "@/app/actions/event-applications";
import { buttonClass } from "@/components/paper/button";
import { ChoiceList } from "@/components/paper/choice-list";
import { Field, Input, Textarea } from "@/components/paper/field";
import { FOCUS, LABEL, META } from "@/components/paper/tokens";
import { EVENT_ANSWER_MAX, type EventQuestion, type EventRole } from "@/lib/events";
import { cn } from "@/lib/utils";
import { answerLength, checkEventAnswers } from "./answers";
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
  const firstAvailable = options.find((o) => o.available)?.role ?? null;
  const [role, setRole] = useState<EventRole | null>(firstAvailable);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [shareLinkedin, setShareLinkedin] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ asRole: EventRole; status: string; createdAt: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const controls = useRef(new Map<string, HTMLInputElement | HTMLTextAreaElement>());
  const sentHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (sent) sentHeading.current?.focus();
  }, [sent]);

  if (sent) {
    return (
      <div aria-live="polite">
        <EventApplicationStatusCard
          asRole={sent.asRole}
          status={sent.status}
          createdAt={sent.createdAt}
          headingRef={sentHeading}
        />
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
      const result = await applyToEvent({
        eventId,
        asRole: chosen.role,
        answers: checked.answers,
        shareLinkedin: chosen.role !== "founder" && chosen.hasLinkedin && shareLinkedin,
      });
      if (!result.ok) {
        setError(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
          focusFirstInvalid(result.fieldErrors);
        }
        return;
      }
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

  const checkbox = cn("mt-[3px] size-4 shrink-0 accent-[var(--ink)]", FOCUS);

  return (
    <form onSubmit={submit} noValidate aria-label={`Apply to ${eventTitle}`} className="space-y-6">
      {single ? (
        <p className="text-[15px] leading-[22px] text-ink">
          You&apos;re applying as {single.role === "investor" ? "an" : "a"} {single.label.toLowerCase()}.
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
          <p className={LABEL}>Shared with the club team</p>
          {chosen.role === "founder" ? (
            <p className="text-[15px] leading-[22px] text-ink-2">
              You&apos;re applying for{" "}
              <strong className="font-semibold text-ink [overflow-wrap:anywhere]">
                {chosen.startupName || "your startup"}
              </strong>
              . The club team sees your startup&apos;s dossier, your name and your email. Each startup applies once, so
              only one teammate needs to send it.
            </p>
          ) : (
            <>
              <p className="text-[15px] leading-[22px] text-ink-2">
                Your {chosen.label.toLowerCase()} profile summary, your name and your email.
              </p>
              {chosen.hasLinkedin && (
                <label className="flex items-start gap-3 text-[15px] leading-[22px] text-ink">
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
        <p className="text-[15px] leading-[22px] text-ink-2">{chosen.reason}</p>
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
                label={<span className="[overflow-wrap:anywhere]">{q.label}</span>}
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

      <p aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="submit"
          aria-disabled={pending || !chosen?.available || undefined}
          className={buttonClass({ loading: pending })}
        >
          Apply
        </button>
        <p className={META}>You can apply once. The club team updates your status here.</p>
      </div>
    </form>
  );
}
