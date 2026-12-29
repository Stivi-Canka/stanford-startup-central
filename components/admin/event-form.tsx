"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { createEvent, updateEvent, type EventActionResult, type EventField, type EventInput } from "@/app/actions/admin-events";
import { isoToPacificLocal } from "@/components/admin/event-time";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input, Textarea } from "@/components/paper/field";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { GRID_12, H3, LABEL, META } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  EVENT_DESCRIPTION_MAX,
  EVENT_KINDS,
  EVENT_LOCATION_MAX,
  EVENT_QUESTION_LABEL_MAX,
  EVENT_QUESTIONS_MAX,
  EVENT_ROLES,
  EVENT_TITLE_MAX,
  type EventQuestion,
} from "@/lib/events";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

// The admin event form (new and edit). Values are kept as typed and checked on
// the server (app/actions/admin-events.ts mirrors the events constraints);
// field messages come back here and the first field with one takes focus.
// Times are entered in Stanford time whatever the admin's own clock says.

export type EventFormEvent = {
  id: string;
  title: string;
  kind: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  capacity: number | null;
  description: string | null;
  eligible_roles: string[];
  questions: EventQuestion[];
  applications_open: boolean;
  applications_close_at: string | null;
  published: boolean;
};

type QuestionRow = { key: string; id: string | null; label: string; required: boolean; long: boolean };

type Values = Omit<EventInput, "questions"> & { questions: QuestionRow[] };

const ORDER: EventField[] = [
  "title",
  "kind",
  "startsAt",
  "endsAt",
  "location",
  "capacity",
  "description",
  "eligibleRoles",
  "applicationsCloseAt",
  "questions",
];

const KIND_OPTIONS = EVENT_KINDS.map(({ value, label }) => ({ value, label }));
const ROLE_OPTIONS = EVENT_ROLES.map(({ value, label }) => ({ value, label }));

function initialValues(event?: EventFormEvent | null): Values {
  return {
    title: event?.title ?? "",
    kind: event?.kind ?? "",
    startsAt: isoToPacificLocal(event?.starts_at),
    endsAt: isoToPacificLocal(event?.ends_at),
    location: event?.location ?? "",
    capacity: event?.capacity != null ? String(event.capacity) : "",
    description: event?.description ?? "",
    eligibleRoles: event?.eligible_roles ?? ["founder"],
    questions: (event?.questions ?? []).map((q) => ({
      key: `q-${q.id}`,
      id: q.id,
      label: q.label,
      required: q.required,
      long: q.long,
    })),
    applicationsOpen: event?.applications_open ?? false,
    applicationsCloseAt: isoToPacificLocal(event?.applications_close_at),
    published: event?.published ?? false,
  };
}

/** What counts for "unsaved changes" (row keys aside). */
const snapshot = (v: Values) =>
  JSON.stringify({ ...v, questions: v.questions.map((q) => [q.id, q.label, q.required, q.long]) });

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className={cn(GRID_12, "border-t border-rule pt-8 first:border-t-0 first:pt-0")}>
      <div className="col-span-4 sm:col-span-8 lg:col-span-4">
        <h2 className={H3}>{title}</h2>
        {hint && <p className="mt-1 max-w-[36ch] text-sm leading-5 text-ink-2">{hint}</p>}
      </div>
      <div className="col-span-4 space-y-6 sm:col-span-8 lg:col-span-8">{children}</div>
    </section>
  );
}

