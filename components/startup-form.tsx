"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import type {
  FounderRowValues,
  StartupFormField,
  StartupFormState,
  StartupFormValues,
} from "@/app/startups/actions";
import { SKY_CARD } from "@/components/page-sky/styles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FOUNDED_YEAR_MIN,
  MAX_FOUNDERS,
  MAX_SECTORS,
  ONE_LINER_MAX,
  SECTORS,
  STAGES,
  charLength,
} from "@/lib/startups";
import { cn } from "@/lib/utils";

// One form for adding a startup and for editing one. The Server Action does the
// real validation (app/startups/actions.ts); the form keeps the visitor's input
// on errors, links each message to its field and moves focus to the first one.

type StartupAction = (prev: StartupFormState, formData: FormData) => Promise<StartupFormState>;

const EMPTY_VALUES: StartupFormValues = {
  name: "",
  one_liner: "",
  website: "",
  stage: "",
  sectors: [],
  location: "",
  founded_year: "",
  team_size: "",
  founders: [],
  raising: "",
};

const initialState: StartupFormState = { status: "idle" };

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";
// Brighter borders than the shadcn default, so fields stand out on the dark card.
const FIELD = "border-white/30 bg-white/[0.03] text-white placeholder:text-zinc-400 focus-visible:ring-amber-200/80 aria-[invalid=true]:border-red-400";
const HINT = "text-sm text-zinc-400";
const ERROR = "text-sm text-red-300";
const LEGEND = "text-base font-semibold text-white";
// A radio or checkbox drawn as a pill; the real input stays in the label for keyboards and screen readers.
const PILL =
  "relative inline-flex cursor-pointer select-none items-center rounded-full border border-white/25 px-3.5 py-1.5 text-sm text-zinc-200 transition-colors hover:border-white/50 has-[:checked]:border-amber-200/70 has-[:checked]:bg-amber-200/15 has-[:checked]:text-amber-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-200 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:disabled]:hover:border-white/25";
const PILL_INPUT = "absolute inset-0 cursor-[inherit] appearance-none rounded-full opacity-0";

/** A founder row on screen: what it was loaded with, a stable key and its errors from the server. */
type Row = FounderRowValues & { key: number; error?: Partial<FounderRowValues> };

function toRows(state: Pick<StartupFormState, "rowErrors">, founders: FounderRowValues[], firstKey: number): Row[] {
  const list = founders.length > 0 ? founders : [{ name: "", program: "" }];
  return list.map((f, i) => ({ ...f, key: firstKey + i, error: state.rowErrors?.[i] }));
}

