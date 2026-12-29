"use client";

import { Check, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useId, useOptimistic, useRef, useState } from "react";
import { createStartup, setVisibility, updateStartup } from "@/app/dashboard/startup/actions";
import {
  EMPTY_STARTUP_VALUES,
  basicsErrors,
  folderDraft,
  oneLine,
  validateFoundedYear,
  validateStartup,
  validateTeamSize,
  valuesFromStartup,
  type ActionState,
  type FounderRow,
  type FounderRowErrors,
  type StartupErrors,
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
import { describedBy, focusHeading, useFocusFirstError, useServerForm } from "@/components/paper/form";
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
import { RelativeTime } from "@/components/paper/relative-time";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { H1, LABEL, LEDE, LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { useHashFocus } from "@/components/paper/use-hash-focus";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  DESCRIPTION_MAX_WORDS,
  FOUNDER_NAME_MAX,
  FOUNDER_PROGRAM_MAX,
  LOCATION_MAX,
  LOOKING_FOR_DISPLAY_OPTIONS,
  MAX_SECTORS,
  ONE_LINER_MAX,
  SECTORS,
  STAGES,
  URL_HINT,
  charLength,
  countWords,
  httpsUrlProblem,
  isHttpsUrl,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  startupHref,
  type Sector,
  type Startup,
} from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DeleteStartup } from "./delete-startup";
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
  | "hiring"
  | "logo_path"
  | "listed"
  | "created_at"
> & {
  /** Hidden by moderators: stays unlisted until they restore it (a notice says so). */
  moderation_hidden?: boolean;
};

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
const failedSave = (message: string): StartupFormState => ({ status: "error", message });
const failedVisibility = (message: string): ActionState => ({ status: "error", message });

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
// The stuck Save bar bleeds into SHEET_PAD but stops 1px short of each side,
// so the sheet's inset ring stays unbroken along the bar.
const BAR_BLEED = "sm:-mx-[39px] sm:px-[39px] lg:-mx-[31px] lg:px-[31px] xl:-mx-[39px] xl:px-[39px]";

