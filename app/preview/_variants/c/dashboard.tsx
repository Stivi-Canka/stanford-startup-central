"use client";

import { PenLine } from "lucide-react";
import { useId, useRef, useState } from "react";
import { detailsFilled, shortDate, type SampleStartup } from "@/app/preview/_shared/sample";
import { StartupEmblem } from "@/components/startups/emblem";
import { formatDate } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { HeaderC } from "./header";
import { Counter, DotLeader, LeaderValue, excerpt } from "./parts";
import { C_BUTTON, C_ERROR, C_FOCUS, C_GRID, C_INPUT, C_LABEL, C_LINK, C_PAGE, C_TEXTAREA, SERIF } from "./styles";

// TEMPORARY (design-pass preview). Direction C's founder dashboard, set like
// the dossier: the startup's name, one sentence on where it stands, the one
// primary action (posting an update, which opens the composer in place), then
// everything else as a contents list with dot leaders, and the latest updates.

const TITLE_MAX = 120;
const BODY_MAX = 2000;
/** The value column of the contents list (fits "/startups/lagunita-water"). */
const VALUE_COL = "13.5rem";

const describedBy = (...ids: (string | null | false)[]) => ids.filter(Boolean).join(" ");

export function DashboardC({ startup }: { startup: SampleStartup }) {
  const latest = startup.updates[0];
  const details = detailsFilled(startup);
  const n = startup.updates.length;

  const rows = [
    { label: "Updates", value: `${n} posted` },
    { label: "Details", value: `${details.filled} of ${details.total} added` },
    { label: "Logo", value: startup.logo_path ? "Uploaded" : "Generated emblem" },
    { label: "Visibility", value: startup.listed ? "Listed" : "Unlisted" },
    { label: "Public page", value: `/startups/${startup.slug}` },
    { label: "Settings", value: "maya@example.com" },
  ];

  return (
    <section aria-labelledby="c-dash-title">
      <HeaderC signedIn />
      <div className={cn(C_PAGE, "pt-12 sm:pt-16")}>
        <div className={C_GRID}>
          <div className="mb-6 lg:mb-0 lg:pt-2.5">
            <StartupEmblem id={startup.id} name={startup.name} size={56} />
          </div>
          <div className="min-w-0">
            <h2 id="c-dash-title" className={cn(SERIF, "break-words text-[40px] font-light leading-[1.05] tracking-[-0.01em] text-[#efe6d2] sm:text-[48px]")}>
              {startup.name}
            </h2>
            <p className={cn(SERIF, "mt-4 max-w-[52ch] text-[20px] leading-snug text-[#cfc8ba]")}>
              {startup.listed ? "Listed in the catalogue." : "Unlisted: only you can see it."}{" "}
              {latest ? `You last posted an update on ${shortDate(latest.created_at)}.` : "You haven't posted an update yet."}
            </p>

            <Composer name={startup.name} />

            <ul aria-label="Manage your startup" className="mt-16 max-w-3xl">
              {rows.map((row) => (
                <li key={row.label}>
                  <a
                    href="#"
                    onClick={(event) => event.preventDefault()}
                    className={cn("group flex min-h-12 flex-col justify-center rounded-[2px] py-2 sm:flex-row sm:items-baseline sm:justify-start", C_FOCUS)}
                  >
                    <span
                      className={cn(SERIF, "text-[22px] leading-snug text-[#efe6d2] decoration-[#e8c062] decoration-1 underline-offset-[6px] group-hover:underline")}
                    >
                      {row.label}
                    </span>
                    <DotLeader under={VALUE_COL} className="max-sm:hidden" />
                    <LeaderValue width={VALUE_COL} className="font-mono text-[13px] text-[#9aa1b2] max-sm:!w-auto max-sm:text-left max-sm:[&>span]:pl-0">
                      {row.value}
                    </LeaderValue>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <section aria-labelledby="c-dash-latest" className="mt-20">
          <div className={C_GRID}>
            <span className="hidden lg:block" />
            <div className="flex max-w-3xl items-baseline justify-between gap-4">
              <h3 id="c-dash-latest" className={cn(SERIF, "text-[28px] leading-tight text-[#efe6d2]")}>
                Latest updates
              </h3>
              <a href="#" onClick={(event) => event.preventDefault()} className={cn(C_LINK, "font-mono text-xs")}>
                All {n} updates
              </a>
            </div>
          </div>
          <ol className="mt-9 space-y-11">
            {startup.updates.slice(0, 3).map((update) => (
              <li key={update.id} className={C_GRID}>
                <p className="font-mono text-xs leading-5 text-[#9aa1b2] lg:pt-1.5">
                  <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
                </p>
                <div className="mt-1.5 min-w-0 max-w-3xl lg:mt-0">
                  <h4 className={cn(SERIF, "break-words text-[22px] leading-snug text-[#efe6d2]")}>{update.title}</h4>
                  <p className={cn(SERIF, "mt-2 max-w-[62ch] break-words text-[17px] leading-relaxed text-[#cfc8ba]")}>
                    {excerpt(update.body, 160)}
                  </p>
                  <a
                    href="#"
                    onClick={(event) => event.preventDefault()}
                    className={cn(C_BUTTON.text, "mt-1 h-9 text-[13px]")}
                  >
                    Edit<span className="sr-only">: {update.title}</span>
                  </a>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}

/**
 * "Post an update": the gold button opens the composer in place (and it's
 * open to begin with here, so its fields are on show). Cancel closes it and
 * returns focus to the button.
 */
function Composer({ name }: { name: string }) {
  const [open, setOpen] = useState(true);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tried, setTried] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const ids = { title: `${id}-title`, titleCount: `${id}-tc`, body: `${id}-body`, bodyCount: `${id}-bc`, error: `${id}-err`, heading: `${id}-h` };

  const missing = !title.trim() || !body.trim();
  const over = title.length > TITLE_MAX || body.length > BODY_MAX;
  const error = tried && missing ? "Add a title and a few lines before posting." : null;

  if (!open) {
    return (
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={false}
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => titleRef.current?.focus());
        }}
        className={cn(C_BUTTON.primary, "mt-9")}
      >
        <PenLine aria-hidden="true" strokeWidth={1.5} />
        Post an update
      </button>
    );
  }

  return (
    <form aria-labelledby={ids.heading} onSubmit={(event) => event.preventDefault()} className="mt-11 max-w-2xl">
      <h3 id={ids.heading} className={cn(SERIF, "text-[28px] leading-tight text-[#efe6d2]")}>
        Post an update
      </h3>
      <p className={cn(SERIF, "mt-2 text-[17px] text-[#cfc8ba]")}>Everyone who follows {name} sees it in their feed.</p>

      <div className="mt-7">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={ids.title} className={C_LABEL}>
            Title
          </label>
          <Counter id={ids.titleCount} count={title.length} max={TITLE_MAX} />
        </div>
        <input
          ref={titleRef}
          id={ids.title}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="What changed?"
          aria-invalid={(tried && !title.trim()) || title.length > TITLE_MAX || undefined}
          aria-describedby={describedBy(ids.titleCount, error && ids.error)}
          className={cn(C_INPUT, "mt-1 text-[17px]")}
        />
      </div>

      <div className="mt-7">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={ids.body} className={C_LABEL}>
            Update
          </label>
          <Counter id={ids.bodyCount} count={body.length} max={BODY_MAX} />
        </div>
        <textarea
          id={ids.body}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="A few lines on what happened and what's next."
          aria-invalid={(tried && !body.trim()) || body.length > BODY_MAX || undefined}
          aria-describedby={describedBy(ids.bodyCount, error && ids.error)}
          className={cn(C_TEXTAREA, "mt-2")}
        />
      </div>

      <p id={ids.error} aria-live="polite" className={cn(error ? C_ERROR : "sr-only", "mt-4")}>
        {error ?? ""}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
        <button
          type="button"
          aria-disabled={over || undefined}
          onClick={() => setTried(true)}
          className={C_BUTTON.primary}
        >
          Post update
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setTried(false);
            requestAnimationFrame(() => triggerRef.current?.focus());
          }}
          className={C_BUTTON.text}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
