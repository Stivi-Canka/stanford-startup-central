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
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { DOSSIER_MARK_SIZE } from "@/components/paper/dossier";
import { CharCount, Field, Textarea } from "@/components/paper/field";
import { StartupFolder } from "@/components/paper/folder";
import { StartupMark } from "@/components/paper/mark";
import {
  Menu,
  MenuButton,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/paper/menu";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { H1, LABEL, LEDE, LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import {
  DESCRIPTION_MAX_WORDS,
  LOOKING_FOR_DISPLAY_OPTIONS,
  MAX_SECTORS,
  ONE_LINER_MAX,
  SECTORS,
  STAGES,
  charLength,
  countWords,
  formatAdded,
  startupHref,
  type Sector,
  type Startup,
} from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DeleteStartup } from "./delete-startup";
import { describedBy, submitWithoutReset, useFocusFirstError } from "@/components/paper/form";
import { FoundersField, type KeyedFounder } from "./founders-field";
import { EditRow, GrowingLine, INLINE, INLINE_NUMBER, INLINE_VALUE, InlineError } from "./inline";
import { LogoUploadField, useLogoControl } from "./logo-control";
import { founderTabs } from "./states";

// The founder's Startup tab (DESIGN.md): their own dossier edited in place
// inside the 8-column main workspace, paired with the 4-column aside holding
// their ProfileCard and a live StartupFolder preview that follows every keystroke.

export type EditorStartup = Pick<
  Startup,
  | "id"
  | "slug"
  | "name"
  | "one_liner"
  | "description"
  | "website"
  | "demo_url"
  | "stage"
  | "sectors"
  | "looking_for"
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
  founders: draft.founders.map(({ name, role, affiliation, linkedin, program }) => ({
    name,
    role,
    affiliation,
    linkedin,
    program,
  })),
});
/** As saved: completely empty founder rows are dropped. */
const tidy = (values: StartupValues): StartupValues => ({
  ...values,
  founders: values.founders.filter((f) => f.name || f.role || f.affiliation || f.linkedin || f.program),
});
/** A comparable form of the values (chip order doesn't matter). */
const snapshot = (v: StartupValues) =>
  JSON.stringify([
    v.name,
    v.one_liner,
    v.description,
    v.website,
    v.demo_url,
    v.stage,
    [...v.sectors].sort(),
    [...v.looking_for].sort(),
    v.location,
    v.founded_year,
    v.team_size,
    v.founders.map((f) => [f.name, f.role, f.affiliation, f.linkedin, f.program]),
    v.raising,
  ]);

/**
 * The record's padding from 640px, where it sits on a white paper sheet; on
 * phones it blends onto the page paper with no extra padding.
 */
const SHEET_PAD = "sm:px-10 lg:px-8 xl:px-10";

