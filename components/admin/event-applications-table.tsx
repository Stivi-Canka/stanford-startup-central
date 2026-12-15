"use client";

import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { saveReview, setEventApplicationStatus, type OtherReview } from "@/app/actions/admin-events";
import {
  appliedAsLabel,
  snapshotRows,
  type EventApplicantSnapshot,
} from "@/components/admin/event-snapshot";
import { Button } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { CharCount, Textarea } from "@/components/paper/field";
import { VerifiedBadge } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { Tabs } from "@/components/paper/tabs";
import { EASE, FOCUS, FOCUS_WITHIN, H3, LABEL, LINK, META } from "@/components/paper/tokens";
import {
  EVENT_APPLICATION_STATUSES,
  REVIEW_NOTE_MAX,
  eventApplicationStatusLabel,
  type EventApplicationStatus,
  type EventQuestion,
} from "@/lib/events";
import { safeHttpUrl } from "@/lib/intros";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The admin list of an event's applications: who applied (name, Verified,
// role, startup, email), a status saved deliberately with its own button (some
// statuses notify the applicant), the review summary, the viewer's own score
// and note, every other reviewer's score and note, and the full snapshot with
// the answers labelled by the event's questions. Everything from applicants is text only;
// links from their data are http(s) only with rel="... nofollow ugc".

export type AdminApplicationRow = {
  id: string;
  email: string;
  asRole: string;
  status: EventApplicationStatus;
  createdAt: string;
  reviewCount: number;
  averageScore: number | null;
  snapshot: EventApplicantSnapshot;
  answers: Record<string, string>;
};

export type OwnReview = { score: number | null; note: string | null };
export type { OtherReview };

/** Statuses that send the applicant (and a founder's team) a notification. */
const NOTIFYING: ReadonlySet<EventApplicationStatus> = new Set(["accepted", "waitlisted", "not_selected"]);

const STATUS_OPTIONS = EVENT_APPLICATION_STATUSES.map(({ value, label }) => ({ value, label }));

