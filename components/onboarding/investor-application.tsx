"use client";

import { useRef, useState } from "react";
import { applyAsInvestor, type InvestorApplicationState, type InvestorField } from "@/app/actions/investor";
import { STEP_LEDE, STEP_TITLE } from "@/components/onboarding/shared";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { submitWithoutReset, useFocusFirstError, useServerForm } from "@/components/paper/form";
import { Select } from "@/components/paper/select";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { DISPLAY_NAME_MAX, FIRM_NAME_MAX, INVESTOR_TYPES, TITLE_MAX } from "@/lib/profiles";

const INITIAL: InvestorApplicationState = { status: "idle" };
const failed = (message: string): InvestorApplicationState => ({ status: "error", message });

export type InvestorApplicationDefaults = Partial<Record<InvestorField, string | null>>;

/** The investor application: what the admins check before founders see an intro request. */
export function InvestorApplication({ defaults, again }: { defaults: InvestorApplicationDefaults; again: boolean }) {
  const [state, formAction, pending] = useServerForm(applyAsInvestor, INITIAL, failed);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  // Fields changed since the last answer: their error no longer applies.
  const [edited, setEdited] = useState<{ since: InvestorApplicationState; fields: ReadonlySet<string> }>({
    since: state,
    fields: new Set(),
  });
  const editedNow = edited.since === state ? edited.fields : new Set<string>();
  const errorFor = (field: InvestorField) => (editedNow.has(field) ? undefined : state.errors?.[field]);
  const valueFor = (field: InvestorField) => state.values?.[field] ?? defaults[field] ?? "";
  const touch = (field: InvestorField) => {
    if (!editedNow.has(field)) setEdited({ since: state, fields: new Set([...editedNow, field]) });
  };

  const [type, setType] = useState(valueFor("investor_type"));
  const formError = state.status === "error" && !state.errors && editedNow.size === 0 ? state.message : null;
  useUnsavedChangesWarning(editedNow.size > 0 && !pending);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      className="flex flex-col gap-5"
    >
      <div>
        <h1 className={STEP_TITLE}>{again ? "Apply again" : "Apply as an investor"}</h1>
        <p className={STEP_LEDE}>An admin reviews this before you can request intros.</p>
      </div>

      <Field id="application-name" label="Full name" error={errorFor("display_name")}>
        {(control) => (
          <Input
            {...control}
            name="display_name"
            autoComplete="name"
            maxLength={DISPLAY_NAME_MAX}
            placeholder="Jordan Patel"
            defaultValue={valueFor("display_name")}
            onChange={() => touch("display_name")}
            required
          />
        )}
      </Field>

      <Select
        id="application-type"
        name="investor_type"
        label="Investor type"
        placeholder="Select investor type"
        options={INVESTOR_TYPES}
        value={type}
        error={errorFor("investor_type")}
        onChange={(event) => {
          setType(event.target.value);
          touch("investor_type");
        }}
        required
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="application-firm" label="Firm" error={errorFor("firm_name")}>
          {(control) => (
            <Input
              {...control}
              name="firm_name"
              autoComplete="organization"
              maxLength={FIRM_NAME_MAX}
              placeholder="Sequoia, Independent…"
              defaultValue={valueFor("firm_name")}
              onChange={() => touch("firm_name")}
              required
            />
          )}
        </Field>
        <Field id="application-title" label="Title" error={errorFor("title")}>
          {(control) => (
            <Input
              {...control}
              name="title"
              autoComplete="organization-title"
              maxLength={TITLE_MAX}
              placeholder="Partner, Principal, Angel…"
              defaultValue={valueFor("title")}
              onChange={() => touch("title")}
              required
            />
          )}
        </Field>
      </div>

      <Field id="application-linkedin" label="LinkedIn" error={errorFor("linkedin_url")}>
        {(control) => (
          <Input
            {...control}
            name="linkedin_url"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="linkedin.com/in/…"
            defaultValue={valueFor("linkedin_url")}
            onChange={() => touch("linkedin_url")}
            required
          />
        )}
      </Field>

      <Field
        id="application-website"
        label="Website"
        tag={type === "angel" ? "Optional" : undefined}
        error={errorFor("website")}
      >
        {(control) => (
          <Input
            {...control}
            name="website"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="firm.com"
            defaultValue={valueFor("website")}
            onChange={() => touch("website")}
            required={type !== "angel"}
          />
        )}
      </Field>

      {formError && (
        <p role="alert" className="text-sm leading-5 text-danger">
          {formError}
        </p>
      )}

      <div className="grid border-t border-rule pt-5 sm:flex sm:justify-end">
        <Button type="submit" loading={pending} loadingLabel="Sending…" className="w-full sm:w-auto">
          Send application
        </Button>
      </div>
    </form>
  );
}
