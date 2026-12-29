"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { createRole, updateRole, type RoleField, type RoleInput } from "@/app/actions/roles";
import { Button } from "@/components/paper/button";
import { Field, Input, Textarea } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { META, SMALL } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { reach } from "@/lib/reach";
import {
  COMP_PERIODS,
  ROLE_AREAS,
  ROLE_COMMITMENTS,
  ROLE_DESCRIPTION_MAX,
  ROLE_LOCATIONS,
  ROLE_TITLE_MAX,
  ROLE_TYPES,
  type StartupRole,
} from "@/lib/roles";
import { cn } from "@/lib/utils";

// The form for adding or editing a role on the founder's Roles tab. Values are
// kept as typed and checked on the server (app/actions/roles.ts mirrors the
// startup_roles constraints); its field messages come back here, and the first
// field with a message takes focus.

type Values = Record<RoleField, string>;

/** Fields in reading order, for focusing the first one with a message. */
const ORDER: RoleField[] = [
  "title",
  "type",
  "area",
  "location",
  "commitment",
  "compMin",
  "compMax",
  "compPeriod",
  "equityMin",
  "equityMax",
  "description",
];

const toText = (n: number | null | undefined) => (n == null ? "" : String(n));

function initialValues(role?: StartupRole | null): Values {
  return {
    title: role?.title ?? "",
    type: role?.type ?? "",
    area: role?.area ?? "",
    location: role?.location ?? "",
    commitment: role?.commitment ?? "",
    compMin: toText(role?.comp_min),
    compMax: toText(role?.comp_max),
    compPeriod: role?.comp_period ?? "",
    equityMin: toText(role?.equity_min),
    equityMax: toText(role?.equity_max),
    description: role?.description ?? "",
  };
}

const toOptions = (list: readonly { value: string; label: string }[]) => list.map(({ value, label }) => ({ value, label }));
const TYPE_OPTIONS = toOptions(ROLE_TYPES);
const AREA_OPTIONS = toOptions(ROLE_AREAS);
const LOCATION_OPTIONS = toOptions(ROLE_LOCATIONS);
const COMMITMENT_OPTIONS = toOptions(ROLE_COMMITMENTS);
const PERIOD_OPTIONS = COMP_PERIODS.map(({ value, label }) => ({ value, label: label.charAt(0).toUpperCase() + label.slice(1) }));