export function StartupForm({
  action,
  initialValues,
  mode,
  maxYear,
  cancelHref,
  className,
}: {
  /** createStartup, or updateStartup bound to the startup's id. */
  action: StartupAction;
  /** The startup's current details, when editing. */
  initialValues?: StartupFormValues;
  mode: "create" | "edit";
  /** The latest founding year accepted (next year). */
  maxYear: number;
  cancelHref: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const values = state.values ?? initialValues ?? EMPTY_VALUES;
  const formRef = useRef<HTMLFormElement>(null);
  const addFounderRef = useRef<HTMLButtonElement>(null);

  // Live UI state: the one-liner's length, the chosen sectors (to stop at the
  // limit) and the founder rows. React resets the form after each submission,
  // so these follow the values the server sent back.
  const [oneLinerLength, setOneLinerLength] = useState(() => charLength(values.one_liner));
  const [sectors, setSectors] = useState(() => new Set(values.sectors));
  const [rows, setRows] = useState(() => toRows(state, values.founders, 0));
  const [nextKey, setNextKey] = useState(() => rows.length);
  // Where focus goes after adding or removing a founder row (applied once rendered).
  const [focusRequest, setFocusRequest] = useState<{ target: number | "add" } | null>(null);
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.values) {
      setOneLinerLength(charLength(state.values.one_liner));
      setSectors(new Set(state.values.sectors));
      // New keys, so the rows remount with the values sent back.
      setRows(toRows(state, state.values.founders, nextKey));
      setNextKey(nextKey + Math.max(state.values.founders.length, 1));
    }
  }

  // After a failed submission, take keyboard and screen reader users to the first problem.
  useEffect(() => {
    if (state.status !== "error") return;
    const invalid = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']");
    invalid?.focus();
  }, [state]);

  // A new founder row gets focus; after a removal, the "Add a founder" button does.
  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.target === "add") addFounderRef.current?.focus();
    else formRef.current?.querySelector<HTMLInputElement>(`#founder-${focusRequest.target}-name`)?.focus();
  }, [focusRequest]);

  const errors = state.errors ?? {};
  const describedBy = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  const errorId = (name: StartupFormField) => `startup-${name}-error`;
  const field = (name: StartupFormField, hintId?: string) => ({
    id: `startup-${name}`,
    name,
    defaultValue: values[name] as string,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": describedBy(hintId, errors[name] && errorId(name)),
    className: FIELD,
  });
  const error = (name: StartupFormField) =>
    errors[name] ? (
      <p id={errorId(name)} className={ERROR}>
        {errors[name]}
      </p>
    ) : null;

  const remaining = ONE_LINER_MAX - oneLinerLength;
  const sectorsFull = sectors.size >= MAX_SECTORS;

  function addFounder() {
    setRows([...rows, { name: "", program: "", key: nextKey }]);
    setFocusRequest({ target: nextKey });
    setNextKey(nextKey + 1);
  }
  function removeFounder(key: number) {
    setRows(rows.filter((r) => r.key !== key));
    setFocusRequest({ target: "add" });
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      aria-busy={pending || undefined}
      className={cn(SKY_CARD, "p-5 sm:p-8", className)}
    >
      <div className="flex flex-col gap-9">
        {/* Basics */}
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className={cn(LEGEND, "mb-4")}>Basics</legend>
          <div className="grid content-start gap-2">
            <Label htmlFor="startup-name">Name</Label>
            <Input {...field("name")} required autoComplete="organization" />
            {error("name")}
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="startup-website">
              Website <span className="font-normal text-zinc-400">(optional)</span>
            </Label>
            <Input
              {...field("website")}
              type="url"
              inputMode="url"
              placeholder="https://"
              autoComplete="url"
              spellCheck={false}
            />
            {error("website")}
          </div>
          <div className="grid content-start gap-2 sm:col-span-2">
            <Label htmlFor="startup-one_liner">One-liner</Label>
            <Input
              {...field("one_liner", "startup-one_liner-hint")}
              required
              placeholder="What it does, in a sentence"
              onChange={(e) => setOneLinerLength(charLength(e.target.value))}
            />
            <p
              id="startup-one_liner-hint"
              className={cn(HINT, remaining < 0 && "text-red-300")}
            >
              {remaining >= 0
                ? `${remaining} ${remaining === 1 ? "character" : "characters"} left`
                : `${-remaining} ${remaining === -1 ? "character" : "characters"} over the ${ONE_LINER_MAX} limit`}
            </p>
            {error("one_liner")}
          </div>
        </fieldset>

        {/* Details */}
        <fieldset className="grid gap-6">
          <legend className={cn(LEGEND, "mb-1")}>Details</legend>
          <p className={cn(HINT, "-mt-3")}>All optional. Add what you&apos;re happy to share.</p>

          <fieldset
            className="grid gap-3"
            aria-describedby={errors.stage ? errorId("stage") : undefined}
          >
            <legend className="mb-3 text-sm font-medium">Stage</legend>
            <div className="flex flex-wrap gap-2">
              {[{ value: "", label: "Not specified" }, ...STAGES].map((s) => (
                <label key={s.value || "none"} className={PILL}>
                  <input
                    type="radio"
                    name="stage"
                    value={s.value}
                    defaultChecked={values.stage === s.value}
                    className={PILL_INPUT}
                  />
                  {s.label}
                </label>
              ))}
            </div>
            {error("stage")}
          </fieldset>

          <fieldset
            className="grid gap-3"
            aria-describedby={describedBy("startup-sectors-hint", errors.sectors && errorId("sectors"))}
          >
            <legend className="mb-1 text-sm font-medium">Sectors</legend>
            <p id="startup-sectors-hint" className={HINT} aria-live="polite">
              Up to {MAX_SECTORS}. {sectors.size} of {MAX_SECTORS} chosen.
            </p>
            <div className="flex flex-wrap gap-2">
              {SECTORS.map((s) => {
                const checked = sectors.has(s.value);
                return (
                  <label key={s.value} className={PILL}>
                    <input
                      type="checkbox"
                      name="sectors"
                      value={s.value}
                      defaultChecked={values.sectors.includes(s.value)}
                      disabled={!checked && sectorsFull}
                      aria-invalid={errors.sectors ? true : undefined}
                      onChange={(e) => {
                        const next = new Set(sectors);
                        if (e.target.checked) next.add(s.value);
                        else next.delete(s.value);
                        setSectors(next);
                      }}
                      className={PILL_INPUT}
                    />
                    {s.label}
                  </label>
                );
              })}
            </div>
            {error("sectors")}
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="grid content-start gap-2">
              <Label htmlFor="startup-location">Location</Label>
              <Input
                {...field("location")}
                placeholder="Palo Alto, CA"
                autoComplete="off"
              />
              {error("location")}
            </div>
            <div className="grid content-start gap-2">
              <Label htmlFor="startup-founded_year">Year founded</Label>
              <Input
                {...field("founded_year", "startup-founded_year-hint")}
                inputMode="numeric"
                autoComplete="off"
                placeholder={String(maxYear - 1)}
                maxLength={4}
              />
              <p id="startup-founded_year-hint" className="sr-only">
                A year from {FOUNDED_YEAR_MIN} to {maxYear}.
              </p>
              {error("founded_year")}
            </div>
            <div className="grid content-start gap-2">
              <Label htmlFor="startup-team_size">Team size</Label>
              <Input
                {...field("team_size", "startup-team_size-hint")}
                inputMode="numeric"
                autoComplete="off"
                placeholder="4"
                maxLength={6}
              />
              <p id="startup-team_size-hint" className="sr-only">
                Number of people on the team.
              </p>
              {error("team_size")}
            </div>
          </div>

          <fieldset
            className="grid gap-3"
            aria-describedby={errors.raising ? errorId("raising") : undefined}
          >
            <legend className="mb-3 text-sm font-medium">Raising now?</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "yes", label: "Yes" },
                { value: "no", label: "No" },
                { value: "", label: "Not saying" },
              ].map((r) => (
                <label key={r.value || "none"} className={PILL}>
                  <input
                    type="radio"
                    name="raising"
                    value={r.value}
                    defaultChecked={values.raising === r.value}
                    className={PILL_INPUT}
                  />
                  {r.label}
                </label>
              ))}
            </div>
            {error("raising")}
          </fieldset>
        </fieldset>

        {/* Founders */}
        <fieldset
          className="grid gap-4"
          aria-describedby={describedBy("startup-founders-hint", errors.founders && errorId("founders"))}
        >
          <legend className={cn(LEGEND, "mb-1")}>Founders</legend>
          <p id="startup-founders-hint" className={cn(HINT, "-mt-1")}>
            Optional, up to {MAX_FOUNDERS}. Rows without a name are left out.
          </p>
          <ul className="grid gap-4">
            {rows.map((row, i) => {
              const rowError = row.error;
              const nameId = `founder-${row.key}-name`;
              const programId = `founder-${row.key}-program`;
              return (
                <li key={row.key}>
                  <fieldset className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start sm:border-0 sm:bg-transparent sm:p-0">
                    <legend className="sr-only">Founder {i + 1}</legend>
                    <div className="grid content-start gap-2">
                      <Label htmlFor={nameId}>Name</Label>
                      <Input
                        id={nameId}
                        name="founder_name"
                        defaultValue={row.name}
                        autoComplete="off"
                        aria-invalid={rowError?.name ? true : undefined}
                        aria-describedby={rowError?.name ? `${nameId}-error` : undefined}
                        className={FIELD}
                      />
                      {rowError?.name ? (
                        <p id={`${nameId}-error`} className={ERROR}>
                          {rowError.name}
                        </p>
                      ) : null}
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor={programId}>Stanford program and year</Label>
                      <Input
                        id={programId}
                        name="founder_program"
                        defaultValue={row.program}
                        autoComplete="off"
                        placeholder="MBA '26"
                        aria-invalid={rowError?.program ? true : undefined}
                        aria-describedby={rowError?.program ? `${programId}-error` : undefined}
                        className={FIELD}
                      />
                      {rowError?.program ? (
                        <p id={`${programId}-error`} className={ERROR}>
                          {rowError.program}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => removeFounder(row.key)}
                      aria-label={`Remove founder ${i + 1}`}
                      className={cn(
                        "justify-self-start text-zinc-300 hover:bg-white/10 hover:text-white sm:mt-6 sm:justify-self-auto sm:px-2.5",
                        FOCUS,
                      )}
                    >
                      <X aria-hidden="true" />
                      <span className="sm:sr-only">Remove</span>
                    </Button>
                  </fieldset>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              ref={addFounderRef}
              type="button"
              variant="outline"
              onClick={addFounder}
              disabled={rows.length >= MAX_FOUNDERS}
              className={cn("border-white/30 bg-transparent text-white hover:bg-white/10", FOCUS)}
            >
              <Plus aria-hidden="true" />
              Add a founder
            </Button>
            {rows.length >= MAX_FOUNDERS ? (
              <p className={HINT}>That&apos;s the most a startup can list.</p>
            ) : null}
          </div>
          {error("founders")}
        </fieldset>
      </div>

      <div className="mt-9 flex flex-col-reverse gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending} className={FOCUS}>
            {pending
              ? mode === "create"
                ? "Adding…"
                : "Saving…"
              : mode === "create"
                ? "Add startup"
                : "Save changes"}
          </Button>
          <Button asChild variant="ghost" className={cn("text-zinc-300 hover:bg-white/10 hover:text-white", FOCUS)}>
            <Link href={cancelHref}>Cancel</Link>
          </Button>
        </div>
        <p
          role="status"
          aria-live="polite"
          className={cn("text-sm", state.status === "error" ? "text-red-300" : "text-zinc-300")}
        >
          {pending ? (mode === "create" ? "Adding your startup…" : "Saving your changes…") : state.message}
        </p>
      </div>
    </form>
  );
}