export function FounderEditor({
  startup,
  updatesTotal,
  maxYear,
  profileCard,
}: {
  /** null: no startup yet (create mode). */
  startup: EditorStartup | null;
  updatesTotal: number;
  /** The latest founding year accepted, for the placeholder. */
  maxYear: number;
  /** Server-rendered ProfileCard placed at the top of the 4-col aside. */
  profileCard: React.ReactNode;
}) {
  const { toast } = useToast();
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
  // Fields edited since the last save answer: their stale errors are hidden.
  const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setEdited((prev) => (prev.has(key as string) ? prev : new Set(prev).add(key as string)));
  };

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
    setEdited(new Set());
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
    if (!creating) toast({ message: "Startup created.", tone: "ok" });
  }, [creating, toast]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), 3000);
    return () => window.clearTimeout(timer);
  }, [note]);

  // Arriving from a checklist link (/dashboard#logo etc.): the editor streams in
  // after the browser's own hash scroll, so scroll to the field and focus it here.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    const focusable = target.matches("input, textarea, select, button")
      ? target
      : target.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select, button");
    focusable?.focus({ preventScroll: true });
  }, []);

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
  const errors: Partial<Record<StartupField, string>> = Object.fromEntries(
    Object.entries(showErrors ? (state.errors ?? {}) : {}).filter(([field]) => !edited.has(field)),
  );
  const rowErrors = showErrors && !edited.has("founders") ? state.rowErrors : undefined;
  const formError = showErrors ? (state.message ?? "Couldn't save your changes. Please try again.") : null;
  const err = (field: StartupField) => (errors[field] ? `${ids}-${field}-error` : undefined);
  const invalid = (field: StartupField) => (errors[field] ? true : undefined);

  // Listed: saves at once (setVisibility), shown optimistically.
  const [visibilityState, visibilityAction, visibilityPending] = useActionState(setVisibility, idle);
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

  const folder = folderDraft(values, {
    id: startup?.id ?? NEW_ID,
    slug: startup?.slug ?? "",
    logo_path: startup?.logo_path ?? null,
  });
  const markName = oneLine(draft.name) || "Your startup";
  const stageName = STAGES.find((s) => s.value === draft.stage)?.label ?? "Not set";
  const raisingName = RAISING.find((r) => r.value === draft.raising)?.label ?? "Not saying";
  const oneLinerCount = charLength(oneLine(draft.one_liner));
  const descriptionWords = countWords(draft.description);
  // Say what's wrong as soon as the description runs over, not only on save.
  if (!errors.description && descriptionWords > DESCRIPTION_MAX_WORDS) {
    errors.description = `Keep the description to ${DESCRIPTION_MAX_WORDS} words or fewer.`;
  }
  const team = draft.team_size.trim();

  const barShown = creating || dirty || pending || note !== null || formError !== null;
  const barText = dirty ? "Unsaved changes" : creating ? "Name and one-liner are required" : "";

  return (
    <DashboardWorkspace
      tabs={founderTabs("startup", updatesTotal)}
      tabsLabel="Founder dashboard"
      main={
        <>
          <article
            aria-labelledby={`${ids}-title`}
            className={cn(
              "w-full min-w-0 text-ink [container-type:inline-size] sm:rounded-paper sm:bg-paper-sheet sm:pb-10 sm:pt-10 sm:shadow-sheet sm:ring-1 sm:ring-inset sm:ring-rule/60",
              SHEET_PAD,
            )}
          >
            <h2 id={`${ids}-title`} className="sr-only">
              {creating ? "Create your startup" : "Your startup"}
            </h2>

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
              {/* The head: mark, name, one-liner. Anchored for the listing checklist (lib/startups.ts). */}
              <div id="one-liner" className="flex scroll-mt-24 items-start gap-4 sm:gap-6">
                <StartupMark
                  id={startup?.id ?? NEW_ID}
                  name={markName}
                  logoPath={startup?.logo_path}
                  src={logo.preview}
                  size={DOSSIER_MARK_SIZE}
                  preload
                  className="max-sm:!h-16 max-sm:!w-16"
                />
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

              {/* Under the head: Listed switch and public dossier link. */}
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Switch
                  checked={listed}
                  onCheckedChange={toggleListed}
                  loading={visibilityPending}
                  label="Listed in the catalogue"
                  onText="Listed"
                  offText="Hidden"
                />
                {startup && (
                  <Link href={startupHref(startup.slug)} className={cn(LINK, TOUCH_LINK, "text-[15px]")}>
                    {listed ? "View public dossier" : "Preview dossier"}
                  </Link>
                )}
              </div>
              {creating && <input type="hidden" name="listed" value={listed ? "listed" : "unlisted"} />}
              <p
                aria-live="polite"
                className={cn(
                  "text-sm leading-5",
                  visibilityState.status === "error" ? "mt-3 text-danger" : "mt-3 text-ok empty:sr-only",
                )}
              >
                {!visibilityPending && visibilityState.message}
              </p>

              {/* Description (optional, max 200 words, live word count). */}
              <div id="description" className="mt-8 scroll-mt-24 border-t border-rule pt-6">
                <Field
                  id={`${ids}-description`}
                  label="Description"
                  tag="Optional"
                  hint="Plain text. Shown on your public dossier."
                  count={descriptionWords}
                  max={DESCRIPTION_MAX_WORDS}
                  countUnit="words"
                  error={errors.description}
                >
                  {(control) => (
                    <Textarea
                      {...control}
                      name="description"
                      value={draft.description}
                      onChange={(e) => set("description", e.target.value)}
                      placeholder="What are you building, who is it for, and what traction or milestones have you hit?"
                      className="min-h-32"
                    />
                  )}
                </Field>
              </div>

              {/* The record: label/value rows, as the dossier draws them. */}
              <div className="mt-6 grid border-t border-rule [@container(min-width:680px)]:grid-cols-2 [@container(min-width:680px)]:gap-x-10">
                <EditRow anchor="stage" label="Stage" error={errors.stage} errorId={err("stage")}>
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
                <EditRow anchor="links" id={`${ids}-website`} label="Website" error={errors.website} errorId={err("website")}>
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
                <EditRow id={`${ids}-demo_url`} label="Demo link" error={errors.demo_url} errorId={err("demo_url")}>
                  <input
                    id={`${ids}-demo_url`}
                    name="demo_url"
                    type="url"
                    inputMode="url"
                    value={draft.demo_url}
                    onChange={(e) => set("demo_url", e.target.value)}
                    placeholder="https://"
                    autoComplete="off"
                    aria-invalid={invalid("demo_url")}
                    aria-describedby={err("demo_url")}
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
                <div className="border-b border-rule py-3 [@container(min-width:680px)]:col-span-2">
                  <ChipGroup
                    name="sectors"
                    legend="Sectors"
                    options={SECTORS}
                    value={draft.sectors as Sector[]}
                    onChange={(next) => set("sectors", next)}
                    limit={MAX_SECTORS}
                    error={errors.sectors}
                  />
                </div>
                <div className="border-b border-rule py-3 [@container(min-width:680px)]:col-span-2">
                  {/* Marker ensures clearing all chips still sends looking_for_present so server saves []. */}
                  <input type="hidden" name="looking_for_present" value="1" />
                  <ChipGroup
                    name="looking_for"
                    legend="Looking for connections with"
                    options={LOOKING_FOR_DISPLAY_OPTIONS}
                    value={draft.looking_for}
                    onChange={(next) => set("looking_for", next)}
                    error={errors.looking_for}
                  />
                </div>
                <div id="logo" className="scroll-mt-24 border-b border-rule py-4 [@container(min-width:680px)]:col-span-2">
                  <p className={cn(META, "mb-2")}>Logo</p>
                  <LogoUploadField logo={logo} logoPath={startup?.logo_path} disabled={creating} />
                </div>
                <div id="founders" className="scroll-mt-24 [@container(min-width:680px)]:col-span-2">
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

              {/* The last row shares the record inset. While there's something to
                  save it sticks to the bottom of the viewport, so Save stays in
                  reach on a long form; at the end of the form it rests in place. */}
              <div
                className={cn(
                  "flex-wrap items-center gap-3 pt-5",
                  barShown ? "flex" : "hidden",
                  (creating || dirty || pending) &&
                    "sticky bottom-0 z-10 border-t border-rule bg-paper pb-4 pt-4 sm:bg-paper-sheet",
                )}
              >
                <p className={cn(META, "mr-auto min-w-0 empty:hidden", formError && "text-danger", !dirty && note && "text-ok")}>
                  {!pending && (formError || barText || note?.text)}
                </p>
                {(creating || dirty || pending) && (
                  <span className="flex shrink-0 gap-3">
                    {!creating && (
                      <Button variant="quiet" onClick={discard} disabled={pending}>
                        Discard
                      </Button>
                    )}
                    <Button
                      type="submit"
                      loading={pending}
                      loadingLabel={creating ? "Creating…" : "Saving…"}
                    >
                      {creating ? "Create startup" : "Save changes"}
                    </Button>
                  </span>
                )}
              </div>
              <p aria-live="polite" className="sr-only">
                {!pending && (formError ?? note?.text ?? "")}
              </p>
            </form>

            {startup && <p className={cn(META, "mt-8")}>Added {formatAdded(startup.created_at)}</p>}
          </article>

          {startup && <DeleteStartup name={startup.name} className="mt-6" />}
        </>
      }
      aside={
        <>
          {profileCard}
          <div>
            <p className={cn(LABEL, "mb-3")}>Your folder</p>
            <StartupFolder startup={folder} href={null} index={0} logoSrc={logo.preview} nameAs="span" className="w-full" />
            {startup && listed && (
              <p className="mt-4">
                <Link href="/startups" className={cn(LINK, TOUCH_LINK, "text-sm font-medium")}>
                  See it in the catalogue
                </Link>
              </p>
            )}
          </div>
        </>
      }
    />
  );
}
