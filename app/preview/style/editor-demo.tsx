"use client";

import { Plus, X } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SAMPLE_STARTUPS } from "@/app/preview/_shared/sample";
import { Button } from "@/components/paper/button";
import { DOSSIER_SHEET } from "@/components/paper/dossier";
import { ChoiceChips, Field, Input, Textarea } from "@/components/paper/field";
import { StartupFolder } from "@/components/paper/folder";
import { StartupMark } from "@/components/paper/mark";
import { Menu, MenuButton, MenuContent, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/paper/menu";
import { Switch } from "@/components/paper/toggle";
import { BODY, FOCUS, H1, H2, H3, LABEL, LEDE, LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { formatDate, SECTORS, STAGES, type Founder, type Sector, type Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";

// TEMPORARY (design-v2 style tile): the founder's dashboard as their own
// dossier being edited (DESIGN.md §6.11). The sheet is laid out exactly like
// the public dossier; every value is typed where it will show. Nothing saves.

/** Inline fields: the text they become, over a dashed rule that says "editable". */
const INLINE =
  "block w-full min-w-0 rounded-[2px] border-0 border-b border-dashed border-rule-strong bg-transparent px-0 py-0.5 text-ink placeholder:text-ink-3 [@media(pointer:coarse)]:py-3 transition-colors duration-120 ease-out hover:border-field focus-visible:border-solid focus-visible:border-ink " +
  FOCUS +
  " focus-visible:outline-offset-4";

const RAISING = [
  { value: "yes", label: "Raising" },
  { value: "no", label: "Not raising" },
  { value: "", label: "Not saying" },
] as const;

export function EditorDemo() {
  const sample = SAMPLE_STARTUPS[0];
  const ids = useId();
  const [name, setName] = useState(sample.name);
  const [oneLiner, setOneLiner] = useState(sample.one_liner);
  const [stage, setStage] = useState<Stage | "">(sample.stage);
  const [raising, setRaising] = useState<"yes" | "no" | "">(sample.raising === true ? "yes" : sample.raising === false ? "no" : "");
  const [sectors, setSectors] = useState<Sector[]>(sample.sectors);
  const [location, setLocation] = useState(sample.location ?? "");
  const [founded, setFounded] = useState(String(sample.founded_year ?? ""));
  const [team, setTeam] = useState(String(sample.team_size ?? ""));
  const [website, setWebsite] = useState(sample.website ?? "");
  const [founders, setFounders] = useState<Founder[]>(sample.founders);
  const [listed, setListed] = useState(true);
  const [saved, setSaved] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  // Dirty tracking against the last saved values: Save makes the current values
  // the new baseline, Discard puts the baseline back.
  const current = { name, oneLiner, stage, raising, sectors, location, founded, team, website, founders };
  const [baseline, setBaseline] = useState(current);
  const dirty = JSON.stringify(current) !== JSON.stringify(baseline);
  const save = () => {
    setBaseline(current);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };
  const discard = () => {
    setName(baseline.name);
    setOneLiner(baseline.oneLiner);
    setStage(baseline.stage);
    setRaising(baseline.raising);
    setSectors(baseline.sectors);
    setLocation(baseline.location);
    setFounded(baseline.founded);
    setTeam(baseline.team);
    setWebsite(baseline.website);
    setFounders(baseline.founders);
  };

  const draft = useMemo(
    () => ({
      id: sample.id,
      slug: sample.slug,
      name,
      one_liner: oneLiner,
      stage: stage || null,
      sectors,
      raising: raising === "yes" ? true : raising === "no" ? false : null,
      logo_path: null,
    }),
    [sample.id, sample.slug, name, oneLiner, stage, sectors, raising],
  );

  const stageName = STAGES.find((s) => s.value === stage)?.label ?? "Not set";
  const raisingName = RAISING.find((r) => r.value === raising)?.label ?? "Not saying";

  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-8">
      <article aria-labelledby={`${ids}-head`} className={cn(DOSSIER_SHEET, "relative max-w-[880px] pb-0 sm:pb-0")}>
        <h3 id={`${ids}-head`} className="sr-only">
          Your dossier
        </h3>
        <div className="flex items-start gap-4 sm:gap-6">
          <div className="flex w-16 shrink-0 flex-col items-center gap-2 sm:w-[88px]">
            <StartupMark id={sample.id} name={name} size={88} className="max-sm:!h-16 max-sm:!w-16" />
            <Button variant="quiet" size="xs" className="max-sm:hidden">
              Change logo
            </Button>
          </div>
          <div className="min-w-0 flex-1 space-y-3 pt-1">
            <GrowingLine aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={cn(H1, INLINE)} />
            <GrowingLine
              aria-label="One-liner"
              value={oneLiner}
              onChange={(e) => setOneLiner(e.target.value)}
              placeholder="What it does, in one line"
              className={cn(LEDE, INLINE)}
            />
            <p className={cn(META, "text-right tabular-nums", oneLiner.length > 140 && "text-danger")}>{oneLiner.length} / 140</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 sm:pl-[112px]">
          <Switch checked={listed} onCheckedChange={setListed} label="Listed in the catalogue" onText="Listed" offText="Hidden" />
          <a href="#dossier" className={cn(LINK, TOUCH_LINK, "text-[15px]")}>
            View public dossier
          </a>
          <Button variant="quiet" size="xs" className="-ml-2.5 sm:hidden">
            Change logo
          </Button>
        </div>

        <div className="mt-10 grid border-t border-rule md:grid-cols-2 md:gap-x-10">
          <EditRow label="Stage">
            <Menu>
              <MenuTrigger asChild>
                <MenuButton quiet value={stageName} aria-label={`Stage: ${stageName}`} className="-ml-2.5 h-8 [@media(pointer:coarse)]:h-11" />
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup value={stage} onValueChange={(v) => setStage(v as Stage | "")}>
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
          <EditRow label="Raising">
            <Menu>
              <MenuTrigger asChild>
                <MenuButton quiet value={raisingName} aria-label={`Raising: ${raisingName}`} className="-ml-2.5 h-8 [@media(pointer:coarse)]:h-11" />
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup value={raising} onValueChange={(v) => setRaising(v as "yes" | "no" | "")}>
                  {RAISING.map((r) => (
                    <MenuRadioItem key={r.label} value={r.value}>
                      {r.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          </EditRow>
          <EditRow id={`${ids}-location`} label="Location">
            <input id={`${ids}-location`} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, or Remote" className={cn("text-[15px] leading-[22px]", INLINE)} />
          </EditRow>
          <EditRow id={`${ids}-website`} label="Website">
            <input id={`${ids}-website`} type="url" inputMode="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" className={cn("text-[15px] leading-[22px]", INLINE)} />
          </EditRow>
          <EditRow id={`${ids}-founded`} label="Founded">
            <input id={`${ids}-founded`} inputMode="numeric" value={founded} onChange={(e) => setFounded(e.target.value)} placeholder="2026" className={cn("font-mono text-[13px] leading-[22px]", INLINE, "max-w-24")} />
          </EditRow>
          <EditRow id={`${ids}-team`} label="Team">
            <span className="flex items-baseline gap-2">
              <input id={`${ids}-team`} inputMode="numeric" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="1" className={cn("font-mono text-[13px] leading-[22px]", INLINE, "max-w-16")} />
              <span className="text-[15px] text-ink-2">{team === "1" ? "person" : "people"}</span>
            </span>
          </EditRow>
          <div className="border-b border-rule py-3 md:col-span-2">
            <ChoiceChips name={`${ids}-sectors`} legend="Sectors" options={SECTORS} value={sectors} onChange={setSectors} limit={3} hint="Up to 3." />
          </div>
          <div className="border-b border-rule py-3 md:col-span-2">
            <p className={cn(LABEL, "mb-2")}>Founders</p>
            <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
              {founders.map((f, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 space-y-1">
                    <input
                      aria-label={`Founder ${i + 1} name`}
                      value={f.name}
                      onChange={(e) => setFounders(founders.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      placeholder="Name"
                      className={cn("text-[15px] font-semibold leading-[22px]", INLINE)}
                    />
                    <input
                      aria-label={`Founder ${i + 1} program`}
                      value={f.program ?? ""}
                      onChange={(e) => setFounders(founders.map((x, j) => (j === i ? { ...x, program: e.target.value } : x)))}
                      placeholder="Program and year, like MBA '26"
                      className={cn("text-sm leading-5 text-ink-2", INLINE)}
                    />
                  </span>
                  <Button variant="quiet" size="icon" className="h-8 w-8 [&_svg]:size-4 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11" onClick={() => setFounders(founders.filter((_, j) => j !== i))}>
                    <X aria-hidden="true" strokeWidth={1.5} />
                    <span className="sr-only">Remove {f.name || `founder ${i + 1}`}</span>
                  </Button>
                </li>
              ))}
            </ul>
            {founders.length < 8 && (
              <Button variant="quiet" size="sm" className="-ml-3.5 mt-2" onClick={() => setFounders([...founders, { name: "" }])}>
                <Plus aria-hidden="true" strokeWidth={1.5} />
                Add founder
              </Button>
            )}
          </div>
        </div>

        {/* The save bar: sticks to the bottom of the sheet while there are unsaved changes, then says "Saved" for 3s. */}
        <p aria-live="polite" className="sr-only">
          {dirty ? "Unsaved changes" : saved ? "Saved" : ""}
        </p>
        <div
          className={cn(
            "sticky bottom-0 z-10 -mx-6 mt-6 min-h-16 flex-wrap items-center justify-end gap-3 border-t border-rule bg-paper-sheet/95 px-6 py-3 sm:-mx-12 sm:px-12",
            dirty || saved ? "flex" : "hidden",
          )}
        >
          <p aria-hidden="true" className={cn(META, "mr-auto", dirty ? "text-ink-2" : "text-ok")}>
            {dirty ? "Unsaved changes" : "Saved"}
          </p>
          {dirty && (
            <>
              <Button variant="quiet" onClick={discard}>
                Discard
              </Button>
              <Button onClick={save}>Save changes</Button>
            </>
          )}
        </div>

        <section aria-labelledby={`${ids}-updates`} className="pb-10 pt-12 sm:pb-12">
          <h3 id={`${ids}-updates`} className={H2}>
            Updates
          </h3>
          <form className="mt-5 space-y-4 rounded-[2px] border border-rule bg-paper-board p-5" onSubmit={(e) => e.preventDefault()}>
            <Field id={`${ids}-title`} label="New update" count={title.length} max={120}>
              {(control) => <Input {...control} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What changed" />}
            </Field>
            <Field id={`${ids}-body`} label="Details" count={body.length} max={2000} hint="Plain text. Line breaks are kept.">
              {(control) => <Textarea {...control} value={body} onChange={(e) => setBody(e.target.value)} className="min-h-28" />}
            </Field>
            <Button type="submit" disabled={!title.trim() || !body.trim()}>
              Post update
            </Button>
          </form>
          <ol className="mt-6 border-t border-rule">
            {sample.updates.slice(0, 2).map((u) => (
              <li key={u.id} className="grid gap-1.5 border-b border-rule py-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-4">
                <p className={cn(META, "sm:pt-[5px]")}>{formatDate(u.created_at)}</p>
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <h4 className={H3}>{u.title}</h4>
                    <span className="-mr-2 -mt-1 flex shrink-0 gap-1">
                      <Button variant="quiet" size="xs">
                        Edit<span className="sr-only"> &ldquo;{u.title}&rdquo;</span>
                      </Button>
                      <Button variant="quiet" size="xs" className="text-danger hover:text-danger">
                        Delete<span className="sr-only"> &ldquo;{u.title}&rdquo;</span>
                      </Button>
                    </span>
                  </div>
                  <p className={cn(BODY, "mt-1.5 max-w-[66ch]")}>{u.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </article>

      <aside aria-label="Your folder in the catalogue" className="xl:sticky xl:top-8">
        <p className={cn(LABEL, "mb-3")}>Your folder</p>
        <StartupFolder startup={draft} href={null} index={0} className="max-w-[320px]" />
      </aside>
    </div>
  );
}

/**
 * A one-line value that wraps like the text it becomes (the one-liner): a
 * textarea that grows to its content, where Enter adds no line break.
 */
function GrowingLine({ className, onKeyDown, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [props.value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
        onKeyDown?.(event);
      }}
      className={cn("resize-none overflow-hidden", className)}
      {...props}
    />
  );
}

function EditRow({ id, label, children }: { id?: string; label: string; children: React.ReactNode }) {
  const Label = id ? "label" : "span";
  return (
    <div className="grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-4 border-b border-rule py-3 sm:grid-cols-[120px_minmax(0,1fr)]">
      <Label htmlFor={id} className={cn(META, "pt-[3px]")}>
        {label}
      </Label>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
