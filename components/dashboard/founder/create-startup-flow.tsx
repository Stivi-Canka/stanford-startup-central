"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createStartup } from "@/app/dashboard/startup/actions";
import { APP_BUTTON, AppSection } from "@/components/app/ui";
import { FormStatus, FoundersEditor, submitWithoutReset, useHydrated } from "@/components/dashboard/founder/fields";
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
import {
  CREATE_STEPS,
  EMPTY_STARTUP_VALUES,
  basicsErrors,
  firstStepWithError,
  type StartupErrors,
  type StartupField,
  type StartupFormState,
} from "@/components/dashboard/founder/startup-model";
import { cn } from "@/lib/utils";

// The guided "Create your startup" flow: three short steps on one page, with
// one "Create startup" submit at the end. Before JavaScript runs (or without
// it), every step shows at once as one long form with the button at the
// bottom. With it, one step shows at a time, Back and Next move between them,
// and only the first step (name and one-liner) is checked before moving on;
// the server checks everything again.

const ID = "create";
const initialState: StartupFormState = { status: "idle" };

export function CreateStartupFlow({ maxYear }: { maxYear: number }) {
  const [state, formAction, pending] = useActionState(createStartup, initialState);
  const hydrated = useHydrated();
  const values = state.values ?? EMPTY_STARTUP_VALUES;

  const formRef = useRef<HTMLFormElement>(null);
  // A page posted without JavaScript may come back with errors: start on their step.
  const [step, setStep] = useState(() => firstStepWithError(state) ?? 0);
  const [oneLiner, setOneLiner] = useState(() => oneLinerLength(values.one_liner));
  const [sectors, setSectors] = useState<string[]>(() => values.sectors);
  // Errors found in the browser before Next; they hide the server's for the same field.
  const [clientErrors, setClientErrors] = useState<StartupErrors>({});
  // Fields checked again in the browser since the last submit: their server errors are stale.
  const [cleared, setCleared] = useState<StartupField[]>([]);
  // Where focus goes once the new step is on screen.
  const focusRequest = useRef<"step" | "error" | null>(null);

  // A new result from the server: jump to the first step with a problem.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setClientErrors({});
    setCleared([]);
    if (state.status === "error") {
      const errorStep = firstStepWithError(state);
      if (errorStep !== null) setStep(errorStep);
    }
  }

  const serverErrors = state.errors ?? {};
  const errorFor = (field: StartupField) => clientErrors[field] ?? (cleared.includes(field) ? undefined : serverErrors[field]);
  const rowErrors = cleared.includes("founders") ? undefined : state.rowErrors;

  // After a failed submit, focus the first invalid field of the step shown.
  useEffect(() => {
    if (state.status === "error") focusRequest.current = "error";
  }, [state]);

  useEffect(() => {
    const request = focusRequest.current;
    if (!request) return;
    focusRequest.current = null;
    const section = formRef.current?.querySelector<HTMLElement>(`[data-step="${step}"]`);
    if (!section) return;
    const target =
      (request === "error" && section.querySelector<HTMLElement>("[aria-invalid='true']")) ||
      section.querySelector<HTMLElement>("input:not([type=hidden]):not(:disabled), textarea, select");
    target?.focus();
  });

  const last = CREATE_STEPS.length - 1;
  const stepped = hydrated;

  function goTo(next: number) {
    setStep(next);
    focusRequest.current = "step";
  }

  function next() {
    if (step === 0) {
      const form = formRef.current;
      const read = (name: string) => {
        const el = form?.elements.namedItem(name);
        return el instanceof HTMLInputElement ? el.value : "";
      };
      const errors = basicsErrors(read("name"), read("one_liner"));
      setClientErrors(errors);
      setCleared((c) => [...new Set([...c, ...CREATE_STEPS[0].fields])]);
      if (Object.keys(errors).length > 0) {
        // Show the messages, then focus the first one.
        focusRequest.current = "error";
        return;
      }
    }
    goTo(Math.min(step + 1, last));
  }

  // Enter in a text field moves to the next step (there's no submit button until the last one).
  function onKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if (!stepped || step >= last || event.key !== "Enter" || event.nativeEvent.isComposing) return;
    const target = event.target;
    if (target instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "file"].includes(target.type)) {
      event.preventDefault();
      next();
    }
  }

  const onSubmit = submitWithoutReset(formAction);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      aria-busy={pending || undefined}
      onKeyDown={onKeyDown}
      onSubmit={(event) => {
        // Enter in a field moves on instead of creating the startup early.
        if (stepped && step < last) {
          event.preventDefault();
          next();
          return;
        }
        onSubmit(event);
      }}
      className="grid gap-8"
    >
      <ol aria-label="Steps" className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs">
        {CREATE_STEPS.map((s, i) => {
          const current = stepped && i === step;
          const done = stepped && i < step;
          return (
            <li key={s.title} aria-current={current ? "step" : undefined} className={cn("inline-flex items-center gap-2", current ? "text-app-text" : done ? "text-app-muted" : "text-app-faint")}>
              <span aria-hidden="true" className={current ? "text-app-gold" : undefined}>
                {current || done ? "●" : "○"}
              </span>
              <span>
                {i + 1}. {s.title}
                {done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>

      {stepped && (
        <p className="sr-only" aria-live="polite">
          Step {step + 1} of {CREATE_STEPS.length}: {CREATE_STEPS[step].title}
        </p>
      )}

      <div className="grid gap-8">
        <AppSection
          as="div"
          title={CREATE_STEPS[0].title}
          meta={`step 1 of ${CREATE_STEPS.length}`}
          className={cn(stepped && step !== 0 && "hidden")}
          bodyClassName="grid gap-6 pt-7"
        >
          <div data-step="0" className="grid gap-6">
            <NameField idPrefix={ID} defaultValue={values.name} error={errorFor("name")} />
            <OneLinerField
              idPrefix={ID}
              defaultValue={values.one_liner}
              length={oneLiner}
              onChange={(v) => setOneLiner(oneLinerLength(v))}
              error={errorFor("one_liner")}
            />
          </div>
        </AppSection>

        <AppSection
          as="div"
          title={CREATE_STEPS[1].title}
          meta={`step 2 of ${CREATE_STEPS.length}`}
          className={cn(stepped && step !== 1 && "hidden")}
          bodyClassName="pt-7"
        >
          <div data-step="1" className="grid gap-7">
            <p className="-mt-1 text-sm text-app-muted">All optional. Add what you&apos;re happy to share.</p>
            <StageField idPrefix={ID} defaultValue={values.stage} error={errorFor("stage")} />
            <SectorsField idPrefix={ID} value={sectors} onChange={setSectors} error={errorFor("sectors")} />
            <RaisingField idPrefix={ID} defaultValue={values.raising} error={errorFor("raising")} />
            <div className="max-w-md">
              <WebsiteField idPrefix={ID} defaultValue={values.website} error={errorFor("website")} />
            </div>
          </div>
        </AppSection>

        <AppSection
          as="div"
          title={CREATE_STEPS[2].title}
          meta={`step 3 of ${CREATE_STEPS.length}`}
          className={cn(stepped && step !== 2 && "hidden")}
          bodyClassName="pt-7"
        >
          <div data-step="2" className="grid gap-7">
            <p className="-mt-1 text-sm text-app-muted">All optional. Founders show on your dossier.</p>
            <div className="grid gap-6 sm:grid-cols-3">
              <LocationField idPrefix={ID} defaultValue={values.location} error={errorFor("location")} />
              <FoundedYearField idPrefix={ID} defaultValue={values.founded_year} maxYear={maxYear} error={errorFor("founded_year")} />
              <TeamSizeField idPrefix={ID} defaultValue={values.team_size} error={errorFor("team_size")} />
            </div>
            <FoundersEditor idPrefix={ID} initial={values.founders} rowErrors={rowErrors} error={errorFor("founders")} />
          </div>
        </AppSection>
      </div>

      <div className="flex flex-col gap-4 border-t border-app-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <FormStatus pending={pending} pendingText="Creating your startup…" state={state} />
        <div className="flex flex-wrap items-center gap-3">
          {stepped && step > 0 && (
            <button type="button" onClick={() => goTo(step - 1)} className={cn(APP_BUTTON.secondary, "[@media(pointer:coarse)]:h-11")}>
              Back
            </button>
          )}
          {stepped && step < last ? (
            <button type="button" onClick={next} className={cn(APP_BUTTON.primary, "[@media(pointer:coarse)]:h-11")}>
              Next
            </button>
          ) : (
            <button type="submit" disabled={pending} className={cn(APP_BUTTON.primary, "[@media(pointer:coarse)]:h-11")}>
              {pending ? "Creating…" : "Create startup"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
