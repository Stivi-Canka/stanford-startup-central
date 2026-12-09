"use client";

import { Link2, Plus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { SAMPLE_STARTUPS } from "@/app/preview/_shared/sample";
import { SECTOR_OPTIONS, SORT_OPTIONS, type CatalogueSort } from "@/app/preview/_shared/use-catalogue";
import { STAGES, type Sector } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DotMeter, Led, LedToggle, SearchField, SelectMenu, SignalLine, StageLeds, activityText } from "./parts";
import { A_BUTTON, A_ERROR, A_FIELD_LABEL, A_FOCUS, A_HINT, A_INPUT_LINE, A_LABEL, A_READOUT } from "./tokens";

// TEMPORARY (design-pass preview). Direction A's base components, on one
// console panel divided into cells: buttons, fields, menus, toggles, tabs,
// status lights, readouts and signal lines.

export function ComponentsA() {
  return (
    <section aria-labelledby="a-components" className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-14">
      <h2 id="a-components" className="sr-only">
        Base components
      </h2>
      <div className="grid gap-px overflow-hidden rounded-[4px] border border-[#1e2640] bg-[#1e2640] md:grid-cols-2 lg:grid-cols-3">
        <Cell title="Buttons">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={A_BUTTON.primary}>
              Post update
            </button>
            <button type="button" className={A_BUTTON.secondary}>
              <Plus aria-hidden="true" strokeWidth={1.5} />
              Add your startup
            </button>
            <button type="button" className={A_BUTTON.ghost}>
              <Link2 aria-hidden="true" strokeWidth={1.5} />
              Copy link
            </button>
            <button type="button" className={A_BUTTON.danger}>
              Delete update
            </button>
            <button type="button" aria-disabled="true" className={A_BUTTON.primary}>
              Posting…
            </button>
          </div>
          <p className={cn(A_HINT, "mt-4")}>Gold is the one main action in a view.</p>
        </Cell>

        <Cell title="Text fields">
          <Fields />
        </Cell>

        <Cell title="Menus and search">
          <Menus />
        </Cell>

        <Cell title="Toggles">
          <Toggles />
        </Cell>

        <Cell title="Tabs">
          <Tabs />
        </Cell>

        <Cell title="Status lights">
          <ul className="grid gap-3 text-sm text-[#c9c3b6]">
            <li className="flex items-center gap-2.5">
              <Led on />
              <span className="text-[#e8c062]">Raising</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Led on />
              Listed
            </li>
            <li className="flex items-center gap-2.5">
              <Led on={false} />
              Unlisted
            </li>
          </ul>
          <ul className="mt-5 grid gap-2 font-mono text-xs text-[#c9c3b6]">
            {STAGES.map((stage) => (
              <li key={stage.value}>
                <StageLeds stage={stage.value} />
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-center gap-3 font-mono text-xs text-[#c9c3b6]">
            <DotMeter filled={8} total={9} />8 of 9 details added
          </p>
        </Cell>

        <Cell title="Readouts">
          <dl className="grid grid-cols-3 gap-4">
            {[
              { label: "Founded", value: "2025" },
              { label: "Team", value: "18" },
              { label: "Updates", value: "4" },
            ].map((r) => (
              <div key={r.label}>
                <dt className={A_LABEL}>{r.label}</dt>
                <dd className={cn(A_READOUT, "mt-2 text-[28px] text-[#efe6d2]")}>{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className={cn(A_HINT, "mt-4")}>Dot-matrix numbers at 18px and up; mono below.</p>
        </Cell>

        <Cell title="Signal lines" className="lg:col-span-2">
          <ul className="grid gap-4">
            {[SAMPLE_STARTUPS[4], SAMPLE_STARTUPS[2], SAMPLE_STARTUPS[3], SAMPLE_STARTUPS[5]].map((s) => (
              <li key={s.id} className="grid items-center gap-2 sm:grid-cols-[10rem_auto_minmax(0,1fr)] sm:gap-5">
                <span className="text-sm text-[#efe6d2]">{s.name}</span>
                <SignalLine startup={s} width={200} />
                <span className="font-mono text-xs text-[#9aa1b2]">{activityText(s)}</span>
              </li>
            ))}
          </ul>
        </Cell>
      </div>
    </section>
  );
}

function Cell({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 bg-[#0a0e1a] p-5 sm:p-6", className)}>
      <h3 className={cn(A_LABEL, "mb-4")}>{title}</h3>
      {children}
    </div>
  );
}

function Fields() {
  const nameId = useId();
  const siteId = useId();
  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor={nameId} className={A_FIELD_LABEL}>
          Startup name
        </label>
        <input id={nameId} defaultValue="Lagunita Water" aria-describedby={`${nameId}-hint`} className={A_INPUT_LINE} />
        <p id={`${nameId}-hint`} className={A_HINT}>
          Up to 80 characters.
        </p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={siteId} className={A_FIELD_LABEL}>
          Website
        </label>
        <input id={siteId} defaultValue="lagunita" aria-invalid="true" aria-describedby={`${siteId}-error`} className={A_INPUT_LINE} />
        <p id={`${siteId}-error`} className={A_ERROR}>
          Enter a full address, like https://example.com.
        </p>
      </div>
    </div>
  );
}

function Menus() {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState<Sector | "">("climate");
  const [sort, setSort] = useState<CatalogueSort>("newest");
  return (
    <div className="grid gap-3">
      <SearchField value={q} onChange={setQ} label="Search (example)" />
      <div className="flex flex-wrap items-center gap-2">
        <SelectMenu label="Sector" value={sector} onChange={setSector} options={SECTOR_OPTIONS} allLabel="All" />
        <SelectMenu bare label="Sort" value={sort} onChange={(v) => setSort((v || "newest") as CatalogueSort)} options={SORT_OPTIONS} />
      </div>
      <p className={A_HINT}>A gold edge marks a filter that&apos;s on.</p>
    </div>
  );
}

function Toggles() {
  const [raising, setRaising] = useState(true);
  const [follow, setFollow] = useState(false);
  const [listed, setListed] = useState(true);
  const switchId = useId();
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <LedToggle pressed={raising} onChange={setRaising} srPrefix="Only startups that are">
          Raising
        </LedToggle>
        <LedToggle pressed={follow} onChange={setFollow} className="px-4">
          {follow ? "Following" : "Follow"}
        </LedToggle>
      </div>
      <div className="flex items-center gap-3">
        <button
          id={switchId}
          type="button"
          role="switch"
          aria-checked={listed}
          onClick={() => setListed(!listed)}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-[120ms]",
            listed ? "border-[#e8c062]/80 bg-[#e8c062]/10" : "border-[#6b7590] bg-[#070a12]",
            A_FOCUS,
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute h-3.5 w-3.5 rounded-full transition-[left,background-color] duration-200 motion-reduce:transition-none",
              listed ? "left-[24px] bg-[#e8c062] shadow-[0_0_8px_rgb(232_192_98/0.55)]" : "left-[4px] bg-[#6b7590]",
            )}
          />
          <span className="sr-only">Listed in the catalogue</span>
        </button>
        <span aria-hidden="true" className="text-sm text-[#c9c3b6]">
          {listed ? "Listed in the catalogue" : "Unlisted: only you can see it"}
        </span>
      </div>
    </div>
  );
}

const TABS = ["Updates", "Details", "Visibility"] as const;

/** Tabs with arrow-key focus (roving tabindex); the current tab is lit. */
function Tabs() {
  const [current, setCurrent] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const move = (to: number) => {
    const next = (to + TABS.length) % TABS.length;
    setCurrent(next);
    refs.current[next]?.focus();
  };
  return (
    <div>
      <div role="tablist" aria-label="Your startup" className="flex gap-1 border-b border-[#1e2640]">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${base}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={current === i}
            aria-controls={`${base}-panel`}
            tabIndex={current === i ? 0 : -1}
            onClick={() => setCurrent(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") move(i + 1);
              else if (e.key === "ArrowLeft") move(i - 1);
              else if (e.key === "Home") move(0);
              else if (e.key === "End") move(TABS.length - 1);
              else return;
              e.preventDefault();
            }}
            className={cn(
              "relative -mb-px inline-flex h-10 items-center gap-2 rounded-t-[3px] px-3 text-sm transition-colors duration-[120ms] [@media(pointer:coarse)]:h-11",
              current === i ? "text-[#efe6d2]" : "text-[#9aa1b2] hover:text-[#efe6d2]",
              "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#fde68a]",
            )}
          >
            <Led on={current === i} />
            {tab}
          </button>
        ))}
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${current}`} className="pt-4 text-sm text-[#c9c3b6]">
        {current === 0 && "4 updates, the latest on Dec 2."}
        {current === 1 && "8 of 9 details added."}
        {current === 2 && "Listed in the catalogue."}
      </div>
    </div>
  );
}
