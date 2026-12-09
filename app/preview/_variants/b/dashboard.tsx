"use client";

import { Upload } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { STAGE_OPTIONS } from "@/app/preview/_shared/use-catalogue";
import { detailsFilled, type SampleStartup } from "@/app/preview/_shared/sample";
import { formatDate, type Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { ArchiveHeader } from "./header";
import { EmblemPrint } from "./marks";
import { FolderSpread } from "./spread";
import {
  BTN_DARK,
  BTN_PAPER,
  CHEVRON_STONE,
  FOCUS_DARK,
  HINT_DARK,
  HINT_PAPER,
  INPUT_DARK,
  INPUT_PAPER,
  LABEL_DARK,
  LABEL_PAPER,
  MONO,
  PAPER_SMALL_ACTION,
  SELECT_DARK,
  TEXTAREA_PAPER,
} from "./tokens";

// TEMPORARY (design-pass preview, direction B). The founder's dashboard is
// their own dossier, open on the desk and being edited: the record on the
// cover's inside becomes a form, and the paper sheet starts with a fresh
// update to type. Buttons don't save anything here.

export function ArchiveDashboard({ startup }: { startup: SampleStartup }) {
  const details = detailsFilled(startup);
  return (
    <div className="relative">
      <ArchiveHeader signedIn className="border-b border-white/[0.08]" />
      <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 sm:pt-12 lg:px-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[28px] font-semibold leading-tight tracking-tight text-[#efe6d2]">Your startup</h2>
            <p className={cn(MONO, "mt-2 text-xs text-[#9aa1b2]")}>
              Listed in the catalogue. {details.filled} of {details.total} details added.
            </p>
          </div>
          <Link href={`/startups/${startup.slug}`} className={cn(BTN_DARK.text, "self-start sm:self-auto")}>
            View public dossier
          </Link>
        </div>

        <FolderSpread
          className="mt-8"
          label={startup.name}
          tabNote={<span className={cn(MONO, "shrink-0 text-xs text-[#9aa1b2]")}>Editing</span>}
          cover={<RecordForm startup={startup} />}
          sheet={<UpdatesSheet startup={startup} />}
        />
      </div>
    </div>
  );
}

/** A labelled field on pressboard, with an optional hint or counter on the right. */
function DarkField({
  label,
  hint,
  children,
  id,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  id: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={LABEL_DARK}>
          {label}
        </label>
        {hint}
      </div>
      {children}
    </div>
  );
}

function Counter({ id, count, max, tone }: { id: string; count: number; max: number; tone: "dark" | "paper" }) {
  const over = count > max;
  return (
    <span
      id={id}
      className={cn(
        MONO,
        "text-xs tabular-nums",
        over ? (tone === "dark" ? "text-[#f0958a]" : "text-[#8c2f1c]") : tone === "dark" ? "text-[#9aa1b2]" : "text-[#4b4a46]",
      )}
    >
      {count} / {max}
      {over && <span className="sr-only"> (too long)</span>}
    </span>
  );
}

/** The cover's inside as a form: logo, visibility and the record's fields. */
function RecordForm({ startup }: { startup: SampleStartup }) {
  const id = useId();
  const [listed, setListed] = useState(startup.listed);
  const [name, setName] = useState(startup.name);
  const [oneLiner, setOneLiner] = useState(startup.one_liner);
  const [website, setWebsite] = useState(startup.website ?? "");
  const [stage, setStage] = useState<Stage | "">(startup.stage ?? "");
  const [location, setLocation] = useState(startup.location ?? "");
  const [founded, setFounded] = useState(startup.founded_year ? String(startup.founded_year) : "");
  const [team, setTeam] = useState(startup.team_size ? String(startup.team_size) : "");

  return (
    <form onSubmit={(event) => event.preventDefault()} aria-label="Edit startup details">
      <div className="flex flex-wrap items-end gap-5">
        <EmblemPrint id={startup.id} size={120} className="-ml-2 -mt-2" />
        <div className="grid gap-2 pb-1">
          <button type="button" className={BTN_DARK.secondary}>
            <Upload aria-hidden="true" strokeWidth={1.75} />
            Upload logo
          </button>
          <p className={cn(HINT_DARK, "max-w-[16rem]")}>PNG, JPEG or WebP up to 1 MB. Until then, this emblem is used.</p>
        </div>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4 border-y border-white/[0.08] py-4">
        <span id={`${id}-listed`} className="text-sm text-[#efe6d2]">
          Listed in the catalogue
          <span className={cn(HINT_DARK, "mt-0.5 block")}>{listed ? "Anyone can find it." : "Only you can see it."}</span>
        </span>
        <Switch on={listed} onChange={setListed} labelledBy={`${id}-listed`} />
      </div>

      <div className="mt-6 grid gap-5">
        <DarkField id={`${id}-name`} label="Name">
          <input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} className={INPUT_DARK} />
        </DarkField>
        <DarkField
          id={`${id}-one`}
          label="One-liner"
          hint={<Counter id={`${id}-one-count`} count={oneLiner.length} max={140} tone="dark" />}
        >
          <textarea
            id={`${id}-one`}
            value={oneLiner}
            onChange={(e) => setOneLiner(e.target.value)}
            aria-describedby={`${id}-one-count`}
            aria-invalid={oneLiner.length > 140 || undefined}
            rows={2}
            className={cn(INPUT_DARK, "h-auto min-h-[4.5rem] resize-y py-2 leading-relaxed [@media(pointer:coarse)]:h-auto")}
          />
        </DarkField>
        <DarkField id={`${id}-web`} label="Website">
          <input
            id={`${id}-web`}
            type="url"
            inputMode="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://"
            className={INPUT_DARK}
          />
        </DarkField>
        <div className="grid grid-cols-2 gap-4">
          <DarkField id={`${id}-stage`} label="Stage">
            <select
              id={`${id}-stage`}
              value={stage}
              onChange={(e) => setStage(e.target.value as Stage | "")}
              className={cn(SELECT_DARK, "w-full")}
              style={CHEVRON_STONE}
            >
              <option value="">Not set</option>
              {STAGE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </DarkField>
          <DarkField id={`${id}-loc`} label="Location">
            <input id={`${id}-loc`} value={location} onChange={(e) => setLocation(e.target.value)} className={INPUT_DARK} />
          </DarkField>
          <DarkField id={`${id}-year`} label="Founded">
            <input
              id={`${id}-year`}
              inputMode="numeric"
              value={founded}
              onChange={(e) => setFounded(e.target.value)}
              className={cn(INPUT_DARK, MONO)}
            />
          </DarkField>
          <DarkField id={`${id}-team`} label="Team size">
            <input
              id={`${id}-team`}
              inputMode="numeric"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              className={cn(INPUT_DARK, MONO)}
            />
          </DarkField>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button type="submit" className={BTN_DARK.primary}>
          Save changes
        </button>
        <button type="button" className={BTN_DARK.text}>
          Edit founders and sectors
        </button>
      </div>
    </form>
  );
}

/** A two-state switch: a slot with a sliding dot, gold when on. */
export function Switch({
  on,
  onChange,
  labelledBy,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  labelledBy?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-2.5 [@media(pointer:coarse)]:after:content-['']",
        on ? "border-[#e8c062] bg-[#e8c062]/20" : "border-[#6b7590] bg-[#0e1322]",
        FOCUS_DARK,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-3.5 w-3.5 rounded-full transition-transform duration-150 motion-reduce:transition-none",
          on ? "translate-x-[23px] bg-[#e8c062]" : "translate-x-[4px] bg-[#9aa1b2]",
        )}
      />
    </button>
  );
}