export function EventApplicationsTable({
  eventId,
  capacity,
  questions,
  applications,
  ownReviews,
  otherReviews,
  status,
}: {
  eventId: string;
  capacity: number | null;
  questions: EventQuestion[];
  applications: AdminApplicationRow[];
  ownReviews: Record<string, OwnReview>;
  /** Every other admin's review, by application id. */
  otherReviews: Record<string, OtherReview[]>;
  /** The ?status= filter, or null for all. */
  status: EventApplicationStatus | null;
}) {
  // Live statuses, so the counts follow changes made here. The list itself
  // keeps the rows it was filtered with, so a row doesn't vanish mid-review.
  const [statuses, setStatuses] = useState<Record<string, EventApplicationStatus>>(() =>
    Object.fromEntries(applications.map((a) => [a.id, a.status])),
  );
  const counts = new Map<EventApplicationStatus, number>();
  for (const s of Object.values(statuses)) counts.set(s, (counts.get(s) ?? 0) + 1);
  const total = applications.length;
  const accepted = counts.get("accepted") ?? 0;
  const shown = status ? applications.filter((a) => a.status === status) : applications;
  const base = `/admin/events/${eventId}/applications`;

  if (total === 0) {
    return (
      <EmptyState
        title="No applications yet"
        message="Applications appear here as people apply. They can apply only while the event is published and applications are open."
      />
    );
  }

  return (
    <div>
      <p className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px] leading-[22px] text-ink-2">
        <span>
          <span className="font-mono tabular-nums text-ink">{total.toLocaleString("en-US")}</span>{" "}
          {total === 1 ? "application" : "applications"}
        </span>
        <span>
          <span className="font-mono tabular-nums text-ink">{accepted.toLocaleString("en-US")}</span> accepted
          {capacity != null ? (
            <>
              {" "}
              of <span className="font-mono tabular-nums text-ink">{capacity.toLocaleString("en-US")}</span> places
            </>
          ) : (
            <span className="text-ink-3"> (no capacity set)</span>
          )}
        </span>
        {capacity != null && accepted > capacity && <span className="text-danger">Over capacity</span>}
      </p>

      <Tabs
        label="Filter by status"
        className="mb-6"
        tabs={[
          { href: base, label: "All", count: total, current: status === null },
          ...EVENT_APPLICATION_STATUSES.map((s) => ({
            href: `${base}?status=${s.value}`,
            label: s.label,
            count: counts.get(s.value) ?? 0,
            current: status === s.value,
          })),
        ]}
      />

      {shown.length === 0 ? (
        <EmptyState
          message="No applications have this status."
          action={
            <Link href={base} className={cn(LINK, "text-[15px]")}>
              Show all applications
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {shown.map((a) => (
            <ApplicationRow
              key={a.id}
              application={a}
              questions={questions}
              status={statuses[a.id] ?? a.status}
              onStatus={(next) => setStatuses((current) => ({ ...current, [a.id]: next }))}
              ownReview={ownReviews[a.id] ?? null}
              otherReviews={otherReviews[a.id] ?? []}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className={cn(LINK, "inline-flex items-center gap-1 [overflow-wrap:anywhere]")}>
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.5} />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function ApplicationRow({
  application: a,
  questions,
  status,
  onStatus,
  ownReview,
  otherReviews: initialOthers,
}: {
  application: AdminApplicationRow;
  questions: EventQuestion[];
  status: EventApplicationStatus;
  onStatus: (next: EventApplicationStatus) => void;
  ownReview: OwnReview | null;
  otherReviews: OtherReview[];
}) {
  const [summary, setSummary] = useState({ count: a.reviewCount, average: a.averageScore });
  const [others, setOthers] = useState(initialOthers);
  const snap = a.snapshot;
  const name = snap.name ?? "No name given";
  const startup = snap.startup;

  return (
    <li className="rounded-paper border border-rule-strong bg-paper-sheet">
      <div className="grid gap-x-8 gap-y-4 p-4 sm:p-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <h3 className={cn(H3, "flex flex-wrap items-center gap-x-2 gap-y-1 [overflow-wrap:anywhere]")}>
            <span>{name}</span>
            {snap.verified && <VerifiedBadge compact />}
          </h3>
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm leading-5 sm:grid-cols-[auto_1fr]">
            <dt className={META}>Applied as</dt>
            <dd className="text-ink">{appliedAsLabel(a.asRole)}</dd>
            {a.asRole === "founder" && (
              <>
                <dt className={META}>Startup</dt>
                <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">
                  {startup?.name ? (
                    startup.listed && startup.slug ? (
                      <Link href={startupHref(startup.slug)} className={LINK}>
                        {startup.name}
                      </Link>
                    ) : (
                      <>
                        {startup.name} <span className="text-ink-3">(not listed)</span>
                      </>
                    )
                  ) : (
                    <span className="text-ink-3">Not available</span>
                  )}
                </dd>
              </>
            )}
            <dt className={META}>Email</dt>
            <dd className="min-w-0 select-all text-ink [overflow-wrap:anywhere]">{a.email || <span className="text-ink-3">Not available</span>}</dd>
            <dt className={META}>Applied</dt>
            <dd className="text-ink-2">
              <RelativeTime date={a.createdAt} />
            </dd>
          </dl>
        </div>
        <div>
          <StatusControl
            applicationId={a.id}
            name={name}
            founder={a.asRole === "founder"}
            saved={status}
            onSaved={onStatus}
          />
          <p className="mt-4 text-sm leading-5 text-ink-2">
            <span className={cn(LABEL, "block")}>Average score</span>
            {summary.average != null ? (
              <span className="mt-1 block">
                <span className="font-mono text-lg tabular-nums text-ink">{summary.average.toFixed(2).replace(/\.?0+$/, "")}</span>
                <span className="text-ink-3"> / 5</span>
              </span>
            ) : (
              <span className="mt-1 block text-ink-3">No scores yet</span>
            )}
            <span className={cn(META, "mt-0.5 block")}>
              {summary.count === 0 ? "No reviews" : summary.count === 1 ? "1 review" : `${summary.count} reviews`}
            </span>
          </p>
        </div>
      </div>

      <ReviewEditor
        applicationId={a.id}
        name={name}
        initial={ownReview}
        onSaved={(count, average, nextOthers) => {
          setSummary({ count, average });
          if (nextOthers) setOthers(nextOthers);
        }}
      />

      {others.length > 0 && <OtherReviews reviews={others} name={name} />}

      <details className="group border-t border-rule">
        <summary
          className={cn(
            "flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-ink-2 hover:bg-paper-wash hover:text-ink sm:px-5 [&::-webkit-details-marker]:hidden [@media(pointer:coarse)]:min-h-11",
            EASE,
            FOCUS,
            "focus-visible:-outline-offset-2",
          )}
        >
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" strokeWidth={1.5} />
          Profile and answers
          <span className="sr-only"> from {name}</span>
        </summary>
        <div className="grid gap-x-8 gap-y-6 px-4 pb-5 sm:px-5 lg:grid-cols-2">
          <SnapshotSummary snapshot={snap} />
          <Answers questions={questions} answers={a.answers} />
        </div>
      </details>
    </li>
  );
}

/**
 * The status, saved only with its button: choosing an option just stages it,
 * since accepted, waitlisted and not selected notify the applicant (and a
 * founder's team). The select stays enabled while saving so focus stays put.
 */
function StatusControl({
  applicationId,
  name,
  founder,
  saved,
  onSaved,
}: {
  applicationId: string;
  name: string;
  founder: boolean;
  saved: EventApplicationStatus;
  onSaved: (next: EventApplicationStatus) => void;
}) {
  const uid = useId();
  const selectRef = useRef<HTMLSelectElement>(null);
  const [draft, setDraft] = useState<EventApplicationStatus>(saved);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = draft !== saved;
  const notifies = changed && NOTIFYING.has(draft);
  const who = founder ? "the applicant and their team" : "the applicant";

  function save() {
    if (pending || !changed) return;
    const chosen = draft;
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await setEventApplicationStatus(applicationId, chosen);
      // The button disables once saved or while saving; keep focus on the row.
      const focusLost = !document.activeElement || document.activeElement === document.body;
      if (!result.ok) {
        setError(result.error);
      } else {
        onSaved(chosen);
        setMessage(
          NOTIFYING.has(chosen)
            ? `Status saved as ${eventApplicationStatusLabel(chosen).toLowerCase()}. ${founder ? "The applicant and their team were" : "The applicant was"} notified.`
            : `Status saved as ${eventApplicationStatusLabel(chosen).toLowerCase()}.`,
        );
      }
      if (focusLost) selectRef.current?.focus();
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-2">
        <Select
          ref={selectRef}
          id={`${uid}-status`}
          label={
            <>
              Status<span className="sr-only"> for {name}</span>
            </>
          }
          value={draft}
          onChange={(e) => {
            const next = STATUS_OPTIONS.find((o) => o.value === e.target.value)?.value;
            if (!next) return;
            setDraft(next);
            setError(null);
            setMessage(null);
          }}
          options={STATUS_OPTIONS}
          aria-busy={pending || undefined}
          aria-invalid={error ? true : undefined}
          className="min-w-[150px] flex-1"
        />
        <Button
          variant={changed ? "primary" : "secondary"}
          onClick={save}
          disabled={!changed}
          loading={pending}
          loadingLabel="Saving…"
          aria-describedby={`${uid}-status-hint`}
        >
          Save status<span className="sr-only"> for {name}</span>
        </Button>
      </div>
      <p id={`${uid}-status-hint`} className={cn(META, "mt-1.5", !notifies && "sr-only")}>
        {notifies ? `Saving notifies ${who}.` : changed ? "Saving doesn't send a notification." : "Choose a status, then save it."}
      </p>
      <div aria-live="polite" className="min-w-0">
        {error ? (
          <p className="mt-1.5 text-sm leading-5 text-danger">{error}</p>
        ) : message ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-5 text-ok">
            <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} />
            <span>{message}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** Every other admin's score and note, read only. */
function OtherReviews({ reviews, name }: { reviews: OtherReview[]; name: string }) {
  return (
    <section className="border-t border-rule px-4 py-4 sm:px-5">
      <h4 className={cn(LABEL, "mb-2")}>
        Other reviews<span className="sr-only"> of {name}</span>
      </h4>
      <ul className="space-y-3">
        {reviews.map((r) => (
          <li key={r.reviewerId} className="text-sm leading-5">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="font-semibold text-ink">Reviewer {r.reviewerId.slice(0, 8)}</span>
              <span className="text-ink-2">
                {r.score != null ? (
                  <>
                    <span className="font-mono tabular-nums text-ink">{r.score}</span>
                    <span className="text-ink-3">/5</span>
                  </>
                ) : (
                  <span className="text-ink-3">No score</span>
                )}
              </span>
              <RelativeTime date={r.updatedAt} prefix="Updated" className={META} />
            </p>
            {r.note && (
              <p className="mt-0.5 whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{r.note}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SnapshotSummary({ snapshot }: { snapshot: EventApplicantSnapshot }) {
  const rows = snapshotRows(snapshot);
  return (
    <section>
      <h4 className={cn(LABEL, "mb-2")}>Profile when they applied</h4>
      {rows.length === 0 ? (
        <p className="text-sm leading-5 text-ink-3">No profile details.</p>
      ) : (
        <dl>
          {rows.map((r) => {
            const href = r.link ? safeHttpUrl(r.value) : null;
            return (
              <div key={r.label} className="grid grid-cols-[96px_1fr] gap-3 py-1 text-sm leading-5">
                <dt className={META}>{r.label}</dt>
                <dd className="min-w-0 whitespace-pre-line text-ink [overflow-wrap:anywhere]">
                  {r.link ? href ? <ExternalLink href={href}>{r.value}</ExternalLink> : r.value : r.value}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}

function Answers({ questions, answers }: { questions: EventQuestion[]; answers: Record<string, string> }) {
  const known = new Set(questions.map((q) => q.id));
  const extra = Object.entries(answers).filter(([k, v]) => !known.has(k) && v.trim());
  return (
    <section>
      <h4 className={cn(LABEL, "mb-2")}>Answers</h4>
      {questions.length === 0 && extra.length === 0 ? (
        <p className="text-sm leading-5 text-ink-3">This event has no questions.</p>
      ) : (
        <dl className="space-y-3">
          {questions.map((q) => {
            const answer = answers[q.id]?.trim();
            return (
              <div key={q.id}>
                <dt className="text-sm font-semibold leading-5 text-ink [overflow-wrap:anywhere]">{q.label}</dt>
                <dd className={cn("mt-0.5 whitespace-pre-line text-sm leading-5 [overflow-wrap:anywhere]", answer ? "text-ink-2" : "text-ink-3")}>
                  {answer || "No answer"}
                </dd>
              </div>
            );
          })}
          {extra.map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm font-semibold leading-5 text-ink-3">A question since removed</dt>
              <dd className="mt-0.5 whitespace-pre-line text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

const SCORES = [1, 2, 3, 4, 5] as const;

function ReviewEditor({
  applicationId,
  name,
  initial,
  onSaved,
}: {
  applicationId: string;
  name: string;
  initial: OwnReview | null;
  /** The new summary and, when it could be re-read, every other reviewer's latest review. */
  onSaved: (count: number, average: number | null, others: OtherReview[] | null) => void;
}) {
  const uid = useId();
  const [score, setScore] = useState<number | null>(initial?.score ?? null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [baseline, setBaseline] = useState({ score: initial?.score ?? null, note: initial?.note ?? "" });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = score !== baseline.score || note !== baseline.note;
  const noteLength = Array.from(note).length;

  function edited() {
    setError(null);
    setSaved(null);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (noteLength > REVIEW_NOTE_MAX) {
      setError(`Keep your note to ${REVIEW_NOTE_MAX.toLocaleString("en-US")} characters.`);
      return;
    }
    const sentNote = note.trim() ? note : null;
    if (score === null && sentNote === null && baseline.score === null && !baseline.note) {
      setSaved(null);
      setError("Choose a score or write a note.");
      return;
    }
    edited();
    startTransition(async () => {
      const result = await saveReview(applicationId, score, sentNote);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const next = { score: result.review?.score ?? null, note: result.review?.note ?? "" };
      setScore(next.score);
      setNote(next.note);
      setBaseline(next);
      setSaved(result.review ? "Review saved" : "Review removed");
      onSaved(result.reviewCount, result.averageScore, result.otherReviews);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 border-t border-rule bg-paper-board/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <fieldset>
          <legend className={cn(LABEL, "mb-1.5")}>
            Your score<span className="sr-only"> for {name}</span>
          </legend>
          <div className="flex">
            {SCORES.map((n, i) => {
              const checked = score === n;
              return (
                <label
                  key={n}
                  className={cn(
                    "relative -ml-px flex h-9 w-10 cursor-pointer select-none items-center justify-center border text-sm font-semibold tabular-nums [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
                    i === 0 && "ml-0 rounded-l-control",
                    i === SCORES.length - 1 && "rounded-r-control",
                    checked
                      ? "z-10 border-ink bg-ink text-paper-board hover:bg-ink-hover"
                      : "border-field bg-paper-sheet text-ink hover:z-10 hover:border-ink-2 hover:bg-paper-wash",
                    EASE,
                    FOCUS_WITHIN,
                    "has-[:focus-visible]:z-20",
                  )}
                >
                  <input
                    type="radio"
                    name={`${uid}-score`}
                    value={n}
                    checked={checked}
                    onChange={() => {
                      setScore(n);
                      edited();
                    }}
                    className="sr-only"
                  />
                  {n}
                </label>
              );
            })}
          </div>
        </fieldset>
        {score !== null && (
          <Button
            variant="quiet"
            size="xs"
            onClick={() => {
              setScore(null);
              edited();
            }}
          >
            Clear score
          </Button>
        )}
      </div>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label htmlFor={`${uid}-note`} className={LABEL}>
            Your note<span className="sr-only"> on {name}</span>
          </label>
          <span className={META}>Only admins see reviews</span>
        </div>
        <Textarea
          id={`${uid}-note`}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            edited();
          }}
          aria-describedby={`${uid}-note-count`}
          aria-invalid={noteLength > REVIEW_NOTE_MAX ? true : undefined}
          className="min-h-24"
        />
        <div className="mt-1.5 flex justify-end">
          <CharCount id={`${uid}-note-count`} count={noteLength} max={REVIEW_NOTE_MAX} />
        </div>
      </div>
      {dirty && score === null && !note.trim() && (baseline.score !== null || baseline.note) && (
        <p className={META}>Saving with no score and no note removes your review.</p>
      )}
      <SaveRow
        label="Save review"
        pending={pending}
        dirty={dirty}
        savedMessage={saved}
        error={error}
        size="sm"
      />
    </form>
  );
}
