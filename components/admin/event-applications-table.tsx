"use client";

import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { Fragment, useId, useRef, useState, useTransition } from "react";
import { saveReview, setEventApplicationStatus, type OtherReview } from "@/app/actions/admin-events";
import { AdminPagination, clampPage, TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR, TR_WIDE, PHONE_ONLY } from "@/components/admin/admin-table";
import {
  appliedAsLabel,
  snapshotRows,
  type EventApplicantSnapshot,
} from "@/components/admin/event-snapshot";
import { Button, buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { CharCount, Textarea } from "@/components/paper/field";
import { StatusTag, VerifiedBadge, type StatusTagTone } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { Tabs } from "@/components/paper/tabs";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { EASE, FOCUS_WITHIN, LABEL, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import {
  EVENT_APPLICATION_STATUSES,
  REVIEW_NOTE_MAX,
  eventApplicationStatusLabel,
  type EventApplicationStatus,
  type EventQuestion,
} from "@/lib/events";
import { safeHttpUrl } from "@/lib/intros";
import { startupHref } from "@/lib/startups";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

// The admin list of an event's applications: dense scannable operations table
// with StatusTag statuses, tabular Schibsted scores, URL pagination, and inline
// expandable review drawers preserving status saving, review scoring, other
// reviewers' notes, profile snapshot, and answers.

const PAGE_SIZE = 25;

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

const STATUS_TONE: Record<EventApplicationStatus, StatusTagTone> = {
  submitted: "default",
  under_review: "ink",
  accepted: "ok",
  waitlisted: "default",
  not_selected: "muted",
};

export function EventApplicationsTable({
  eventId,
  capacity,
  questions,
  applications,
  ownReviews,
  otherReviews,
  status,
  page: requestedPage = 1,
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
  /** 1-based page from ?page=. */
  page?: number;
}) {
  // Live statuses, so the counts follow changes made here. The list itself
  // keeps the rows it was filtered with, so a row doesn't vanish mid-review.
  const [statuses, setStatuses] = useState<Record<string, EventApplicationStatus>>({});
  const counts = new Map<EventApplicationStatus, number>();
  for (const a of applications) {
    const current = statuses[a.id] ?? a.status;
    counts.set(current, (counts.get(current) ?? 0) + 1);
  }
  const total = applications.length;
  const accepted = counts.get("accepted") ?? 0;
  const shown = status ? applications.filter((a) => a.status === status) : applications;
  const base = `/admin/events/${eventId}/applications`;

  const { page, totalPages, start, end } = clampPage(requestedPage, shown.length, PAGE_SIZE);
  const pageRows = shown.slice(start, end);

  const hrefForPage = (p: number) => {
    const sp = new URLSearchParams();
    if (status) sp.set("status", status);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${base}?${qs}` : base;
  };

  if (total === 0) {
    return (
      <EmptyState
        art="none"
        title="No applications yet"
        message="Applications appear here once they open."
        action={
          <Link href={`/admin/events/${eventId}`} className={buttonClass({ variant: "secondary", size: "sm" })}>
            Edit event
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <p className={cn(SMALL, TABULAR, "mb-4 flex flex-wrap gap-x-6 gap-y-1 text-ink-2")}>
        <span>
          <span className="font-semibold text-ink">{total.toLocaleString("en-US")}</span>{" "}
          {total === 1 ? "application" : "applications"}
        </span>
        <span>
          <span className="font-semibold text-ink">{accepted.toLocaleString("en-US")}</span> accepted
          {capacity != null ? (
            <>
              {" "}
              of <span className="font-semibold text-ink">{capacity.toLocaleString("en-US")}</span> places
            </>
          ) : (
            <span className="text-ink-3"> · No capacity set</span>
          )}
        </span>
        {capacity != null && accepted > capacity && <span className="font-semibold text-danger">Over capacity</span>}
      </p>

      <Tabs
        label="Filter by status"
        name="status"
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
          art="none"
          title="No matches"
          message="No applications have this status."
          action={
            <Link href={base} className={buttonClass({ variant: "secondary", size: "sm" })}>
              Show all
            </Link>
          }
        />
      ) : (
        <>
          <div className={TABLE_SHELL}>
            <table role="table" className={TABLE}>
              <thead role="rowgroup" className={THEAD}>
                <tr role="row">
                  <th role="columnheader" scope="col" className={TH}>
                    Applicant
                  </th>
                  <th role="columnheader" scope="col" className={TH}>
                    Status
                  </th>
                  <th role="columnheader" scope="col" className={TH}>
                    Score
                  </th>
                  <th role="columnheader" scope="col" className={TH}>
                    Applied
                  </th>
                  <th role="columnheader" scope="col" className={cn(TH, "sm:text-right")}>
                    Review
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup" className={TBODY}>
                {pageRows.map((a) => (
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
              </tbody>
            </table>
          </div>
          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalItems={shown.length}
            pageSize={PAGE_SIZE}
            hrefForPage={hrefForPage}
          />
        </>
      )}
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className={cn(LINK, "inline-flex items-center gap-1 [overflow-wrap:anywhere]")}
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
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
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState({ count: a.reviewCount, average: a.averageScore });
  const [others, setOthers] = useState(initialOthers);
  const drawerId = useId();
  const snap = a.snapshot;
  const name = snap.name ?? "No name given";
  const startup = snap.startup;

  return (
    <Fragment>
      <tr role="row" className={TR}>
        <td role="cell" className={TD}>
          <div className="min-w-[200px] space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-ink [overflow-wrap:anywhere]">{name}</span>
              {snap.verified && <VerifiedBadge compact />}
              <StatusTag tone="muted">{appliedAsLabel(a.asRole)}</StatusTag>
            </div>
            {a.asRole === "founder" && startup?.name && (
              <p className="text-ink-2 [overflow-wrap:anywhere]">
                {startup.listed && startup.slug ? (
                  <Link href={startupHref(startup.slug)} className={LINK}>
                    {startup.name}
                  </Link>
                ) : (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    {startup.name} <StatusTag tone="muted">Unlisted</StatusTag>
                  </span>
                )}
              </p>
            )}
            <p className="select-all text-ink-2 [overflow-wrap:anywhere]">
              {a.email || <span className="text-ink-3">No email</span>}
            </p>
          </div>
        </td>
        <td role="cell" className={cn(TD, "whitespace-nowrap")}>
          <StatusTag tone={STATUS_TONE[status]}>{eventApplicationStatusLabel(status)}</StatusTag>
        </td>
        <td role="cell" className={cn(TD, TABULAR, "whitespace-nowrap")}>
          {summary.average != null ? (
            <div>
              <span className="text-base font-semibold leading-5 text-ink">
                {summary.average.toFixed(2).replace(/\.?0+$/, "")}
              </span>
              <span className="text-ink-3"> / 5</span>
              <span className={cn(META, "mt-0.5 block")}>
                {summary.count === 1 ? "1 review" : `${summary.count} reviews`}
              </span>
            </div>
          ) : (
            <span className="text-ink-3">No score</span>
          )}
        </td>
        <td role="cell" className={cn(TD, "whitespace-nowrap text-ink-2")}>
          <span className={cn(META, PHONE_ONLY)}>Applied </span>
          <RelativeTime date={a.createdAt} className={META} />
        </td>
        <td role="cell" className={cn(TD, "whitespace-nowrap sm:text-right")}>
          <Button
            variant="secondary"
            size="xs"
            aria-expanded={expanded}
            aria-controls={drawerId}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Hide" : "Review"}
            <ChevronDown
              aria-hidden="true"
              className={cn("transition-transform duration-200 ease-out motion-reduce:transition-none", expanded && "rotate-180")}
              strokeWidth={1.5}
            />
            <span className="sr-only"> {name}</span>
          </Button>
        </td>
      </tr>

      {/* Always mounted (hidden when collapsed) so a saved review, an unsaved
          edit or a staged status survives Hide/Review: ReviewEditor's state
          starts from the page-load value and saveReview doesn't revalidate. */}
      <tr role="row" id={drawerId} hidden={!expanded} className={TR_WIDE}>
          <td role="cell" colSpan={5} className="p-0 max-sm:block">
            {/* Replays each time the row is un-hidden: the inline 150ms reveal. */}
            <div className="divide-y divide-rule duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
              <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,320px)_1fr]">
                <StatusControl
                  applicationId={a.id}
                  name={name}
                  founder={a.asRole === "founder"}
                  saved={status}
                  onSaved={onStatus}
                />
                <ReviewEditor
                  applicationId={a.id}
                  name={name}
                  initial={ownReview}
                  onSaved={(count, average, nextOthers) => {
                    setSummary({ count, average });
                    if (nextOthers) setOthers(nextOthers);
                  }}
                />
              </div>
              {others.length > 0 && <OtherReviews reviews={others} name={name} />}
              <div className="grid gap-x-8 gap-y-6 bg-paper-sheet px-4 py-5 sm:px-5 lg:grid-cols-2">
                <SnapshotSummary snapshot={snap} />
                <Answers questions={questions} answers={a.answers} />
              </div>
            </div>
          </td>
        </tr>
    </Fragment>
  );
}

/**
 * The status, saved only with its button: choosing an option just stages it,
 * since accepted, waitlisted and not selected notify the applicant (and a
 * founder's team). The button keeps focus while it saves and after.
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
      const result = await reach(() => setEventApplicationStatus(applicationId, chosen));
      if (!result.ok) {
        setError(result.error);
      } else {
        onSaved(chosen);
        setMessage(
          NOTIFYING.has(chosen)
            ? `${eventApplicationStatusLabel(chosen)}. ${founder ? "Applicant and team notified." : "Applicant notified."}`
            : `Saved as ${eventApplicationStatusLabel(chosen).toLowerCase()}.`,
        );
      }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-2">
        <Select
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
          aria-disabled={!changed || undefined}
          loading={pending}
          loadingLabel="Saving…"
          aria-describedby={`${uid}-status-hint`}
        >
          Save status<span className="sr-only"> for {name}</span>
        </Button>
      </div>
      <p id={`${uid}-status-hint`} className={cn(META, "mt-1.5", !notifies && "sr-only")}>
        {notifies ? `Saving notifies ${who}.` : changed ? "Saving sends no notification." : "Choose a status, then save."}
      </p>
      <div aria-live="polite" className="min-w-0">
        {error ? (
          <p className={cn(SMALL, "mt-1.5 text-danger")}>{error}</p>
        ) : message ? (
          <p className={cn(SMALL, "mt-1.5 flex items-start gap-1.5 text-ok")}>
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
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
    <section className="px-4 py-4 sm:px-5">
      <h3 className={cn(LABEL, "mb-2")}>
        Other reviews<span className="sr-only"> of {name}</span>
      </h3>
      <ul className="space-y-3">
        {reviews.map((r) => (
          <li key={r.reviewerId} className={SMALL}>
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="font-semibold text-ink">Reviewer {r.reviewerId.slice(0, 8)}</span>
              <span className={cn(TABULAR, "text-ink-2")}>
                {r.score != null ? (
                  <>
                    <span className="font-semibold text-ink">{r.score}</span>
                    <span className="text-ink-3"> / 5</span>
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
      <h3 className={cn(LABEL, "mb-2")}>Applicant profile</h3>
      {rows.length === 0 ? (
        <p className={cn(SMALL, "text-ink-3")}>No profile details.</p>
      ) : (
        <dl>
          {rows.map((r) => {
            const href = r.link ? safeHttpUrl(r.value) : null;
            return (
              <div key={r.label} className={cn(SMALL, "grid grid-cols-[96px_1fr] gap-3 py-1")}>
                <dt className={META}>{r.label}</dt>
                <dd className="min-w-0 whitespace-pre-line text-ink [overflow-wrap:anywhere]">
                  {r.link ? (href ? <ExternalLink href={href}>{r.value}</ExternalLink> : r.value) : r.value}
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
      <h3 className={cn(LABEL, "mb-2")}>Answers</h3>
      {questions.length === 0 && extra.length === 0 ? (
        <p className={cn(SMALL, "text-ink-3")}>No questions on this event.</p>
      ) : (
        <dl className="space-y-3">
          {questions.map((q) => {
            const answer = answers[q.id]?.trim();
            return (
              <div key={q.id}>
                <dt className={cn(SMALL, "font-semibold text-ink [overflow-wrap:anywhere]")}>{q.label}</dt>
                <dd
                  className={cn(
                    SMALL,
                    "mt-0.5 whitespace-pre-line [overflow-wrap:anywhere]",
                    answer ? "text-ink-2" : "text-ink-3",
                  )}
                >
                  {answer || "No answer"}
                </dd>
              </div>
            );
          })}
          {extra.map(([k, v]) => (
            <div key={k}>
              <dt className={cn(SMALL, "font-semibold text-ink-3")}>Removed question</dt>
              <dd className={cn(SMALL, "mt-0.5 whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]")}>{v}</dd>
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
  const firstScoreRef = useRef<HTMLInputElement>(null);
  useUnsavedChangesWarning(dirty);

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
      const result = await reach(() => saveReview(applicationId, score, sentNote));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const next = { score: result.review?.score ?? null, note: result.review?.note ?? "" };
      // Anything changed while it saved stays, as unsaved changes.
      setScore((current) => (current === score ? next.score : current));
      setNote((current) => (current === note ? next.note : current));
      setBaseline(next);
      setSaved(result.review ? "Review saved" : "Review removed");
      onSaved(result.reviewCount, result.averageScore, result.otherReviews);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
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
                    ref={i === 0 ? firstScoreRef : undefined}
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
              firstScoreRef.current?.focus();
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
          {noteLength > 0 ? (
            <CharCount id={`${uid}-note-count`} count={noteLength} max={REVIEW_NOTE_MAX} />
          ) : (
            <span className={META}>Admins only</span>
          )}
        </div>
        <Textarea
          id={`${uid}-note`}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            edited();
          }}
          aria-describedby={noteLength > 0 ? `${uid}-note-count` : undefined}
          aria-invalid={noteLength > REVIEW_NOTE_MAX ? true : undefined}
          className="min-h-24"
        />
      </div>
      {dirty && score === null && !note.trim() && (baseline.score !== null || baseline.note) && (
        <p className={META}>Saving empty removes your review.</p>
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