export function RoleForm({
  role,
  onDone,
  onCancel,
  onDirtyChange,
  className,
}: {
  /** The role being edited; omit to add one. */
  role?: StartupRole | null;
  /** After a successful save. */
  onDone: (message: string) => void;
  onCancel: () => void;
  /** Tells the caller when there are changes to lose, so closing can ask first. */
  onDirtyChange: (dirty: boolean) => void;
  className?: string;
}) {
  const uid = useId();
  const [initial] = useState<Values>(() => initialValues(role));
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RoleField, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const id = (field: RoleField) => `${uid}-${field}`;
  const editing = Boolean(role);
  const dirty = ORDER.some((field) => values[field] !== initial[field]);
  useUnsavedChangesWarning(dirty);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  // Opened in place by "Add a role": start at the title. (The edit dialog moves focus itself.)
  const titleId = id("title");
  useEffect(() => {
    if (!editing) document.getElementById(titleId)?.focus();
  }, [editing, titleId]);

  const set = (field: RoleField) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
    // A changed pay or equity value can settle its partner's range message too.
    const related: RoleField[] =
      field === "compMin" || field === "compMax" || field === "compPeriod"
        ? ["compMin", "compMax", "compPeriod"]
        : field === "equityMin" || field === "equityMax"
          ? ["equityMin", "equityMax"]
          : [field];
    setFieldErrors((current) => {
      if (!related.some((f) => current[f])) return current;
      const next = { ...current };
      for (const f of related) delete next[f];
      return next;
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setError(null);
    const input: RoleInput = values;
    startTransition(async () => {
      const result = await reach(() => (role ? updateRole(role.id, input) : createRole(input)));
      if (result.ok) {
        onDone(role ? "Role saved" : "Role added");
        return;
      }
      setError(result.error);
      const errors = "fieldErrors" in result ? (result.fieldErrors ?? {}) : {};
      setFieldErrors(errors);
      const first = ORDER.find((f) => errors[f]);
      if (first) document.getElementById(id(first))?.focus();
    });
  };

  const hasPay = Boolean(values.compMin.trim() || values.compMax.trim());

  return (
    <form onSubmit={submit} noValidate className={cn("space-y-6", className)}>
      <Field
        id={id("title")}
        label="Title"
        error={fieldErrors.title}
        count={Array.from(values.title).length}
        max={ROLE_TITLE_MAX}
      >
        {(control) => (
          <Input
            {...control}
            value={values.title}
            onChange={set("title")}
            autoComplete="off"
            required
            placeholder="Founding engineer"
          />
        )}
      </Field>

      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
        <Select
          id={id("type")}
          label="Type"
          value={values.type}
          onChange={set("type")}
          options={TYPE_OPTIONS}
          placeholder="Choose a type"
          required
          error={fieldErrors.type}
        />
        <Select
          id={id("area")}
          label="Area"
          tag="Optional"
          value={values.area}
          onChange={set("area")}
          options={AREA_OPTIONS}
          placeholder="Not specified"
          placeholderDisabled={false}
          error={fieldErrors.area}
        />
        <Select
          id={id("location")}
          label="Location"
          tag="Optional"
          value={values.location}
          onChange={set("location")}
          options={LOCATION_OPTIONS}
          placeholder="Not specified"
          placeholderDisabled={false}
          error={fieldErrors.location}
        />
        <Select
          id={id("commitment")}
          label="Commitment"
          tag="Optional"
          value={values.commitment}
          onChange={set("commitment")}
          options={COMMITMENT_OPTIONS}
          placeholder="Not specified"
          placeholderDisabled={false}
          error={fieldErrors.commitment}
        />
      </div>

      <fieldset>
        <legend className="mb-1 flex w-full items-baseline justify-between gap-2">
          <span className="text-[15px] font-semibold leading-[22px] text-ink">Pay</span>
          <span className={META}>Optional</span>
        </legend>
        <p className={cn(SMALL, "mb-3 text-ink-2")}>US dollars. One figure or a range.</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
          <Field id={id("compMin")} label="From" error={fieldErrors.compMin}>
            {(control) => (
              <Input
                {...control}
                value={values.compMin}
                onChange={set("compMin")}
                inputMode="numeric"
                autoComplete="off"
                placeholder="120000"
              />
            )}
          </Field>
          <Field id={id("compMax")} label="To" error={fieldErrors.compMax}>
            {(control) => (
              <Input
                {...control}
                value={values.compMax}
                onChange={set("compMax")}
                inputMode="numeric"
                autoComplete="off"
                placeholder="150000"
              />
            )}
          </Field>
          <Select
            id={id("compPeriod")}
            label="Period"
            value={values.compPeriod}
            onChange={set("compPeriod")}
            options={PERIOD_OPTIONS}
            placeholder={hasPay ? "Choose a period" : "Not specified"}
            placeholderDisabled={false}
            required={hasPay}
            error={fieldErrors.compPeriod}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 flex w-full items-baseline justify-between gap-2">
          <span className="text-[15px] font-semibold leading-[22px] text-ink">Equity</span>
          <span className={META}>Optional</span>
        </legend>
        <p className={cn(SMALL, "mb-3 text-ink-2")}>Percent, up to two decimals.</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
          <Field id={id("equityMin")} label="From (%)" error={fieldErrors.equityMin}>
            {(control) => (
              <Input
                {...control}
                value={values.equityMin}
                onChange={set("equityMin")}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.5"
              />
            )}
          </Field>
          <Field id={id("equityMax")} label="To (%)" error={fieldErrors.equityMax}>
            {(control) => (
              <Input
                {...control}
                value={values.equityMax}
                onChange={set("equityMax")}
                inputMode="decimal"
                autoComplete="off"
                placeholder="1"
              />
            )}
          </Field>
        </div>
      </fieldset>

      <Field
        id={id("description")}
        label="Description"
        tag="Optional"
        hint="What they'd work on, and who you're looking for."
        error={fieldErrors.description}
        count={Array.from(values.description).length}
        max={ROLE_DESCRIPTION_MAX}
      >
        {(control) => (
          <Textarea {...control} value={values.description} onChange={set("description")} className="min-h-36" />
        )}
      </Field>

      <p aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      {/* Primary first, then a quiet Cancel, as in every other founder form. */}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending} loadingLabel={editing ? "Saving…" : "Adding…"}>
          {editing ? "Save role" : "Add role"}
        </Button>
        <Button variant="quiet" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