export function EventForm({ event }: { event?: EventFormEvent | null }) {
  const uid = useId();
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState<Values>(() => initialValues(event));
  const [baseline, setBaseline] = useState(() => snapshot(initialValues(event)));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<EventField, string>>>({});
  const [questionErrors, setQuestionErrors] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const nextKey = useRef(0);
  const editing = Boolean(event);
  const dirty = snapshot(values) !== baseline;
  useUnsavedChangesWarning(dirty && !pending);

  const id = (field: string) => `${uid}-${field}`;

  function patch(next: Partial<Values>, fields: EventField[] = []) {
    setValues((current) => ({ ...current, ...next }));
    setError(null);
    setSaved(null);
    if (fields.some((f) => fieldErrors[f])) {
      setFieldErrors((current) => {
        const copy = { ...current };
        for (const f of fields) delete copy[f];
        return copy;
      });
    }
  }

  const onText =
    (field: Exclude<EventField, "eligibleRoles" | "questions">, related: EventField[] = []) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      patch({ [field]: e.target.value } as Partial<Values>, [field, ...related]);

  function setQuestions(update: (rows: QuestionRow[]) => QuestionRow[]) {
    setValues((current) => ({ ...current, questions: update(current.questions) }));
    setError(null);
    setSaved(null);
    setQuestionErrors({});
    if (fieldErrors.questions) {
      setFieldErrors((current) => {
        const copy = { ...current };
        delete copy.questions;
        return copy;
      });
    }
  }

  function addQuestion() {
    if (values.questions.length >= EVENT_QUESTIONS_MAX) return;
    const key = `new-${nextKey.current++}`;
    setQuestions((rows) => [...rows, { key, id: null, label: "", required: false, long: false }]);
    // Focus the new question once it renders.
    window.requestAnimationFrame(() => document.getElementById(id(`question-${key}`))?.focus());
  }

  function moveQuestion(index: number, by: -1 | 1) {
    setQuestions((rows) => {
      const to = index + by;
      if (to < 0 || to >= rows.length) return rows;
      const copy = [...rows];
      [copy[index], copy[to]] = [copy[to], copy[index]];
      return copy;
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setSaved(null);
    const input: EventInput = {
      ...values,
      questions: values.questions.map(({ id: qid, label, required, long }) => ({ id: qid, label, required, long })),
    };
    startTransition(async () => {
      const result: EventActionResult = await reach(() => (event ? updateEvent(event.id, input) : createEvent(input)));
      if (result.ok) {
        setFieldErrors({});
        setQuestionErrors({});
        if (!event) {
          setBaseline(snapshot(values));
          toast({ message: "Event created", tone: "ok" });
          router.push(`/admin/events/${result.id}`);
          return;
        }
        // New questions now have their stored ids, so later saves keep them.
        // Anything typed while it saved stays, as unsaved changes.
        const storedIds = new Map(values.questions.map((row, i) => [row.key, result.questions[i]?.id ?? row.id]));
        const withStoredIds = (v: Values): Values => ({
          ...v,
          questions: v.questions.map((row) => ({ ...row, id: storedIds.get(row.key) ?? row.id })),
        });
        setValues(withStoredIds);
        setBaseline(snapshot(withStoredIds(values)));
        setSaved("Saved");
        return;
      }
      setError(result.error);
      const errors = result.fieldErrors ?? {};
      const qErrors = result.questionErrors ?? {};
      setFieldErrors(errors);
      setQuestionErrors(qErrors);
      const firstQuestion = Object.keys(qErrors).map(Number).sort((a, b) => a - b)[0];
      const first = ORDER.find((f) => errors[f]);
      if (first === "questions" && firstQuestion !== undefined && values.questions[firstQuestion]) {
        document.getElementById(id(`question-${values.questions[firstQuestion].key}`))?.focus();
      } else if (first === "questions") {
        document.getElementById(id("add-question"))?.focus();
      } else if (first === "eligibleRoles") {
        document.getElementById(id(first))?.querySelector("input")?.focus();
      } else if (first) {
        document.getElementById(id(first))?.focus();
      }
    });
  }

  const atLimit = values.questions.length >= EVENT_QUESTIONS_MAX;

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <Section title="Details" hint="All times are Pacific.">
        <Field id={id("title")} label="Title" error={fieldErrors.title} count={Array.from(values.title).length} max={EVENT_TITLE_MAX}>
          {(control) => (
            <Input {...control} value={values.title} onChange={onText("title")} autoComplete="off" required placeholder="Winter Demo Day" />
          )}
        </Field>
        <Select
          id={id("kind")}
          label="Kind"
          value={values.kind}
          onChange={onText("kind")}
          options={KIND_OPTIONS}
          placeholder="Choose a kind"
          required
          error={fieldErrors.kind}
          className="sm:max-w-xs"
        />
        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
          <Field id={id("startsAt")} label="Starts at" error={fieldErrors.startsAt}>
            {(control) => (
              <Input
                {...control}
                type="datetime-local"
                step={60}
                value={values.startsAt}
                onChange={onText("startsAt", ["endsAt"])}
                required
              />
            )}
          </Field>
          <Field id={id("endsAt")} label="Ends at" tag="Optional" error={fieldErrors.endsAt}>
            {(control) => (
              <Input
                {...control}
                type="datetime-local"
                step={60}
                min={values.startsAt || undefined}
                value={values.endsAt}
                onChange={onText("endsAt")}
              />
            )}
          </Field>
        </div>
        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-[1fr_200px]">
          <Field
            id={id("location")}
            label="Location"
            tag="Optional"
            error={fieldErrors.location}
            count={Array.from(values.location).length}
            max={EVENT_LOCATION_MAX}
          >
            {(control) => (
              <Input {...control} value={values.location} onChange={onText("location")} autoComplete="off" placeholder="CEMEX Auditorium" />
            )}
          </Field>
          <Field id={id("capacity")} label="Capacity" tag="Optional" error={fieldErrors.capacity}>
            {(control) => (
              <Input {...control} value={values.capacity} onChange={onText("capacity")} inputMode="numeric" autoComplete="off" placeholder="150" />
            )}
          </Field>
        </div>
        <Field
          id={id("description")}
          label="Description"
          tag="Optional"
          hint="Plain text. Shown on the public event page."
          error={fieldErrors.description}
          count={Array.from(values.description).length}
          max={EVENT_DESCRIPTION_MAX}
        >
          {(control) => <Textarea {...control} value={values.description} onChange={onText("description")} className="min-h-44" />}
        </Field>
      </Section>

      <Section title="Applications" hint="Who can apply, and until when.">
        <div id={id("eligibleRoles")}>
          <ChipGroup
            legend="Who can apply"
            options={ROLE_OPTIONS}
            value={values.eligibleRoles.filter((r) => ROLE_OPTIONS.some((o) => o.value === r))}
            onChange={(next) => patch({ eligibleRoles: next }, ["eligibleRoles"])}
            error={fieldErrors.eligibleRoles}
            hint="Founders apply once per startup."
          />
        </div>
        <div>
          <p className={cn(LABEL, "mb-2")}>Status</p>
          <Switch
            label="Applications open"
            onText="Open"
            offText="Closed"
            checked={values.applicationsOpen}
            onCheckedChange={(checked) => patch({ applicationsOpen: checked })}
          />
          {!values.published && <p className={cn(META, "mt-2")}>Opens only once published.</p>}
        </div>
        <Field
          id={id("applicationsCloseAt")}
          label="Applications close at"
          tag="Optional"
          hint="Pacific time. Leave blank to close them yourself."
          error={fieldErrors.applicationsCloseAt}
          className="sm:max-w-xs"
        >
          {(control) => (
            <Input
              {...control}
              type="datetime-local"
              step={60}
              value={values.applicationsCloseAt}
              onChange={onText("applicationsCloseAt")}
            />
          )}
        </Field>
      </Section>

      <Section
        title="Questions"
        hint={`Up to ${EVENT_QUESTIONS_MAX} plain-text applicant questions.`}
      >
        {values.questions.length > 0 ? (
          <ol className="space-y-4">
            {values.questions.map((q, i) => (
              <li key={q.key} className="rounded-paper border border-rule bg-paper-board p-4">
                <Field
                  id={id(`question-${q.key}`)}
                  label={`Question ${i + 1}`}
                  error={questionErrors[i]}
                  count={Array.from(q.label).length}
                  max={EVENT_QUESTION_LABEL_MAX}
                >
                  {(control) => (
                    <Input
                      {...control}
                      value={q.label}
                      autoComplete="off"
                      placeholder="What are you hoping to get from the event?"
                      onChange={(e) => {
                        const label = e.target.value;
                        setQuestions((rows) => rows.map((r) => (r.key === q.key ? { ...r, label } : r)));
                      }}
                    />
                  )}
                </Field>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Switch
                      label={`Question ${i + 1} required`}
                      onText="Required"
                      offText="Optional"
                      checked={q.required}
                      onCheckedChange={(required) =>
                        setQuestions((rows) => rows.map((r) => (r.key === q.key ? { ...r, required } : r)))
                      }
                    />
                    <Switch
                      label={`Question ${i + 1} long answer`}
                      onText="Long answer"
                      offText="Short answer"
                      checked={q.long}
                      onCheckedChange={(long) => setQuestions((rows) => rows.map((r) => (r.key === q.key ? { ...r, long } : r)))}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="quiet"
                      size="xs"
                      aria-disabled={i === 0 || undefined}
                      onClick={() => moveQuestion(i, -1)}
                      aria-label={`Move question ${i + 1} up`}
                      title="Move up"
                    >
                      <ArrowUp aria-hidden="true" strokeWidth={1.5} />
                    </Button>
                    <Button
                      variant="quiet"
                      size="xs"
                      aria-disabled={i === values.questions.length - 1 || undefined}
                      onClick={() => moveQuestion(i, 1)}
                      aria-label={`Move question ${i + 1} down`}
                      title="Move down"
                    >
                      <ArrowDown aria-hidden="true" strokeWidth={1.5} />
                    </Button>
                    <Button
                      variant="quiet"
                      size="xs"
                      onClick={() => {
                        setQuestions((rows) => rows.filter((r) => r.key !== q.key));
                        // At the limit Add is off until this renders.
                        window.requestAnimationFrame(() => document.getElementById(id("add-question"))?.focus());
                      }}
                      className="text-danger hover:text-danger"
                    >
                      <Trash2 aria-hidden="true" strokeWidth={1.5} />
                      Remove
                      <span className="sr-only"> question {i + 1}</span>
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm leading-5 text-ink-2">No questions yet.</p>
        )}
        {editing && values.questions.some((q) => q.id) && (
          <p className={META}>Editing keeps existing applicant answers.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button id={id("add-question")} variant="secondary" size="sm" onClick={addQuestion} disabled={atLimit}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            Add question
          </Button>
          <span className={cn(META, "tabular-nums")}>
            {values.questions.length} / {EVENT_QUESTIONS_MAX}
          </span>
        </div>
        <p aria-live="polite" className={fieldErrors.questions ? "text-sm leading-5 text-danger" : "sr-only"}>
          {fieldErrors.questions}
        </p>
      </Section>

      <Section title="Publishing" hint="Published events show on the events page.">
        <div>
          <p className={cn(LABEL, "mb-2")}>Visibility</p>
          <Switch
            label="Published"
            onText="Published"
            offText="Draft"
            checked={values.published}
            onCheckedChange={(published) => patch({ published })}
          />
        </div>
      </Section>

      <div className={cn(GRID_12, "border-t border-rule pt-8")}>
        <div className="col-span-4 sm:col-span-8 lg:col-span-8 lg:col-start-5">
          <SaveRow
            label={editing ? "Save event" : "Create event"}
            pendingLabel={editing ? "Saving…" : "Creating…"}
            pending={pending}
            dirty={editing ? dirty : undefined}
            savedMessage={saved}
            error={error}
          />
        </div>
      </div>
    </form>
  );
}