export function FounderEditor({
  startup,
  updatesTotal,
  maxYear,
  profileCard,
  inboxCount,
  isOwner = true,
}: {
  /** null: no startup yet (create mode). */
  startup: EditorStartup | null;
  updatesTotal: number;
  /** Pending intro requests, for the Inbox tab's count. */
  inboxCount?: number;
  /** Only the owner may delete the startup; editors don't see the option. */
  isOwner?: boolean;
  /** The latest founding year accepted (current year), for validation and placeholder. */
  maxYear: number;
  /** Server-rendered ProfileCard placed at the top of the 4-col aside. */
  profileCard: React.ReactNode;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const creating = startup === null;
  const ids = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);

  // The record as last saved, and as typed. Founder rows carry keys for React.
  const [initial] = useState(() => (startup ? valuesFromStartup(startup) : EMPTY_STARTUP_VALUES));
  const [baseline, setBaseline] = useState(initial);
  const [draft, setDraft] = useState(() => withKeys(initial, 0));
  const keys = useRef(initial.founders.length);
  const nextKey = () => keys.current++;
  const values = toValues(draft);
  const dirty = snapshot(values) !== snapshot(baseline);

  // Client-side blur/submit validation + server-error tracking, cleared immediately on edit.
  const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());
  const [clientErrors, setClientErrors] = useState<StartupErrors>({});
  const [clientRowErrors, setClientRowErrors] = useState<FounderRowErrors>({});
  const [clientFormError, setClientFormError] = useState<string | null>(null);
  const [serverErrorsShown, setServerErrorsShown] = useState(true);
  const [note, setNote] = useState<{ text: string } | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setNote(null);
    setClientFormError(null);
    setEdited((prev) => (prev.has(key as string) ? prev : new Set(prev).add(key as string)));
    setClientErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key as StartupField];
      return next;
    });
    if (key === "founders") {
      setClientRowErrors({});
    }
  };

  const [state, formAction, pending] = useServerForm(
    creating ? createStartup : updateStartup,
    idleStartup,
    failedSave,
  );
  const submitted = useRef<string | null>(null);
  const valuesRef = useRef(values);
  valuesRef.current = values;
  useFocusFirstError(formRef, state);

  // Sync server save answers cleanly in an effect (never call toast/router in render).
  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;
    setEdited(new Set());
    setClientErrors({});
    setClientRowErrors({});
    setClientFormError(null);

    if (state.status === "saved" && state.values) {
      const saved = tidy(state.values);
      setBaseline(saved);
      setServerErrorsShown(false);
      // Only adopt server-normalized values into draft if nothing changed mid-flight.
      if (submitted.current === snapshot(valuesRef.current)) {
        setDraft(withKeys(saved, keys.current));
        keys.current += saved.founders.length;
      }
      // Once saved, the bar stops sticking and drops back to the end of the
      // form, often off screen, so a toast confirms where the founder clicked.
      toast({ message: "Changes saved", tone: "ok" });
      setNote({ text: "Saved" });
      router.refresh();
    } else if (state.status === "error") {
      setNote(null);
      setServerErrorsShown(true);
    }
  }, [state, router, toast]);

  // Just created (createStartup redirects to /dashboard?created=1): say so once.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("created")) return;
    url.searchParams.delete("created");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    if (!creating) toast({ message: "Startup created", tone: "ok" });
  }, [creating, toast]);

  // Checklist links (/dashboard#logo etc.), on arrival and when followed on this page.
  useHashFocus();

  // Leaving the page with unsaved changes asks first.
  const guard = creating ? snapshot(values) !== snapshot(EMPTY_STARTUP_VALUES) : dirty;
  useUnsavedChangesWarning(guard);

  function discard() {
    // The Save bar goes away with the changes.
    focusHeading(`${ids}-title`);
    setDraft(withKeys(baseline, keys.current));
    keys.current += baseline.founders.length;
    setServerErrorsShown(false);
    setClientErrors({});
    setClientRowErrors({});
    setClientFormError(null);
    setNote(null);
    setEdited(new Set());
  }

  function handleUrlBlur(field: "website" | "demo_url") {
    const raw = draft[field];
    const normalized = normalizeHttpsUrl(raw);
    if (normalized !== raw && (normalized === "" || isHttpsUrl(normalized))) {
      setDraft((d) => ({ ...d, [field]: normalized }));
    }
    const problem = httpsUrlProblem(normalized, field === "demo_url" ? "demo link" : "website address");
    setClientErrors((prev) => {
      if (problem) return { ...prev, [field]: problem };
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleFounderBlur(index: number, field: keyof FounderRow) {
    const row = draft.founders[index];
    if (!row) return;
    let problem: string | undefined;

    if (field === "linkedin") {
      const normalized = normalizeLinkedInUrl(row.linkedin);
      if (normalized !== row.linkedin && (normalized === "" || isLinkedInUrl(normalized))) {
        setDraft((d) => ({
          ...d,
          founders: d.founders.map((item, i) => (i === index ? { ...item, linkedin: normalized } : item)),
        }));
      }
      problem = linkedInUrlProblem(normalized) ?? undefined;
    } else if (field === "name") {
      const cleaned = oneLine(row.name);
      if (cleaned && charLength(cleaned) > FOUNDER_NAME_MAX) {
        problem = `Keep the name to ${FOUNDER_NAME_MAX} characters or fewer.`;
      }
    } else if (field === "program") {
      const cleaned = oneLine(row.program);
      if (cleaned && charLength(cleaned) > FOUNDER_PROGRAM_MAX) {
        problem = `Keep this to ${FOUNDER_PROGRAM_MAX} characters or fewer.`;
      }
    }

    setClientRowErrors((prev) => {
      const existing = prev[index] ?? {};
      if (problem) {
        return { ...prev, [index]: { ...existing, [field]: problem } };
      }
      if (!existing[field]) return prev;
      const nextRow = { ...existing };
      delete nextRow[field];
      const next = { ...prev };
      if (Object.keys(nextRow).length === 0) delete next[index];
      else next[index] = nextRow;
      return next;
    });
  }

  function submitEditor() {
    if (pending) return;

    // Normalize valid URLs in the draft right before validation & submit.
    const nextDraft: Draft = {
      ...draft,
      website: (() => {
        const n = normalizeHttpsUrl(draft.website);
        return n === "" || isHttpsUrl(n) ? n : draft.website;
      })(),
      demo_url: (() => {
        const n = normalizeHttpsUrl(draft.demo_url);
        return n === "" || isHttpsUrl(n) ? n : draft.demo_url;
      })(),
      founders: draft.founders.map((row) => {
        const n = normalizeLinkedInUrl(row.linkedin);
        return n === "" || isLinkedInUrl(n) ? { ...row, linkedin: n } : row;
      }),
    };
    const nextValues = toValues(nextDraft);
    if (snapshot(nextValues) !== snapshot(values)) {
      setDraft(nextDraft);
    }

    const validation = validateStartup(nextValues, maxYear);
    if (!validation.ok) {
      setNote(null);
      setClientErrors(validation.errors);
      setClientRowErrors(validation.rowErrors);
      setClientFormError("Fix the highlighted fields.");
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:enabled")?.focus();
      });
      return;
    }

    setClientErrors({});
    setClientRowErrors({});
    setClientFormError(null);
    setNote(null);
    submitted.current = snapshot(nextValues);

    const formData = new FormData();
    formData.set("name", validation.values.name);
    formData.set("one_liner", validation.values.one_liner);
    formData.set("description", validation.values.description);
    formData.set("website", validation.values.website);
    formData.set("demo_url", validation.values.demo_url);
    formData.set("stage", validation.values.stage);
    validation.values.sectors.forEach((s) => formData.append("sectors", s));
    validation.values.looking_for.forEach((l) => formData.append("looking_for", l));
    formData.set("location", validation.values.location);
    formData.set("founded_year", validation.values.founded_year);
    formData.set("team_size", validation.values.team_size);
    formData.set("raising", validation.values.raising);
    if (creating) formData.set("listed", listed ? "listed" : "unlisted");
    validation.values.founders.forEach((f) => {
      formData.append("founder_name", f.name);
      formData.append("founder_role", f.role);
      formData.append("founder_affiliation", f.affiliation);
      formData.append("founder_linkedin", f.linkedin);
      formData.append("founder_program", f.program);
    });

    startTransition(() => formAction(formData));
  }

  const showServerErrors = state.status === "error" && serverErrorsShown;
  const serverFieldErrors: StartupErrors = Object.fromEntries(
    Object.entries(showServerErrors ? (state.errors ?? {}) : {}).filter(([field]) => !edited.has(field)),
  );
  const errors: StartupErrors = { ...serverFieldErrors, ...clientErrors };
  const serverRowErrors = showServerErrors && !edited.has("founders") ? state.rowErrors : undefined;
  const rowErrors: FounderRowErrors | undefined =
    Object.keys(clientRowErrors).length > 0 ? { ...serverRowErrors, ...clientRowErrors } : serverRowErrors;

  const hasFieldOrRowErrors = Object.keys(errors).length > 0 || (rowErrors && Object.keys(rowErrors).length > 0);
  const serverFormError =
    showServerErrors && edited.size === 0 ? (state.message ?? "Couldn't save your changes. Please try again.") : null;
  const formError = clientFormError ?? serverFormError;
  const canRetrySave = Boolean(serverFormError && !hasFieldOrRowErrors && !pending);

  const err = (field: StartupField) => (errors[field] ? `${ids}-${field}-error` : undefined);
  const invalid = (field: StartupField) => (errors[field] ? true : undefined);

  // Listed: saves at once (setVisibility), shown optimistically with Saving / Saved
  // beside the switch, or an error with Retry (no toast: the answer is already in view).
  const [visibilityState, visibilityAction, visibilityPending] = useServerForm(
    setVisibility,
    idle,
    failedVisibility,
  );
  const [listedSaved, setListedShown] = useOptimistic(startup?.listed ?? true);
  const [listedNew, setListedNew] = useState(true);
  const listed = creating ? listedNew : listedSaved;
  const lastVisibilityChoiceRef = useRef<boolean | null>(null);
  const [visibilityFeedback, setVisibilityFeedback] = useState<{ kind: "saved" | "error"; text: string } | null>(null);

  const lastVisibilityStateRef = useRef(visibilityState);
  useEffect(() => {
    if (lastVisibilityStateRef.current === visibilityState) return;
    lastVisibilityStateRef.current = visibilityState;
    if (visibilityState.status === "success") {
      const text = visibilityState.message ?? "Saved";
      setVisibilityFeedback({ kind: "saved", text });
      router.refresh();
    } else if (visibilityState.status === "error") {
      const text = visibilityState.message ?? "Couldn't save the visibility. Please try again.";
      setVisibilityFeedback({ kind: "error", text });
    }
  }, [visibilityState, router]);

  function toggleListed(next: boolean) {
    if (creating) {
      setListedNew(next);
      return;
    }
    if (visibilityPending) return;
    lastVisibilityChoiceRef.current = next;
    setVisibilityFeedback(null);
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
    hiring: startup?.hiring ?? false,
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

  const showSavedNote = !dirty && !pending && !formError && note !== null;
  const barShown = creating || dirty || pending || showSavedNote || formError !== null;

  return (
    <DashboardWorkspace
      tabs={founderTabs("startup", { updates: updatesTotal, inbox: inboxCount, hasStartup: !creating })}
      tabsLabel="Dashboard sections"
      // The profile card scrolls away; only the live folder follows the editor,
      // so the aside is never taller than the screen it's pinned to.
      asideSticky={false}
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
            {startup?.moderation_hidden && (
              <p className="mb-6 flex items-start gap-2 rounded-paper border border-dashed border-rule-strong bg-paper-wash p-3 text-sm leading-5 text-ink-2 sm:mb-8">
                <EyeOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink" strokeWidth={1.5} />
                <span>
                  <strong className="font-semibold text-ink">Hidden by moderators.</strong> You can still edit it.
                </span>
              </p>
            )}

            <form
              ref={formRef}
              action={formAction}
              onSubmit={(event) => {
                event.preventDefault();
                submitEditor();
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
                    onBlur={() => {
                      const errMap = basicsErrors(draft.name, "placeholder");
                      if ((!creating || draft.name.trim()) && errMap.name) {
                        setClientErrors((prev) => ({ ...prev, name: errMap.name }));
                      }
                    }}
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
                    onBlur={() => {
                      const errMap = basicsErrors("placeholder", draft.one_liner);
                      if ((!creating || draft.one_liner.trim()) && errMap.one_liner) {
                        setClientErrors((prev) => ({ ...prev, one_liner: errMap.one_liner }));
                      }
                    }}
                    placeholder="What it does, in one line"
                    autoComplete="off"
                    aria-invalid={invalid("one_liner")}
                    aria-describedby={oneLinerCount > 0 ? describedBy(err("one_liner"), `${ids}-one_liner-count`) : err("one_liner")}
                    className={cn(LEDE, INLINE, "mt-3")}
                  />
                  {/* One line is always reserved, so the counter's arrival never moves the record. */}
                  <div className="mt-1.5 flex min-h-4 items-start justify-between gap-4">
                    <InlineError id={err("one_liner")}>{errors.one_liner}</InlineError>
                    {oneLinerCount > 0 && (
                      <CharCount id={`${ids}-one_liner-count`} count={oneLinerCount} max={ONE_LINER_MAX} />
                    )}
                  </div>
                </div>
              </div>

              {/* Under the head: Listed switch, public dossier link and the switch's
                  own answer on the same row, so saving never moves the record. */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 sm:gap-x-6">
                <Switch
                  checked={listed}
                  onCheckedChange={toggleListed}
                  loading={visibilityPending}
                  label="Listed in the catalogue"
                  onText="Listed"
                  offText="Unlisted"
                />
                {startup && (
                  <Link href={startupHref(startup.slug)} className={cn(LINK, TOUCH_LINK, "text-[15px]")}>
                    {listed ? "View public dossier" : "Preview dossier"}
                  </Link>
                )}
                {!creating &&
                  (visibilityFeedback?.kind === "error" && !visibilityPending ? (
                    <div role="alert" className="flex basis-full flex-wrap items-center gap-x-3 gap-y-1.5">
                      <p className="text-sm leading-5 text-danger">{visibilityFeedback.text}</p>
                      {lastVisibilityChoiceRef.current !== null && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            if (lastVisibilityChoiceRef.current !== null) toggleListed(lastVisibilityChoiceRef.current);
                          }}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p
                      aria-live="polite"
                      className={cn(
                        "text-sm leading-5",
                        !visibilityPending && !visibilityFeedback && "sr-only",
                        visibilityPending ? "text-ink-3" : "text-ok",
                      )}
                    >
                      {visibilityPending ? (
                        "Saving…"
                      ) : visibilityFeedback?.kind === "saved" ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
                          <span>
                            Saved<span className="sr-only">. {visibilityFeedback.text}</span>
                          </span>
                        </span>
                      ) : null}
                    </p>
                  ))}
              </div>
              {creating && <input type="hidden" name="listed" value={listed ? "listed" : "unlisted"} />}

              {/* Description (optional, max 200 words, live word count). */}
              <div id="description" className="mt-8 scroll-mt-24 border-t border-rule pt-6">
                <Field
                  id={`${ids}-description`}
                  label="Description"
                  tag="Optional"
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
                      placeholder="What you build, for whom, and traction so far"
                      // Grows with the text where field-sizing is supported (the name and
                      // one-liner grow too); elsewhere it keeps the fixed height.
                      className="min-h-32 [field-sizing:content] max-h-[28rem]"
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
                <EditRow label="Fundraising" error={errors.raising} errorId={err("raising")}>
                  <input type="hidden" name="raising" value={draft.raising} />
                  <Menu>
                    <MenuTrigger asChild>
                      <MenuButton
                        quiet
                        value={raisingName}
                        aria-label={`Fundraising: ${raisingName}`}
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
                    onBlur={() => {
                      const cleaned = oneLine(draft.location);
                      if (charLength(cleaned) > LOCATION_MAX) {
                        setClientErrors((prev) => ({
                          ...prev,
                          location: `Keep the location to ${LOCATION_MAX} characters or fewer.`,
                        }));
                      }
                    }}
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
                    spellCheck={false}
                    value={draft.website}
                    onChange={(e) => set("website", e.target.value)}
                    onBlur={() => handleUrlBlur("website")}
                    placeholder="example.com"
                    autoComplete="url"
                    aria-invalid={invalid("website")}
                    aria-describedby={describedBy(err("website"), !errors.website && `${ids}-website-hint`)}
                    className={INLINE_VALUE}
                  />
                  {!errors.website && (
                    // Completed on blur anyway; kept for screen readers so the row stays one line.
                    <p id={`${ids}-website-hint`} className="sr-only">
                      {URL_HINT}
                    </p>
                  )}
                </EditRow>
                <EditRow id={`${ids}-demo_url`} label="Demo link" error={errors.demo_url} errorId={err("demo_url")}>
                  <input
                    id={`${ids}-demo_url`}
                    name="demo_url"
                    type="url"
                    inputMode="url"
                    spellCheck={false}
                    value={draft.demo_url}
                    onChange={(e) => set("demo_url", e.target.value)}
                    onBlur={() => handleUrlBlur("demo_url")}
                    placeholder="demo.example.com"
                    autoComplete="off"
                    aria-invalid={invalid("demo_url")}
                    aria-describedby={describedBy(err("demo_url"), !errors.demo_url && `${ids}-demo-hint`)}
                    className={INLINE_VALUE}
                  />
                  {!errors.demo_url && (
                    <p id={`${ids}-demo-hint`} className="sr-only">
                      {URL_HINT}
                    </p>
                  )}
                </EditRow>
                <EditRow id={`${ids}-founded_year`} label="Founded" error={errors.founded_year} errorId={err("founded_year")}>
                  <input
                    id={`${ids}-founded_year`}
                    name="founded_year"
                    inputMode="numeric"
                    value={draft.founded_year}
                    onChange={(e) => set("founded_year", e.target.value)}
                    onBlur={() => {
                      const check = validateFoundedYear(draft.founded_year, maxYear);
                      setClientErrors((prev) => {
                        if (check.error) return { ...prev, founded_year: check.error };
                        if (!prev.founded_year) return prev;
                        const next = { ...prev };
                        delete next.founded_year;
                        return next;
                      });
                    }}
                    placeholder={String(maxYear - 1)}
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
                      onBlur={() => {
                        const check = validateTeamSize(draft.team_size);
                        setClientErrors((prev) => {
                          if (check.error) return { ...prev, team_size: check.error };
                          if (!prev.team_size) return prev;
                          const next = { ...prev };
                          delete next.team_size;
                          return next;
                        });
                      }}
                      placeholder="4"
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
                <div className="border-b border-rule pb-3 pt-4 [@container(min-width:680px)]:col-span-2">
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
                <div className="border-b border-rule pb-3 pt-4 [@container(min-width:680px)]:col-span-2">
                  <ChipGroup
                    name="looking_for"
                    legend="Seeking"
                    options={LOOKING_FOR_DISPLAY_OPTIONS}
                    value={draft.looking_for}
                    onChange={(next) => set("looking_for", next)}
                    error={errors.looking_for}
                  />
                </div>
                <div id="logo" className="scroll-mt-24 border-b border-rule py-4 [@container(min-width:680px)]:col-span-2">
                  <p className={cn(LABEL, "mb-2")}>Logo</p>
                  <LogoUploadField logo={logo} logoPath={startup?.logo_path} disabled={creating} />
                </div>
                <div id="founders" className="scroll-mt-24 [@container(min-width:680px)]:col-span-2">
                  <FoundersField
                    rows={draft.founders}
                    onChange={(rows) => set("founders", rows)}
                    onRowBlur={handleFounderBlur}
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
                  // The stuck bar spans the sheet's padding too, so nothing shows
                  // at its sides. -mt-px lays its hairline over the record's last
                  // rule when it rests at the end of the form, so the rules never double.
                  (creating || dirty || pending || formError) && [
                    "sticky bottom-0 z-10 -mt-px border-t border-rule bg-paper pb-4 pt-4 duration-150 ease-out animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none sm:bg-paper-sheet",
                    BAR_BLEED,
                  ],
                )}
              >
                <div className="mr-auto min-w-0">
                  {!pending && formError ? (
                    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <p className="text-sm leading-5 text-danger">{formError}</p>
                      {canRetrySave && (
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            // Retry goes away once pressed; Save shows the progress.
                            saveRef.current?.focus();
                            submitEditor();
                          }}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  ) : !pending && dirty ? (
                    <p className="inline-flex items-center gap-1.5 text-sm leading-5 text-gold-ink">
                      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-ink" />
                      <span>Unsaved changes</span>
                    </p>
                  ) : !pending && creating ? (
                    <p className={META}>Name and one-liner are required</p>
                  ) : showSavedNote ? (
                    <p className="inline-flex items-center gap-1.5 text-sm leading-5 text-ok">
                      <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>{note.text}</span>
                    </p>
                  ) : null}
                </div>
                {/* Just saved, the button stays (quieter), so it keeps the focus it had. */}
                {barShown && (
                  <span className="flex shrink-0 gap-3">
                    {!creating && !showSavedNote && (
                      <Button variant="quiet" onClick={discard} disabled={pending}>
                        Discard
                      </Button>
                    )}
                    <Button
                      ref={saveRef}
                      type="submit"
                      variant={showSavedNote ? "secondary" : "primary"}
                      loading={pending}
                      loadingLabel={creating ? "Creating…" : "Saving…"}
                    >
                      {creating ? "Create startup" : "Save changes"}
                    </Button>
                  </span>
                )}
              </div>
              <p aria-live="polite" className="sr-only">
                {/* An error is announced by its own alert. */}
                {!pending && !formError && (showSavedNote ? note.text : dirty ? "Unsaved changes" : "")}
              </p>
            </form>

            {startup && (
              <p className={cn(META, "mt-8")}>
                <RelativeTime date={startup.created_at} prefix="Added" />
              </p>
            )}
          </article>

          {startup && isOwner && <DeleteStartup name={startup.name} className="mt-6" />}
        </>
      }
      aside={
        <>
          {profileCard}
          <div className="lg:sticky lg:top-6">
            <p className={cn(LABEL, "mb-3")}>Your folder</p>
            {/* h-auto: the stretched aside gives this block a definite height, which the folder's h-full would fill. */}
            <StartupFolder startup={folder} href={null} index={0} logoSrc={logo.preview} nameAs="span" className="h-auto w-full" />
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
