"use client";

import { useRef, useState } from "react";
import { saveDraft, type DraftField, type DraftFormState } from "@/app/actions/admin-drafts";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input } from "@/components/paper/field";
import { submitWithoutReset, useFocusFirstError, useServerForm } from "@/components/paper/form";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { MAX_SECTORS, NAME_MAX, ONE_LINER_MAX, SECTORS, STAGES, charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The draft dossier form: create a draft, or edit an unclaimed one in place.
// Only startup facts the club already knows; nothing about a person.

export type DraftFields = {
  id: string;
  name: string;
  one_liner: string;
  website: string | null;
  stage: string | null;
  sectors: string[];
};

const INITIAL: DraftFormState = { status: "idle" };
const failed = (message: string): DraftFormState => ({ status: "error", message });
const STAGE_OPTIONS = STAGES.map((s) => ({ value: s.value, label: s.label }));

export function DraftForm({
  draft,
  onDone,
  onCancel,
}: {
  /** The draft to edit; omitted to create a new one. */
  draft?: DraftFields;
  /** Called after a successful save. */
  onDone?: () => void;
  /** Shows a Cancel button (editing). */
  onCancel?: () => void;
}) {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const prefix = draft ? `draft-${draft.id}` : "draft-new";

  const [name, setName] = useState(draft?.name ?? "");
  const [oneLiner, setOneLiner] = useState(draft?.one_liner ?? "");
  const [website, setWebsite] = useState(draft?.website ?? "");
  const [stage, setStage] = useState(draft?.stage ?? "");
  const [sectors, setSectors] = useState<string[]>(draft?.sectors ?? []);
  // Fields edited since the last submit hide their stale server error.
  const [edited, setEdited] = useState<ReadonlySet<DraftField>>(new Set());

  const [state, formAction, pending] = useServerForm<DraftFormState>(async (prev, formData) => {
    const result = await saveDraft(prev, formData);
    setEdited(new Set());
    if (result.status === "saved") {
      toast({ message: result.created ? "Draft created" : "Draft saved", tone: "ok" });
      if (result.created) {
        setName("");
        setOneLiner("");
        setWebsite("");
        setStage("");
        setSectors([]);
      }
      onDone?.();
    }
    return result;
  }, INITIAL, failed);
  useFocusFirstError(formRef, state);

  const dirty =
    name !== (draft?.name ?? "") ||
    oneLiner !== (draft?.one_liner ?? "") ||
    website !== (draft?.website ?? "") ||
    stage !== (draft?.stage ?? "") ||
    [...sectors].sort().join() !== [...(draft?.sectors ?? [])].sort().join();
  useUnsavedChangesWarning(dirty && !pending);

  const touch = (field: DraftField) => setEdited((prev) => (prev.has(field) ? prev : new Set(prev).add(field)));
  const errorFor = (field: DraftField) =>
    state.status === "error" && !edited.has(field) ? (state.fieldErrors?.[field] ?? null) : null;
  const formError = state.status === "error" && !state.fieldErrors ? state.message : null;

  return (
    <form ref={formRef} action={formAction} onSubmit={submitWithoutReset(formAction)} noValidate className="flex flex-col gap-5">
      {draft && <input type="hidden" name="id" value={draft.id} />}
      <Field
        id={`${prefix}-name`}
        label="Startup name"
        error={errorFor("name")}
        count={charLength(name)}
        max={NAME_MAX}
      >
        {(control) => (
          <Input
            {...control}
            name="name"
            value={name}
            required
            autoComplete="off"
            onChange={(e) => {
              setName(e.target.value);
              touch("name");
            }}
          />
        )}
      </Field>
      <Field
        id={`${prefix}-one-liner`}
        label="One-liner"
        hint="What the startup does, in one sentence."
        error={errorFor("one_liner")}
        count={charLength(oneLiner)}
        max={ONE_LINER_MAX}
      >
        {(control) => (
          <Input
            {...control}
            name="one_liner"
            value={oneLiner}
            required
            autoComplete="off"
            onChange={(e) => {
              setOneLiner(e.target.value);
              touch("one_liner");
            }}
          />
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${prefix}-website`} label="Website" tag="Optional" error={errorFor("website")}>
          {(control) => (
            <Input
              {...control}
              name="website"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="example.com"
              value={website}
              onChange={(e) => {
                setWebsite(e.target.value);
                touch("website");
              }}
            />
          )}
        </Field>
        <Select
          id={`${prefix}-stage`}
          name="stage"
          label="Stage"
          tag="Optional"
          placeholder="No stage"
          placeholderDisabled={false}
          options={STAGE_OPTIONS}
          value={stage}
          error={errorFor("stage")}
          onChange={(e) => {
            setStage(e.target.value);
            touch("stage");
          }}
        />
      </div>
      <ChipGroup
        name="sectors"
        legend="Sectors"
        options={SECTORS}
        value={sectors}
        limit={MAX_SECTORS}
        error={errorFor("sectors")}
        onChange={(next) => {
          setSectors(next);
          touch("sectors");
        }}
      />
      <p role="alert" className={cn(formError ? "text-sm leading-5 text-danger" : "sr-only")}>
        {formError}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending} loadingLabel={draft ? "Saving…" : "Creating…"}>
          {draft ? "Save draft" : "Create draft"}
        </Button>
        {onCancel && (
          <Button type="button" variant="quiet" onClick={onCancel} aria-disabled={pending || undefined}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
