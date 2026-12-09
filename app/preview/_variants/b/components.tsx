"use client";

import { Plus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { STAGES } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { RaisingToggle } from "./catalogue";
import { Switch } from "./dashboard";
import { LabelStrip, RaisingStamp, StageMeter } from "./marks";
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
  PRESSBOARD,
  SELECT_DARK,
} from "./tokens";

// TEMPORARY (design-pass preview, direction B). The base components in the
// archive's materials: on pressboard (every dark surface) and on paper (the
// sheet inside a dossier).

export function ArchiveComponents() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-14">
      <h2 className="text-[28px] font-semibold leading-tight tracking-tight text-[#efe6d2]">Base components</h2>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Board title="On pressboard" tone="dark">
          <Row label="Buttons">
            <button type="button" className={BTN_DARK.primary}>
              Save changes
            </button>
            <button type="button" className={BTN_DARK.secondary}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              Add your startup
            </button>
            <button type="button" className={BTN_DARK.text}>
              Cancel
            </button>
            <button type="button" className={BTN_DARK.danger}>
              Delete startup
            </button>
          </Row>
          <DarkInputs />
        </Board>

        <Board title="On paper" tone="paper">
          <Row label="Buttons">
            <button type="button" className={BTN_PAPER.primary}>
              Follow
            </button>
            <button type="button" className={BTN_PAPER.secondary}>
              Copy link
            </button>
            <button type="button" className={BTN_PAPER.text}>
              Cancel
            </button>
            <button type="button" className={BTN_PAPER.danger}>
              Delete update
            </button>
          </Row>
          <PaperInputs />
        </Board>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <p className={cn(MONO, "mb-3 text-xs text-[#9aa1b2]")}>Tabs</p>
          <FolderTabs />
        </div>
        <Board title="Marks" tone="dark">
          <Row label="Raising">
            <RaisingStamp />
            <span className="rounded-[2px] bg-[#e6dcc6] px-3 py-2">
              <RaisingStamp tone="paper" />
            </span>
            <RaisingToggleDemo />
          </Row>
          <Row label="Stage">
            <LabelStrip>Seed</LabelStrip>
            <LabelStrip>Series A+</LabelStrip>
          </Row>
          <Row label="Stage meter">
            <span className={cn(MONO, "grid gap-2 text-xs text-[#c9c3b6]")}>
              {STAGES.map((s) => (
                <StageMeter key={s.value} stage={s.value} />
              ))}
            </span>
          </Row>
        </Board>
      </div>
    </div>
  );
}

