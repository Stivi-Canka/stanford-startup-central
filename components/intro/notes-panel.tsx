"use client";

import { ChevronDown, NotebookPen } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { saveFollowNote } from "@/app/actions/notes";
import { buttonClass } from "@/components/paper/button";
import { Field, Textarea } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { FOCUS, META } from "@/components/paper/tokens";
import { FOLLOW_NOTE_MAX, PIPELINE_STAGES, pipelineStageLabel } from "@/lib/intros";
import { cn } from "@/lib/utils";

/**
 * Private notes and a pipeline stage on a startup you follow. Saved on your
 * follow (RLS: only you), so the startup's team never sees them.
 */
export function NotesPanel({
  startupId,
  initialNote,
  initialStage,
  defaultOpen = false,
  className,
}: {
  startupId: string;
  initialNote: string | null;
  initialStage: string | null;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [note, setNote] = useState(initialNote ?? "");
  const [stage, setStage] = useState(initialStage ?? "");
  const [saved, setSaved] = useState({ note: initialNote ?? "", stage: initialStage ?? "" });
  const [status, setStatus] = useState<{ tone: "ok" | "error"; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = useId();
  const dirty = note !== saved.note || stage !== saved.stage;
  // Closed, the summary still says whether a note exists.
  const summary = [pipelineStageLabel(saved.stage), saved.note ? "Notes" : null].filter(Boolean).join(" · ");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const result = await saveFollowNote(startupId, note, stage);
      if (!result.ok) return setStatus({ tone: "error", message: result.error });
      setSaved({ note: note.trim(), stage });
      setNote(note.trim());
      setStatus({ tone: "ok", message: "Saved" });
    });
  };

  return (
    <details open={defaultOpen || undefined} className={cn("group rounded-paper border border-rule-strong bg-paper-sheet print:hidden", className)}>
      <summary
        className={cn(
          FOCUS,
          "flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-paper px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden",
        )}
      >
        <NotebookPen aria-hidden="true" className="size-4" strokeWidth={1.5} />
        Private notes
        {summary && <span className={cn(META, "ml-1 truncate font-normal")}>{summary}</span>}
        <ChevronDown aria-hidden="true" className="ml-auto size-4 transition-transform duration-150 ease-out group-open:rotate-180 motion-reduce:transition-none" strokeWidth={1.5} />
      </summary>
      <form onSubmit={submit} className="space-y-4 border-t border-rule p-4">
        <Select
          id={`${ids}-stage`}
          label="Stage"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          options={[{ value: "", label: "No stage" }, ...PIPELINE_STAGES.map((s) => ({ value: s.value, label: s.label }))]}
        />
        <Field id={`${ids}-note`} label="Notes" hint="Only you can see these." count={Array.from(note).length} max={FOLLOW_NOTE_MAX}>
          {(control) => (
            <Textarea {...control} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-28" />
          )}
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            aria-disabled={pending || undefined}
            className={buttonClass({ variant: dirty ? "primary" : "secondary", size: "sm", loading: pending })}
          >
            Save notes
          </button>
          <p
            aria-live="polite"
            className={cn("text-sm leading-5", status?.tone === "error" ? "text-danger" : "text-ink-2", !status && "sr-only")}
          >
            {status?.message ?? ""}
          </p>
        </div>
      </form>
    </details>
  );
}
