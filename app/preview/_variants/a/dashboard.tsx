"use client";

import { useId, useState } from "react";
import { SAMPLE_OPEN, detailsFilled, shortDate } from "@/app/preview/_shared/sample";
import { StartupEmblem } from "@/components/startups/emblem";
import { formatDate } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { HeaderA } from "./header";
import { DotMeter, Led, SignalLine, activityText } from "./parts";
import { A_BUTTON, A_ERROR, A_FIELD_LABEL, A_FOCUS, A_HINT, A_INPUT, A_INPUT_LINE, A_LABEL, A_LINK, A_PANEL, A_READOUT } from "./tokens";

// TEMPORARY (design-pass preview). Direction A's founder dashboard: the
// founder's own channel. Posting is the main job, so the composer sits on the
// home page, beside a status panel of readouts that each lead to their page.
// Then the updates already posted. Same palette as the catalogue, no sky.

const TITLE_MAX = 120;
const BODY_MAX = 2000;

export function DashboardA() {
  const s = SAMPLE_OPEN;
  const details = detailsFilled(s);
  const latest = s.updates[0];

  return (
    <section id="dashboard" aria-labelledby="a-dash-title" className="scroll-mt-6">
      <HeaderA signedIn className="border-y border-[#1e2640] bg-[#04060b]" />
      <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 sm:pt-12 lg:px-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 id="a-dash-title" className="break-words text-[32px] font-semibold leading-tight tracking-tight text-[#efe6d2]">
              {s.name}
            </h2>
            <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#c9c3b6]">
              <span className="inline-flex items-center gap-2">
                <Led on={s.listed} />
                {s.listed ? "Listed: visible in the catalogue" : "Unlisted: only you can see it"}
              </span>
              <a href="#dossier" className={cn(A_LINK, "font-mono text-xs")}>
                /startups/{s.slug}
              </a>
            </p>
          </div>
          <a href="#dossier" className={A_BUTTON.secondary}>
            View public dossier
          </a>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Composer />

          <section aria-labelledby="a-status" className={cn(A_PANEL, "self-start overflow-hidden")}>
            <h3 id="a-status" className="border-b border-[#1e2640] px-5 py-3 font-mono text-xs text-[#9aa1b2]">
              Status
            </h3>
            <ul className="divide-y divide-[#1e2640]">
              <StatusRow label="Updates" action="All updates">
                <span className="flex flex-col gap-2">
                  <span className="flex items-baseline gap-2.5">
                    <span className={cn(A_READOUT, "text-[28px] text-[#efe6d2]")}>{s.updates.length}</span>
                    <span className="text-sm text-[#c9c3b6]">posted{latest ? `, latest ${shortDate(latest.created_at)}` : ""}</span>
                  </span>
                  <SignalLine startup={s} width={176} height={22} />
                  <span className="sr-only">{activityText(s)}</span>
                </span>
              </StatusRow>
              <StatusRow label="Details" action="Edit details">
                <span className="flex flex-col gap-2">
                  <span className="text-sm text-[#c9c3b6]">
                    {details.filled} of {details.total} added
                  </span>
                  <DotMeter filled={details.filled} total={details.total} />
                </span>
              </StatusRow>
              <StatusRow label="Logo" action="Upload a logo">
                <span className="flex items-center gap-3 text-sm text-[#c9c3b6]">
                  <StartupEmblem id={s.id} name={s.name} size={28} />
                  Generated emblem
                </span>
              </StatusRow>
              <StatusRow label="Visibility" action="Change">
                <span className="inline-flex items-center gap-2 text-sm text-[#c9c3b6]">
                  <Led on={s.listed} />
                  {s.listed ? "Listed" : "Unlisted"}
                </span>
              </StatusRow>
            </ul>
          </section>
        </div>

        <section aria-labelledby="a-yours" className={cn(A_PANEL, "mt-6 overflow-hidden")}>
          <div className="flex items-center justify-between gap-4 border-b border-[#1e2640] px-5 py-3">
            <h3 id="a-yours" className="font-mono text-xs text-[#9aa1b2]">
              Your updates
            </h3>
            <span className="font-mono text-xs text-[#9aa1b2]">Newest first</span>
          </div>
          <ol className="divide-y divide-[#1e2640]">
            {s.updates.map((u) => (
              <li key={u.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-start sm:gap-5">
                <time dateTime={u.created_at} className="font-mono text-xs text-[#9aa1b2] sm:pt-1">
                  {formatDate(u.created_at)}
                </time>
                <div className="min-w-0">
                  <h4 className="break-words text-[15px] font-semibold text-[#efe6d2]">{u.title}</h4>
                  <p className="mt-1 line-clamp-2 break-words text-sm leading-6 text-[#c9c3b6]">{u.body}</p>
                </div>
                <div className="flex gap-1 sm:-mt-1.5">
                  <button type="button" className={A_BUTTON.ghost}>
                    Edit<span className="sr-only"> {u.title}</span>
                  </button>
                  <button type="button" className={cn(A_BUTTON.ghost, "text-[#f0958a] hover:text-[#f0958a]")}>
                    Delete<span className="sr-only"> {u.title}</span>
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}

/** A status readout that leads to its page: label, value, and the action at the right. */
function StatusRow({ label, action, children }: { label: string; action: string; children: React.ReactNode }) {
  return (
    <li>
      <a
        href="#dashboard"
        className={cn(
          "group grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 px-5 py-4 transition-colors duration-[120ms] hover:bg-[#111829] sm:grid-cols-[5.5rem_minmax(0,1fr)_auto] sm:items-center",
          "focus-visible:relative focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#fde68a]",
        )}
      >
        <span className={cn(A_LABEL, "pt-0.5 sm:pt-0")}>{label}</span>
        <span className="min-w-0">{children}</span>
        <span className="col-start-2 text-sm text-[#efe6d2] underline decoration-[#6b7590] underline-offset-4 group-hover:decoration-[#e8c062] sm:col-start-auto">
          {action}
        </span>
      </a>
    </li>
  );
}

/** Post an update, right on the home page. */
function Composer() {
  const titleId = useId();
  const bodyId = useId();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tried, setTried] = useState(false);
  const titleMissing = tried && !title.trim();

  return (
    <section aria-labelledby="a-compose" className={cn(A_PANEL, "p-5 sm:p-6")}>
      <h3 id="a-compose" className="text-lg font-semibold tracking-tight text-[#efe6d2]">
        Post an update
      </h3>
      <p className="mt-1 text-sm text-[#c9c3b6]">It goes on your dossier and into your followers&apos; feeds.</p>

      <div className="mt-6 grid gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={titleId} className={A_FIELD_LABEL}>
            Title
          </label>
          <Counter id={`${titleId}-count`} count={title.length} max={TITLE_MAX} />
        </div>
        <input
          id={titleId}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={titleMissing || title.length > TITLE_MAX || undefined}
          aria-describedby={`${titleId}-count${titleMissing ? ` ${titleId}-error` : ""}`}
          placeholder="What changed?"
          className={A_INPUT_LINE}
        />
        <p id={`${titleId}-error`} aria-live="polite" className={titleMissing ? A_ERROR : "sr-only"}>
          {titleMissing ? "Add a title." : ""}
        </p>
      </div>

      <div className="mt-4 grid gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={bodyId} className={A_FIELD_LABEL}>
            Update
          </label>
          <Counter id={`${bodyId}-count`} count={body.length} max={BODY_MAX} />
        </div>
        <textarea
          id={bodyId}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-describedby={`${bodyId}-count ${bodyId}-hint`}
          rows={5}
          className={cn(A_INPUT, "min-h-36 py-2.5 leading-relaxed")}
        />
        <p id={`${bodyId}-hint`} className={A_HINT}>
          Plain text. Line breaks are kept.
        </p>
      </div>

      <div className="mt-6 flex justify-end">
        <button type="button" onClick={() => setTried(true)} className={cn(A_BUTTON.primary, A_FOCUS)}>
          Post update
        </button>
      </div>
    </section>
  );
}

function Counter({ id, count, max }: { id: string; count: number; max: number }) {
  const over = count > max;
  return (
    <span id={id} className={cn("font-mono text-xs tabular-nums", over ? "text-[#f0958a]" : "text-[#9aa1b2]")}>
      {count} / {max}
      {over && <span className="sr-only"> (too long)</span>}
    </span>
  );
}
