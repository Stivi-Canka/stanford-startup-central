"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { saveFollowNote } from "@/app/actions/notes";
import { Field, Textarea } from "@/components/paper/field";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { FOCUS, META } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { FOLLOW_NOTE_MAX, PIPELINE_STAGES, pipelineStageLabel } from "@/lib/intros";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

/**
 * Private notes and a pipeline stage on a startup you follow. Saved on your
 * follow (RLS: only you), so the startup's team never sees them.
 */
export function NotesPanel({
  startupId,
  initialNote,
  initialStage,
  className,
}: {
  startupId: string;
  initialNote: string | null;
  initialStage: string | null;
  className?: string;
}) {
  const [note, setNote] = useState(initialNote ?? "");
  const [stage, setStage] = useState(initialStage ?? "");
  const [saved, setSaved] = useState({ note: initialNote ?? "", stage: initialStage ?? "" });
  const [status, setStatus] = useState<{ tone: "ok" | "error"; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // Closed <details> content skips style updates, so the open animation would
  // play only once. The form is keyed by the close count instead: each close
  // swaps in a fresh form while hidden, which animates when next shown.
  const [closes, setCloses] = useState(0);
  const ids = useId();
  const dirty = note !== saved.note || stage !== saved.stage;
  useUnsavedChangesWarning(dirty);
  // Closed, the summary still says whether a note exists.
  const summary = [pipelineStageLabel(saved.stage), saved.note ? "Notes" : null].filter(Boolean).join(" · ");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setStatus(null);
    startTransition(async () => {
      const result = await reach(() => saveFollowNote(startupId, note, stage));
      if (!result.ok) return setStatus({ tone: "error", message: result.error });
      setSaved({ note: note.trim(), stage });
      // Whatever was typed while it saved stays.
      setNote((current) => (current === note ? note.trim() : current));
      setStatus({ tone: "ok", message: "Saved" });
    });
  };

  return (
    // A hairline box with no icon: under every followed folder it should read
    // as part of the folder's record, not as another card.
    <details
      onToggle={(event) => {
        if (!event.currentTarget.open) setCloses((n) => n + 1);
      }}
      className={cn("group rounded-paper border border-rule bg-paper-sheet print:hidden", className)}
    >
      <summary
        className={cn(
          FOCUS,
          "flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-paper px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden",
        )}
      >
        Private notes
        {/* The stage is what an investor scans the list for, so it reads in ink-2. */}
        {summary && <span className={cn(META, "ml-1 truncate font-normal text-ink-2")}>{summary}</span>}
        <ChevronDown aria-hidden="true" className="ml-auto size-4 transition-transform duration-150 ease-out group-open:rotate-180 motion-reduce:transition-none" strokeWidth={1.5} />
      </summary>
      <form
        key={closes}
        onSubmit={submit}
        className="space-y-4 border-t border-rule p-4 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
      >
        <Select
          id={`${ids}-stage`}
          label="Stage"
          value={stage}
          onChange={(e) => {
            setStage(e.target.value);
            setStatus(null);
          }}
          options={[{ value: "", label: "No stage" }, ...PIPELINE_STAGES.map((s) => ({ value: s.value, label: s.label }))]}
        />
        <Field id={`${ids}-note`} label="Notes" count={Array.from(note).length} max={FOLLOW_NOTE_MAX}>
          {(control) => (
            <Textarea
              {...control}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setStatus(null);
              }}
              // Grows with the note, so a long one never hides its last line; long unbroken
              // text (a pasted URL) wraps instead of widening the column.
              className="max-h-[28rem] min-h-28 [field-sizing:content] [overflow-wrap:anywhere]"
            />
          )}
        </Field>
        <SaveRow
          label="Save notes"
          size="sm"
          pending={pending}
          dirty={dirty}
          savedMessage={status?.tone === "ok" ? status.message : null}
          error={status?.tone === "error" ? status.message : null}
        />
      </form>
    </details>
  );
}
