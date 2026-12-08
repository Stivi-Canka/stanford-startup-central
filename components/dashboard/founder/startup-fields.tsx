"use client";

import { CharCount, APP_INPUT_LINE } from "@/components/app/ui";
import { ChoiceGroup, Field, describedBy, useHydrated } from "@/components/dashboard/founder/fields";
import { FOUNDED_YEAR_MIN, MAX_SECTORS, ONE_LINER_MAX, SECTORS, STAGES, charLength } from "@/lib/startups";
import type { StartupField } from "@/components/dashboard/founder/startup-model";

// The startup profile's fields, shared by the guided create flow and the edit
// form. Inputs are uncontrolled (the forms never reset them; see
// submitWithoutReset), with onChange reporting values for counters and the
// live preview. Ids are prefixed per form, so two forms never clash.

type FieldProps = {
  idPrefix: string;
  error?: string;
};

export const fieldId = (idPrefix: string, field: StartupField) => `${idPrefix}-${field}`;
export const errorId = (idPrefix: string, field: StartupField) => `${idPrefix}-${field}-error`;

function textInputProps(idPrefix: string, field: StartupField, error: string | undefined, hintId?: string) {
  return {
    id: fieldId(idPrefix, field),
    name: field,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(hintId, error && errorId(idPrefix, field)),
    className: APP_INPUT_LINE,
  } as const;
}

export function NameField({ idPrefix, error, defaultValue, onChange }: FieldProps & { defaultValue: string; onChange?: (value: string) => void }) {
  return (
    <Field label="Name" htmlFor={fieldId(idPrefix, "name")} error={error} errorId={errorId(idPrefix, "name")}>
      <input
        {...textInputProps(idPrefix, "name", error)}
        defaultValue={defaultValue}
        required
        autoComplete="organization"
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
      />
    </Field>
  );
}

export function OneLinerField({
  idPrefix,
  error,
  defaultValue,
  length,
  onChange,
}: FieldProps & { defaultValue: string; length: number; onChange: (value: string) => void }) {
  const countId = `${idPrefix}-one_liner-count`;
  const hintId = `${idPrefix}-one_liner-hint`;
  return (
    <Field
      label="One-liner"
      htmlFor={fieldId(idPrefix, "one_liner")}
      counter={<CharCount id={countId} count={length} max={ONE_LINER_MAX} />}
      hint="What it does, in a sentence. It's the first thing people read on your folder."
      hintId={hintId}
      error={error}
      errorId={errorId(idPrefix, "one_liner")}
    >
      <input
        {...textInputProps(idPrefix, "one_liner", error)}
        aria-describedby={describedBy(countId, hintId, error && errorId(idPrefix, "one_liner"))}
        defaultValue={defaultValue}
        required
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

/** The one-liner's length as the database counts it, ignoring spaces at the ends. */
export const oneLinerLength = (value: string) => charLength(value.replace(/\s+/g, " ").trim());

export function WebsiteField({ idPrefix, error, defaultValue }: FieldProps & { defaultValue: string }) {
  const hintId = `${idPrefix}-website-hint`;
  return (
    <Field
      label="Website"
      optional
      htmlFor={fieldId(idPrefix, "website")}
      hint="A full address, starting with https://"
      hintId={hintId}
      error={error}
      errorId={errorId(idPrefix, "website")}
    >
      <input
        {...textInputProps(idPrefix, "website", error, hintId)}
        type="url"
        inputMode="url"
        defaultValue={defaultValue}
        placeholder="https://"
        autoComplete="url"
        spellCheck={false}
      />
    </Field>
  );
}

const STAGE_OPTIONS = [...STAGES, { value: "", label: "Not saying" }];

export function StageField({ idPrefix, error, defaultValue, onChange }: FieldProps & { defaultValue: string; onChange?: (value: string) => void }) {
  return (
    <ChoiceGroup
      legend="Stage"
      optional
      name="stage"
      type="radio"
      options={STAGE_OPTIONS}
      defaultChecked={[defaultValue]}
      onChange={onChange ? ([value]) => onChange(value ?? "") : undefined}
      error={error}
      idPrefix={`${idPrefix}-stage`}
    />
  );
}

export function SectorsField({ idPrefix, error, value, onChange }: FieldProps & { value: string[]; onChange: (value: string[]) => void }) {
  const hydrated = useHydrated();
  const full = value.length >= MAX_SECTORS;
  return (
    <ChoiceGroup
      legend="Sectors"
      optional
      name="sectors"
      type="checkbox"
      options={SECTORS}
      checked={value}
      onChange={onChange}
      // Only stop at the limit once JavaScript runs; without it the server checks.
      disabled={(v) => hydrated && full && !value.includes(v)}
      hint={`Up to ${MAX_SECTORS}. ${value.length} of ${MAX_SECTORS} chosen.`}
      error={error}
      idPrefix={`${idPrefix}-sectors`}
    />
  );
}

const RAISING_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "", label: "Not saying" },
];

export function RaisingField({ idPrefix, error, defaultValue, onChange }: FieldProps & { defaultValue: string; onChange?: (value: string) => void }) {
  return (
    <ChoiceGroup
      legend="Raising now?"
      name="raising"
      type="radio"
      options={RAISING_OPTIONS}
      defaultChecked={[defaultValue]}
      onChange={onChange ? ([value]) => onChange(value ?? "") : undefined}
      hint="Raising shows as a small mark on your folder."
      error={error}
      idPrefix={`${idPrefix}-raising`}
    />
  );
}

export function LocationField({ idPrefix, error, defaultValue }: FieldProps & { defaultValue: string }) {
  return (
    <Field label="Location" optional htmlFor={fieldId(idPrefix, "location")} error={error} errorId={errorId(idPrefix, "location")}>
      <input {...textInputProps(idPrefix, "location", error)} defaultValue={defaultValue} placeholder="Palo Alto, CA" autoComplete="off" />
    </Field>
  );
}

export function FoundedYearField({ idPrefix, error, defaultValue, maxYear }: FieldProps & { defaultValue: string; maxYear: number }) {
  const hintId = `${idPrefix}-founded_year-hint`;
  return (
    <Field
      label="Year founded"
      optional
      htmlFor={fieldId(idPrefix, "founded_year")}
      hint={`${FOUNDED_YEAR_MIN} to ${maxYear}`}
      hintId={hintId}
      error={error}
      errorId={errorId(idPrefix, "founded_year")}
    >
      <input
        {...textInputProps(idPrefix, "founded_year", error, hintId)}
        defaultValue={defaultValue}
        inputMode="numeric"
        autoComplete="off"
        placeholder={String(maxYear - 1)}
      />
    </Field>
  );
}

export function TeamSizeField({ idPrefix, error, defaultValue }: FieldProps & { defaultValue: string }) {
  const hintId = `${idPrefix}-team_size-hint`;
  return (
    <Field
      label="Team size"
      optional
      htmlFor={fieldId(idPrefix, "team_size")}
      hint="People on the team"
      hintId={hintId}
      error={error}
      errorId={errorId(idPrefix, "team_size")}
    >
      <input {...textInputProps(idPrefix, "team_size", error, hintId)} defaultValue={defaultValue} inputMode="numeric" autoComplete="off" placeholder="4" />
    </Field>
  );
}