function Board({ title, tone, children }: { title: string; tone: "dark" | "paper"; children: React.ReactNode }) {
  const paper = tone === "paper";
  return (
    <section
      aria-label={title}
      className={cn("rounded-[4px] p-6 sm:p-7", paper ? "bg-[#e6dcc6] text-[#1a1c22]" : "bg-[#1c2438] text-[#efe6d2]")}
      style={paper ? undefined : { ...PRESSBOARD, backgroundColor: "#1c2438" }}
    >
      <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
      <div className="mt-5 grid gap-6">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className={cn(MONO, "mb-2.5 text-xs opacity-80")}>{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

function RaisingToggleDemo() {
  const [on, setOn] = useState(true);
  return <RaisingToggle on={on} onChange={setOn} />;
}

function DarkInputs() {
  const id = useId();
  const [listed, setListed] = useState(true);
  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-a`} className={LABEL_DARK}>
          Location
        </label>
        <input id={`${id}-a`} defaultValue="Palo Alto, CA" aria-describedby={`${id}-a-hint`} className={INPUT_DARK} />
        <p id={`${id}-a-hint`} className={HINT_DARK}>
          A city, or Remote.
        </p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-b`} className={LABEL_DARK}>
          Website
        </label>
        <input id={`${id}-b`} defaultValue="lagunita water" aria-invalid aria-describedby={`${id}-b-err`} className={INPUT_DARK} />
        <p id={`${id}-b-err`} className="text-sm text-[#f0958a]">
          Enter a full address starting with https://
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-5">
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-c`} className={LABEL_DARK}>
            Stage
          </label>
          <select id={`${id}-c`} defaultValue="seed" className={cn(SELECT_DARK, "w-44")} style={CHEVRON_STONE}>
            {STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex h-10 items-center gap-3 [@media(pointer:coarse)]:h-11">
          <Switch on={listed} onChange={setListed} labelledBy={`${id}-d`} />
          <span id={`${id}-d`} className="text-sm">
            Listed
          </span>
        </div>
      </div>
    </div>
  );
}

function PaperInputs() {
  const id = useId();
  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <label htmlFor={`${id}-a`} className={LABEL_PAPER}>
          Title
        </label>
        <input id={`${id}-a`} defaultValue="Pilot extended to 40 km of pipe" aria-describedby={`${id}-a-hint`} className={INPUT_PAPER} />
        <p id={`${id}-a-hint`} className={HINT_PAPER}>
          Up to 120 characters.
        </p>
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-b`} className={LABEL_PAPER}>
          Title
        </label>
        <input id={`${id}-b`} defaultValue="" placeholder="What changed" aria-invalid aria-describedby={`${id}-b-err`} className={INPUT_PAPER} />
        <p id={`${id}-b-err`} className="text-sm text-[#8c2f1c]">
          Give the update a title.
        </p>
      </div>
    </div>
  );
}

const TABS = [
  { key: "details", label: "Details", body: "The record: stage, sectors, location, team and founders." },
  { key: "updates", label: "Updates", body: "Everything you've posted, newest first. Edit or delete any of it." },
  { key: "visibility", label: "Visibility", body: "Listed startups appear in the catalogue. Unlisted ones only to you." },
];

/** Folder tabs: real trapezoids standing on the panel; the selected one joins it. Arrow keys, Home and End move between them. */
function FolderTabs() {
  const id = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (to: number) => {
    const next = (to + TABS.length) % TABS.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Startup sections"
        className="flex items-end pl-2"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(active + 1);
          else if (event.key === "ArrowLeft") move(active - 1);
          else if (event.key === "Home") move(0);
          else if (event.key === "End") move(TABS.length - 1);
          else return;
          event.preventDefault();
        }}
      >
        {TABS.map((tab, i) => {
          const on = active === i;
          return (
            <button
              key={tab.key}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${tab.key}-tab`}
              aria-selected={on}
              aria-controls={`${id}-${tab.key}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                "relative -mr-1.5 h-9 px-6 text-sm transition-colors [@media(pointer:coarse)]:h-11",
                on ? "z-10 font-medium text-[#efe6d2]" : "text-[#9aa1b2] hover:text-[#efe6d2]",
                FOCUS_DARK,
                "focus-visible:z-20",
              )}
            >
              <span
                aria-hidden="true"
                className={cn("absolute inset-0", on ? "bg-[#1c2438]" : "bg-[#121829]")}
                style={{ clipPath: "polygon(0 100%, 10px 3px, 13px 0, calc(100% - 13px) 0, calc(100% - 10px) 3px, 100% 100%)" }}
              />
              <span className="relative">{tab.label}</span>
            </button>
          );
        })}
      </div>
      {TABS.map((tab, i) => (
        <div
          key={tab.key}
          role="tabpanel"
          id={`${id}-${tab.key}-panel`}
          aria-labelledby={`${id}-${tab.key}-tab`}
          hidden={active !== i}
          tabIndex={0}
          className={cn("rounded-[4px] bg-[#1c2438] p-6 text-[15px] leading-relaxed text-[#c9c3b6]", FOCUS_DARK)}
          style={{ ...PRESSBOARD, backgroundColor: "#1c2438" }}
        >
          {tab.body}
        </div>
      ))}
    </div>
  );
}
