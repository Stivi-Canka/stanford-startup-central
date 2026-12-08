"use client";

import { useActionState, useRef, useState } from "react";
import { updateStartup } from "@/app/dashboard/startup/actions";
import { APP_BUTTON, AppSection } from "@/components/app/ui";
import { FormStatus, FoundersEditor, submitWithoutReset, useFocusFirstError } from "@/components/dashboard/founder/fields";
import {
  FoundedYearField,
  LocationField,
  NameField,
  OneLinerField,
  RaisingField,
  SectorsField,
  StageField,
  TeamSizeField,
  WebsiteField,
  oneLinerLength,
} from "@/components/dashboard/founder/startup-fields";
import { folderDraft, type StartupFormState, type StartupValues } from "@/components/dashboard/founder/startup-model";
import { StartupFolder } from "@/components/startups/folder";
import type { FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The edit form for the founder's startup, with a live preview of its
// catalogue folder that follows what's typed. Saving keeps the founder on the
// page with a confirmation; errors are linked to their fields and the first
// one gets focus. The Server Action re-checks everything.

const ID = "edit";
const initialState: StartupFormState = { status: "idle" };

type Draft = Pick<StartupValues, "name" | "one_liner" | "stage" | "sectors" | "raising">;

export function StartupEditor({
  initialValues,
  base,
  maxYear,
}: {
  initialValues: StartupValues;
  /** The parts of the folder the form doesn't change: id (the emblem's seed), slug and logo. */
  base: Pick<FolderStartup, "id" | "slug" | "logo_path">;
  maxYear: number;
}) {
  const [state, formAction, pending] = useActionState(updateStartup, initialState);
  // A page posted without JavaScript comes back with what was typed.
  const values = state.values ?? initialValues;
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [draft, setDraft] = useState<Draft>(() => ({
    name: values.name,
    one_liner: values.one_liner,
    stage: values.stage,
    sectors: values.sectors,
    raising: values.raising,
  }));
  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const rowErrors = state.status === "error" ? state.rowErrors : undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <aside aria-label="Catalogue preview" className="lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1">
        <AppSection as="div" title="Catalogue preview" meta="Live" bodyClassName="grid gap-4 pt-6">
          <div className="mx-auto w-full max-w-[300px]">
            <StartupFolder startup={folderDraft(draft, base)} href={null} />
          </div>
          <p className="font-mono text-xs leading-relaxed text-app-faint">
            The folder updates as you type. Website, location, team and founders show on your dossier.
          </p>
        </AppSection>
      </aside>

      <form
        ref={formRef}
        action={formAction}
        onSubmit={submitWithoutReset(formAction)}
        noValidate
        aria-busy={pending || undefined}
        // Fields scrolled into view (Tab, focus on an error) stop above the sticky
        // save bar instead of behind it: about 110px tall on phones, 75px from sm.
        className="grid min-w-0 gap-8 lg:col-start-1 lg:row-start-1 [&>section_*]:scroll-mb-40 sm:[&>section_*]:scroll-mb-24"
      >
        <AppSection id="edit-basics" title="Basics" bodyClassName="grid gap-6 pt-7">
          <NameField idPrefix={ID} defaultValue={values.name} onChange={set("name")} error={errors.name} />
          <OneLinerField
            idPrefix={ID}
            defaultValue={values.one_liner}
            length={oneLinerLength(draft.one_liner)}
            onChange={set("one_liner")}
            error={errors.one_liner}
          />
          <div className="max-w-md">
            <WebsiteField idPrefix={ID} defaultValue={values.website} error={errors.website} />
          </div>
        </AppSection>

        <AppSection id="edit-details" title="Stage and sectors" bodyClassName="grid gap-7 pt-7">
          <StageField idPrefix={ID} defaultValue={values.stage} onChange={set("stage")} error={errors.stage} />
          <SectorsField idPrefix={ID} value={draft.sectors} onChange={set("sectors")} error={errors.sectors} />
          <RaisingField idPrefix={ID} defaultValue={values.raising} onChange={set("raising")} error={errors.raising} />
        </AppSection>

        <AppSection id="edit-team" title="Team" bodyClassName="grid gap-7 pt-7">
          <div className="grid gap-6 sm:grid-cols-3">
            <LocationField idPrefix={ID} defaultValue={values.location} error={errors.location} />
            <FoundedYearField idPrefix={ID} defaultValue={values.founded_year} maxYear={maxYear} error={errors.founded_year} />
            <TeamSizeField idPrefix={ID} defaultValue={values.team_size} error={errors.team_size} />
          </div>
          <FoundersEditor idPrefix={ID} initial={values.founders} rowErrors={rowErrors} error={errors.founders} />
        </AppSection>

        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-3 border-t border-app-line bg-app-bg/95 px-1 py-4 sm:flex-row sm:items-center sm:justify-between">
          <FormStatus pending={pending} pendingText="Saving your changes…" state={state} />
          <button type="submit" disabled={pending} className={cn(APP_BUTTON.primary, "shrink-0 [@media(pointer:coarse)]:h-11")}>
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
