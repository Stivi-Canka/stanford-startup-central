"use client";

import { Link2, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { SECTOR_OPTIONS, SORT_OPTIONS, STAGE_OPTIONS } from "@/app/preview/_shared/use-catalogue";
import { cn } from "@/lib/utils";
import { Counter, DotLeader, DotRow, LeaderValue, RaisingMark, RaisingToggle, TextSelect } from "./parts";
import { C_BUTTON, C_ERROR, C_FOCUS, C_GRID, C_HINT, C_INPUT, C_LABEL, C_PAGE, C_TEXTAREA, SERIF, TOUCH } from "./styles";

// TEMPORARY (design-pass preview). Direction C's base components, each group
// named in the margin column like the dossier's dates.

function Group({ name, children, note }: { name: string; children: React.ReactNode; note?: string }) {
  return (
    <div className={cn(C_GRID, "py-10")}>
      <div className="mb-5 lg:mb-0 lg:pt-1">
        <h3 className={C_LABEL}>{name}</h3>
        {note && <p className={cn(C_HINT, "mt-1 max-w-[18ch] text-[#9aa1b2]/90 max-lg:max-w-none")}>{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function ComponentsC() {
  const [sector, setSector] = useState("climate");
  const [stage, setStage] = useState("");
  const [sort, setSort] = useState("newest");
  const [raising, setRaising] = useState(true);
  const [oneLiner, setOneLiner] = useState("Acoustic sensors that find leaks in city water mains before they burst.");
  const id = useId();

  return (
    <section aria-labelledby={`${id}-title`} className={C_PAGE}>
      <h2 id={`${id}-title`} className="sr-only">
        Base components
      </h2>

      <Group name="Type" note="Newsreader for reading, Geist Mono for labels and numbers, Geist Sans for controls.">
        <p className={cn(SERIF, "text-[56px] font-light leading-[0.95] tracking-[-0.02em] text-[#efe6d2] sm:text-[88px]")}>Startups</p>
        <p className={cn(SERIF, "mt-6 text-[34px] leading-[1.15] text-[#efe6d2]")}>Lagunita Water</p>
        <p className={cn(SERIF, "mt-2 max-w-[60ch] text-[19px] leading-[1.5] text-[#cfc8ba]")}>
          Acoustic sensors that find leaks in city water mains before they burst.
        </p>
        <p className="mt-3 font-mono text-xs text-[#9aa1b2]">Climate, Hardware</p>
        <p className="mt-3 font-sans text-[15px] text-[#efe6d2]">Search names and one-liners</p>
      </Group>

      <Group name="Buttons" note="One gold action per view.">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <button type="button" className={C_BUTTON.primary}>
            Post update
          </button>
          <button type="button" className={C_BUTTON.secondary}>
            Save changes
          </button>
          <button type="button" className={C_BUTTON.text}>
            <Link2 aria-hidden="true" strokeWidth={1.5} />
            Copy link
          </button>
          <button type="button" className={C_BUTTON.danger}>
            <Trash2 aria-hidden="true" strokeWidth={1.5} />
            Delete update
          </button>
          <button type="button" aria-disabled="true" className={C_BUTTON.primary}>
            Posting…
          </button>
        </div>
      </Group>

      <Group name="Fields">
        <div className="grid max-w-2xl gap-9 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-name`} className={C_LABEL}>
              Startup name
            </label>
            <input id={`${id}-name`} defaultValue="Lagunita Water" aria-describedby={`${id}-name-hint`} className={cn(C_INPUT, "mt-1")} />
            <p id={`${id}-name-hint`} className={cn(C_HINT, "mt-2")}>
              Up to 80 characters.
            </p>
          </div>
          <div>
            <label htmlFor={`${id}-web`} className={C_LABEL}>
              Website
            </label>
            <input
              id={`${id}-web`}
              defaultValue="lagunita.water"
              aria-invalid="true"
              aria-describedby={`${id}-web-error`}
              className={cn(C_INPUT, "mt-1")}
            />
            <p id={`${id}-web-error`} className={cn(C_ERROR, "mt-2")}>
              Enter the full address, starting with https://
            </p>
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor={`${id}-liner`} className={C_LABEL}>
                One-liner
              </label>
              <Counter id={`${id}-liner-count`} count={oneLiner.length} max={140} />
            </div>
            <textarea
              id={`${id}-liner`}
              value={oneLiner}
              onChange={(event) => setOneLiner(event.target.value)}
              aria-describedby={`${id}-liner-count`}
              className={cn(C_TEXTAREA, "mt-2 min-h-24")}
            />
          </div>
        </div>
      </Group>

      <Group name="Menus and toggle" note="Native menus set as text; the chosen filter is underlined in gold.">
        <div className="flex flex-wrap items-center gap-x-7 gap-y-1">
          <TextSelect label="Sector" value={sector} emptyLabel="All" options={SECTOR_OPTIONS} onChange={setSector} />
          <TextSelect label="Stage" value={stage} emptyLabel="Any" options={STAGE_OPTIONS} onChange={setStage} />
          <RaisingToggle on={raising} onToggle={() => setRaising(!raising)} />
          <TextSelect small label="Sort" value={sort} options={SORT_OPTIONS} onChange={setSort} />
        </div>
      </Group>

      <Group name="Tabs">
        <Tabs />
      </Group>

      <Group name="Marks" note="Raising, stage and visibility as words, not chips.">
        <p className="flex flex-wrap items-center gap-x-8 gap-y-3 font-mono text-[13px]">
          <RaisingMark />
          <span className="text-[#cfc8ba]">Not raising</span>
          <span className="text-[#efe6d2]">Seed</span>
          <span className="text-[#efe6d2]">Listed</span>
          <span className="text-[#9aa1b2]">Unlisted: only you can see it</span>
        </p>
      </Group>

      <Group name="Dot leader" note="Slate, or gold for a startup that's raising. Dots line up from row to row.">
        <div className="max-w-2xl space-y-2">
          {[
            { label: "Ledgerline", value: "Pre-seed", gold: false },
            { label: "Quad Compute", value: "Seed", gold: true },
            { label: "Foothill Robotics", value: "Series A+", gold: false },
          ].map((row) => (
            <p key={row.label} className="flex items-baseline">
              <span className={cn(SERIF, "text-[22px] text-[#efe6d2]")}>{row.label}</span>
              <DotLeader gold={row.gold} under="5.5rem" />
              <LeaderValue width="5.5rem" className="font-mono text-[13px] text-[#9aa1b2]">
                {row.value}
              </LeaderValue>
            </p>
          ))}
        </div>
      </Group>

      <Group name="Ornament" note="The one ornament: a line of halftone between sections.">
        <DotRow />
      </Group>
    </section>
  );
}

const TABS = [
  { label: "Updates", panel: "Post, edit and delete your progress updates." },
  { label: "Details", panel: "Name, one-liner, stage, sectors and founders." },
  { label: "Logo", panel: "Upload a logo, or keep the generated emblem." },
  { label: "Visibility", panel: "List your startup in the catalogue, or keep it to yourself." },
];

/** Text tabs, the current one underlined in gold. Arrow keys, Home and End move between them. */
function Tabs() {
  const [selected, setSelected] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();

  const onKeyDown = (event: React.KeyboardEvent, i: number) => {
    const last = TABS.length - 1;
    const next =
      event.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : event.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    refs.current[next]?.focus();
  };

  return (
    <div className="max-w-2xl">
      <div role="tablist" aria-label="Manage your startup" className="flex flex-wrap gap-x-7">
        {TABS.map((tab, i) => (
          <button
            key={tab.label}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={selected === i}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={selected === i ? 0 : -1}
            onClick={() => setSelected(i)}
            onKeyDown={(event) => onKeyDown(event, i)}
            className={cn(
              "relative inline-flex h-10 items-center rounded-[2px] font-sans text-[15px] transition-colors duration-150",
              TOUCH,
              C_FOCUS,
              selected === i
                ? "text-[#efe6d2] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#e8c062] after:content-['']"
                : "text-[#cfc8ba] hover:text-[#efe6d2]",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {TABS.map((tab, i) => (
        <div
          key={tab.label}
          role="tabpanel"
          id={`${base}-panel-${i}`}
          aria-labelledby={`${base}-tab-${i}`}
          hidden={selected !== i}
          tabIndex={0}
          className={cn(SERIF, "mt-5 rounded-[2px] text-[19px] leading-relaxed text-[#cfc8ba]", C_FOCUS)}
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
