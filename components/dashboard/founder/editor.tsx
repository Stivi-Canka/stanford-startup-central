"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useId, useOptimistic, useRef, useState } from "react";
import { createStartup, setVisibility, updateStartup } from "@/app/dashboard/startup/actions";
import {
  EMPTY_STARTUP_VALUES,
  folderDraft,
  oneLine,
  valuesFromStartup,
  type ActionState,
  type StartupField,
  type StartupFormState,
  type StartupValues,
} from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { DOSSIER_MARK_SIZE } from "@/components/paper/dossier";
import { CharCount, ChoiceChips } from "@/components/paper/field";
import { StartupFolder } from "@/components/paper/folder";
import { StartupMark } from "@/components/paper/mark";
import { Menu, MenuButton, MenuContent, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/paper/menu";
import { Switch } from "@/components/paper/toggle";
import { H1, LABEL, LEDE, LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { charLength, formatAdded, MAX_SECTORS, ONE_LINER_MAX, SECTORS, STAGES, startupHref, type Sector, type Startup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DeleteStartup } from "./delete-startup";
import { describedBy, submitWithoutReset, useFocusFirstError } from "./fields";
import { FoundersField, type KeyedFounder } from "./founders-field";
import { EditRow, GrowingLine, INLINE, INLINE_NUMBER, INLINE_VALUE, InlineError } from "./inline";
import { LogoButton, LogoStatus, useLogoControl } from "./logo-control";
import { UpdatesSection, type EditorUpdate } from "./updates";

// The founder's dashboard (DESIGN.md §6.11): their own dossier, laid out as
// the public sheet and edited in place. The record is one form (updateStartup
// is a whole-record write, so every field goes in one submit) with a save bar
// that appears only while there are unsaved changes. The Listed switch, the
// logo and the updates have their own actions and save at once. Beside the
// sheet (from 1024px; after it below), the folder as the catalogue will show
// it, following every keystroke. With no startup yet, the same sheet starts
// empty and creates it.

export type EditorStartup = Pick<
  Startup,
  | "id"
  | "slug"
  | "name"
  | "one_liner"
  | "website"
  | "stage"
  | "sectors"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising"
  | "logo_path"
  | "listed"
  | "created_at"
>;

type Draft = Omit<StartupValues, "founders"> & { founders: KeyedFounder[] };

const RAISING = [
  { value: "yes", label: "Raising" },
  { value: "no", label: "Not raising" },
  { value: "", label: "Not saying" },
] as const;

/** The emblem's seed before the startup exists (it has no id yet). */
const NEW_ID = "new-startup";

const idleStartup: StartupFormState = { status: "idle" };
const idle: ActionState = { status: "idle" };

const withKeys = (values: StartupValues, start: number): Draft => ({
  ...values,
  founders: values.founders.map((f, i) => ({ ...f, key: start + i })),
});
const toValues = (draft: Draft): StartupValues => ({
  ...draft,
  founders: draft.founders.map(({ name, program }) => ({ name, program })),
});
/** As saved: founder rows with nothing typed are dropped. */
const tidy = (values: StartupValues): StartupValues => ({ ...values, founders: values.founders.filter((f) => f.name || f.program) });
/** A comparable form of the values (sector order doesn't matter). */
const snapshot = (v: StartupValues) =>
  JSON.stringify([v.name, v.one_liner, v.website, v.stage, [...v.sectors].sort(), v.location, v.founded_year, v.team_size, v.founders.map((f) => [f.name, f.program]), v.raising]);

/**
 * The record's padding from 640px, where it's a white sheet on the page's
 * sheet; on phones it's the page's sheet itself (no card, no extra padding).
 * BLEED is the same as negative margins, for the save bar to reach its edges.
 */
const SHEET_PAD = "sm:px-12 lg:px-9 xl:px-12";
const BLEED = "-mx-5 px-5 sm:-mx-12 sm:px-12 lg:-mx-9 lg:px-9 xl:-mx-12 xl:px-12";

export function FounderEditor({
  startup,
  updates,
  updatesTotal,
  updatesFailed,
  maxYear,
}: {
  /** null: no startup yet (create mode). */
  startup: EditorStartup | null;
  updates: EditorUpdate[];
  updatesTotal: number;
  updatesFailed?: boolean;
  /** The latest founding year accepted, for the placeholder. */
  maxYear: number;
}) {
  const creating = startup === null;
  const ids = useId();
  const formRef = useRef<HTMLFormElement>(null);

  // The record as last saved, and as typed. Founder rows carry keys for React.
  const [initial] = useState(() => (startup ? valuesFromStartup(startup) : EMPTY_STARTUP_VALUES));
  const [baseline, setBaseline] = useState(initial);
  const [draft, setDraft] = useState(() => withKeys(initial, 0));
  const keys = useRef(initial.founders.length);
  const nextKey = () => keys.current++;
  const values = toValues(draft);
  const dirty = snapshot(values) !== snapshot(baseline);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const [state, formAction, pending] = useActionState(creating ? createStartup : updateStartup, idleStartup);
  const submitted = useRef<string | null>(null);
  const [errorsShown, setErrorsShown] = useState(true);
  const [note, setNote] = useState<{ text: string } | null>(null);
  useFocusFirstError(formRef, state);

  // A new answer from the save: saved values become the baseline (as the
  // server tidied them), and the bar says "Saved" for 3 seconds.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setErrorsShown(true);
    if (state.status === "saved" && state.values) {
      const saved = tidy(state.values);
      setBaseline(saved);
      // Only take the tidied values if nothing was typed while it saved.
      if (submitted.current === snapshot(values)) {
        setDraft(withKeys(saved, keys.current));
        keys.current += saved.founders.length;
      }
      setNote({ text: "Saved" });
    }
  }

  // Just created (createStartup redirects to /dashboard?created=1): say so once.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("created")) return;
    url.searchParams.delete("created");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    if (!creating) setNote({ text: "Startup created" });
  }, [creating]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), 3000);
    return () => window.clearTimeout(timer);
  }, [note]);

  // Leaving the page with unsaved changes asks first.
  const guard = creating ? snapshot(values) !== snapshot(EMPTY_STARTUP_VALUES) : dirty;
  useEffect(() => {
    if (!guard) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [guard]);

  function discard() {
    setDraft(withKeys(baseline, keys.current));
    keys.current += baseline.founders.length;
    setErrorsShown(false);
  }

  const showErrors = state.status === "error" && errorsShown;
  const errors: Partial<Record<StartupField, string>> = showErrors ? (state.errors ?? {}) : {};
  const rowErrors = showErrors ? state.rowErrors : undefined;
  const formError = showErrors ? (state.message ?? "Couldn't save your changes. Please try again.") : null;
  const err = (field: StartupField) => (errors[field] ? `${ids}-${field}-error` : undefined);
  const invalid = (field: StartupField) => (errors[field] ? true : undefined);

  // Listed: saves at once (setVisibility), shown optimistically.
  const [visibilityState, visibilityAction] = useActionState(setVisibility, idle);
  const [listedSaved, setListedShown] = useOptimistic(startup?.listed ?? true);
  const [listedNew, setListedNew] = useState(true);
  const listed = creating ? listedNew : listedSaved;
  function toggleListed(next: boolean) {
    if (creating) {
      setListedNew(next);
      return;
    }
    startTransition(() => {
      setListedShown(next);
      const formData = new FormData();
      formData.set("visibility", next ? "listed" : "unlisted");
      visibilityAction(formData);
    });
  }

  const logo = useLogoControl();
  const hasLogo = Boolean(startup?.logo_path);

  const folder = folderDraft(values, { id: startup?.id ?? NEW_ID, slug: startup?.slug ?? "", logo_path: startup?.logo_path ?? null });
  const markName = oneLine(draft.name) || "Your startup";
  const stageName = STAGES.find((s) => s.value === draft.stage)?.label ?? "Not set";
  const raisingName = RAISING.find((r) => r.value === draft.raising)?.label ?? "Not saying";
  const oneLinerCount = charLength(oneLine(draft.one_liner));
  const team = draft.team_size.trim();

  const barShown = creating || dirty || pending || note !== null || formError !== null;
  const barText = pending
    ? creating
      ? "Creating…"
      : "Saving…"
    : formError
      ? formError
      : dirty
        ? "Unsaved changes"
        : note
          ? note.text
          : creating
            ? "Name and one-liner are required"
            : "";

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-8">
      <article
        aria-labelledby={`${ids}-title`}
        className={cn(
          "w-full min-w-0 max-w-[880px] text-ink [container-type:inline-size] sm:rounded-[2px] sm:bg-paper-sheet sm:pb-12 sm:pt-12 sm:shadow-sheet lg:col-start-1 lg:row-start-1",
          SHEET_PAD,
        )}
      >
        <h1 id={`${ids}-title`} className="sr-only">
          {creating ? "Create your startup" : "Your startup"}
        </h1>

        <form
          ref={formRef}
          action={formAction}
          onSubmit={(event) => {
            submitted.current = snapshot(values);
            submitWithoutReset(formAction)(event);
          }}
          noValidate
          aria-busy={pending || undefined}
          aria-label="Your startup's record"
        >
          {/* The head: mark, name, one-liner. */}
          <div className="flex items-start gap-4 sm:gap-6">
            <div className="flex w-16 shrink-0 flex-col items-center gap-2 max-sm:items-start sm:w-[88px]">
              <StartupMark
                id={startup?.id ?? NEW_ID}
                name={markName}
                logoPath={startup?.logo_path}
                src={logo.preview}
                size={DOSSIER_MARK_SIZE}
                priority
                className="max-sm:!h-16 max-sm:!w-16"
              />
              <LogoButton logo={logo} hasLogo={hasLogo} disabled={creating} className="max-sm:-ml-2.5" />
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <GrowingLine
                id={`${ids}-name`}
                name="name"
                aria-label="Name"
                value={draft.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Your startup's name"
                autoComplete="off"
                aria-invalid={invalid("name")}
                aria-describedby={err("name")}
                className={cn(H1, INLINE)}
              />
              <InlineError id={err("name")}>{errors.name}</InlineError>
              <GrowingLine
                id={`${ids}-one_liner`}
                name="one_liner"
                aria-label="One-liner"
                value={draft.one_liner}
                onChange={(e) => set("one_liner", e.target.value)}
                placeholder="What it does, in one line"
                autoComplete="off"
                aria-invalid={invalid("one_liner")}
                aria-describedby={describedBy(err("one_liner"), `${ids}-one_liner-count`)}
                className={cn(LEDE, INLINE, "mt-3")}
              />
              <div className="mt-1.5 flex items-start justify-between gap-4">
                <InlineError id={err("one_liner")}>{errors.one_liner}</InlineError>
                <CharCount id={`${ids}-one_liner-count`} count={oneLinerCount} max={ONE_LINER_MAX} />
              </div>
            </div>
          </div>

          {/* Under the head: Listed and the public dossier. */}
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 sm:pl-[112px]">
            <Switch checked={listed} onCheckedChange={toggleListed} label="Listed in the catalogue" onText="Listed" offText="Hidden" />
            {startup && (
              <Link href={startupHref(startup.slug)} className={cn(LINK, TOUCH_LINK, "text-[15px]")}>
                View public dossier
              </Link>
            )}
          </div>
          {creating && <input type="hidden" name="listed" value={listed ? "listed" : "unlisted"} />}
          <LogoStatus logo={logo} />
          <p
            aria-live="polite"
            className={cn(
              "text-sm leading-5 sm:pl-[112px]",
              visibilityState.status === "error" ? "mt-3 text-danger" : "sr-only",
            )}
          >
            {visibilityState.message}
          </p>

          {/* The record: label/value rows, as the dossier draws them. */}
          <div className="mt-8 grid border-t border-rule [@container(min-width:720px)]:grid-cols-2 [@container(min-width:720px)]:gap-x-10">
            <EditRow label="Stage" error={errors.stage} errorId={err("stage")}>
              <input type="hidden" name="stage" value={draft.stage} />
              <Menu>
                <MenuTrigger asChild>
                  <MenuButton
                    quiet
                    value={stageName}
                    aria-label={`Stage: ${stageName}`}
                    aria-invalid={invalid("stage")}
                    aria-describedby={err("stage")}
                    className="-ml-2.5 h-8 [@media(pointer:coarse)]:h-11"
                  />
                </MenuTrigger>
                <MenuContent>
                  <MenuRadioGroup value={draft.stage} onValueChange={(v) => set("stage", v)}>
                    <MenuRadioItem value="">Not set</MenuRadioItem>
                    <MenuSeparator />
                    {STAGES.map((s) => (
                      <MenuRadioItem key={s.value} value={s.value}>
                        {s.label}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                </MenuContent>
              </Menu>
            </EditRow>
            <EditRow label="Raising" error={errors.raising} errorId={err("raising")}>
              <input type="hidden" name="raising" value={draft.raising} />
              <Menu>
                <MenuTrigger asChild>
                  <MenuButton
                    quiet
                    value={raisingName}
                    aria-label={`Raising: ${raisingName}`}
                    aria-invalid={invalid("raising")}
                    aria-describedby={err("raising")}
                    className="-ml-2.5 h-8 [@media(pointer:coarse)]:h-11"
                  />
                </MenuTrigger>
                <MenuContent>
                  <MenuRadioGroup value={draft.raising} onValueChange={(v) => set("raising", v)}>
                    {RAISING.map((r) => (
                      <MenuRadioItem key={r.label} value={r.value}>
                        {r.label}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                </MenuContent>
              </Menu>
            </EditRow>
            <EditRow id={`${ids}-location`} label="Location" error={errors.location} errorId={err("location")}>
              <input
                id={`${ids}-location`}
                name="location"
                value={draft.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="City, or Remote"
                autoComplete="off"
                aria-invalid={invalid("location")}
                aria-describedby={err("location")}
                className={INLINE_VALUE}
              />
            </EditRow>
            <EditRow id={`${ids}-website`} label="Website" error={errors.website} errorId={err("website")}>
              <input
                id={`${ids}-website`}
                name="website"
                type="url"
                inputMode="url"
                value={draft.website}
                onChange={(e) => set("website", e.target.value)}
                placeholder="https://"
                autoComplete="url"
                aria-invalid={invalid("website")}
                aria-describedby={err("website")}
                className={INLINE_VALUE}
              />
            </EditRow>
            <EditRow id={`${ids}-founded_year`} label="Founded" error={errors.founded_year} errorId={err("founded_year")}>
              <input
                id={`${ids}-founded_year`}
                name="founded_year"
                inputMode="numeric"
                value={draft.founded_year}
                onChange={(e) => set("founded_year", e.target.value)}
                placeholder={`e.g. ${maxYear - 1}`}
                autoComplete="off"
                aria-invalid={invalid("founded_year")}
                aria-describedby={err("founded_year")}
                className={cn(INLINE_NUMBER, "max-w-24")}
              />
            </EditRow>
            <EditRow id={`${ids}-team_size`} label="Team" error={errors.team_size} errorId={err("team_size")}>
              <span className="flex items-baseline gap-2">
                <input
                  id={`${ids}-team_size`}
                  name="team_size"
                  inputMode="numeric"
                  value={draft.team_size}
                  onChange={(e) => set("team_size", e.target.value)}
                  placeholder="e.g. 4"
                  autoComplete="off"
                  aria-invalid={invalid("team_size")}
                  aria-describedby={err("team_size")}
                  className={cn(INLINE_NUMBER, "max-w-16")}
                />
                <span aria-hidden="true" className="text-[15px] leading-[22px] text-ink-2">
                  {team === "1" ? "person" : "people"}
                </span>
              </span>
            </EditRow>
            <div className="border-b border-rule py-3 [@container(min-width:720px)]:col-span-2">
              <ChoiceChips
                name="sectors"
                legend="Sectors"
                options={SECTORS}
                value={draft.sectors as Sector[]}
                onChange={(next) => set("sectors", next)}
                limit={MAX_SECTORS}
                hint={`Up to ${MAX_SECTORS}.`}
                className="[&>legend]:font-normal [&>legend]:text-ink-3"
              />
              <InlineError id={err("sectors")}>{errors.sectors}</InlineError>
            </div>
            <div className="[@container(min-width:720px)]:col-span-2">
              <FoundersField
                rows={draft.founders}
                onChange={(rows) => set("founders", rows)}
                nextKey={nextKey}
                rowErrors={rowErrors}
                error={errors.founders}
                idPrefix={ids}
              />
            </div>
          </div>

          {/* The save bar: sticks to the bottom of the sheet while there's something to save. */}
          <div
            className={cn(
              "sticky bottom-0 z-10 -mt-px min-h-16 flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t border-rule bg-paper py-3 max-sm:flex-nowrap sm:bg-paper-sheet",
              BLEED,
              barShown ? "flex" : "hidden",
            )}
          >
            <p
              className={cn(
                "mr-auto min-w-0 truncate font-mono text-xs leading-4",
                formError ? "text-danger" : dirty || pending ? "text-ink-2" : note ? "text-ok" : "text-ink-3",
              )}
            >
              {barText}
            </p>
            {(creating || dirty || pending) && (
              <span className="flex shrink-0 gap-3">
                {!creating && (
                  <Button variant="quiet" size="sm" onClick={discard} disabled={pending}>
                    Discard
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={pending}>
                  {pending ? (creating ? "Creating…" : "Saving…") : creating ? "Create startup" : "Save changes"}
                </Button>
              </span>
            )}
          </div>
          <p aria-live="polite" className="sr-only">
            {formError ?? note?.text ?? ""}
          </p>
        </form>

        <UpdatesSection enabled={!creating} updates={updates} total={updatesTotal} failed={updatesFailed} />

        {startup && <p className={cn(META, "mt-10")}>Added {formatAdded(startup.created_at)}</p>}
      </article>

      <aside aria-label="Your folder" className="min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <p className={cn(LABEL, "mb-3")}>Your folder</p>
        <StartupFolder startup={folder} href={null} index={0} logoSrc={logo.preview} className="w-full max-w-[340px]" />
        <ul className="mt-6 space-y-1 border-t border-rule pt-4 text-[15px] leading-[22px]">
          {startup && listed && (
            <li>
              <Link href="/startups" className={cn(LINK, TOUCH_LINK)}>
                See it in the catalogue
              </Link>
            </li>
          )}
          <li>
            <Link href="/dashboard/account" className={cn(LINK, TOUCH_LINK)}>
              Settings
            </Link>
          </li>
        </ul>
      </aside>

      {startup && <DeleteStartup name={startup.name} className="lg:col-start-1 lg:row-start-2" />}
    </div>
  );
}