/** The paper sheet: a fresh update at the top, the earlier ones below. */
function UpdatesSheet({ startup }: { startup: SampleStartup }) {
  const id = useId();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  return (
    <div className="px-5 pb-8 pt-7 sm:px-9 sm:pt-9">
      <form onSubmit={(event) => event.preventDefault()} aria-labelledby={`${id}-post`}>
        <h3 id={`${id}-post`} className="text-lg font-semibold tracking-tight">
          Post an update
        </h3>
        <p className="mt-1 text-sm text-[#4b4a46]">Followers see it in their feed, and it goes on your dossier.</p>
        <div className="mt-5 grid gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={`${id}-title`} className={LABEL_PAPER}>
              Title
            </label>
            <Counter id={`${id}-title-count`} count={title.length} max={120} tone="paper" />
          </div>
          <input
            id={`${id}-title`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-describedby={`${id}-title-count`}
            aria-invalid={title.length > 120 || undefined}
            placeholder="What changed"
            className={INPUT_PAPER}
          />
        </div>
        <div className="mt-5 grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={`${id}-body`} className={LABEL_PAPER}>
              Update
            </label>
            <Counter id={`${id}-body-count`} count={body.length} max={2000} tone="paper" />
          </div>
          <textarea
            id={`${id}-body`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-describedby={`${id}-body-hint ${id}-body-count`}
            aria-invalid={body.length > 2000 || undefined}
            className={TEXTAREA_PAPER}
          />
          <p id={`${id}-body-hint`} className={HINT_PAPER}>
            Plain text. Line breaks are kept.
          </p>
        </div>
        <div className="mt-5">
          <button type="submit" className={BTN_PAPER.primary}>
            Post update
          </button>
        </div>
      </form>

      <div className="mt-10 flex items-baseline justify-between gap-4 border-b-2 border-[#1a1c22]/70 pb-2">
        <h3 className="text-lg font-semibold tracking-tight">Earlier updates</h3>
        <span className={cn(MONO, "text-xs text-[#4b4a46]")}>{startup.updates.length} posted</span>
      </div>
      <ol>
        {startup.updates.map((update) => (
          <li key={update.id} className="border-b border-[#1a1c22]/15 py-5 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className={cn(MONO, "text-xs text-[#4b4a46]")}>
                <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
              </p>
              <span className="flex gap-3">
                <button type="button" className={cn(PAPER_SMALL_ACTION, "text-[#1a1c22] decoration-[#1a1c22]/40 hover:decoration-[#1a1c22]")}>
                  Edit<span className="sr-only"> “{update.title}”</span>
                </button>
                <button type="button" className={cn(PAPER_SMALL_ACTION, "text-[#8c2f1c] decoration-[#8c2f1c]/40 hover:decoration-[#8c2f1c]")}>
                  Delete<span className="sr-only"> “{update.title}”</span>
                </button>
              </span>
            </div>
            <h4 className="mt-1 break-words text-base font-semibold leading-snug">{update.title}</h4>
            <p className="mt-1.5 line-clamp-2 max-w-prose break-words text-[15px] leading-[1.6] text-[#2b2c31]">{update.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
