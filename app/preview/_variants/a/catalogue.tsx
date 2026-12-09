"use client";

import { Plus } from "lucide-react";
import { useId } from "react";
import { SAMPLE_STARTUPS, recentCount, shortDate, type SampleStartup } from "@/app/preview/_shared/sample";
import {
  SECTOR_OPTIONS,
  SORT_OPTIONS,
  STAGE_OPTIONS,
  resultLine,
  sectorText,
  type CatalogueSort,
  type SampleCatalogue,
} from "@/app/preview/_shared/use-catalogue";
import { StartupEmblem } from "@/components/startups/emblem";
import { cn } from "@/lib/utils";
import { Led, LedToggle, SearchField, SelectMenu, SignalLine, StageLeds, activityText } from "./parts";
import { A_BUTTON, A_FOCUS, A_PANEL, A_READOUT } from "./tokens";

// TEMPORARY (design-pass preview). Direction A's catalogue: a console of
// channels. One panel holds the quiet filter row and the startups as rows,
// each with its stage lights, a signal line of the last 90 days of updates
// and the date of the latest. The heading is the one dot-matrix display.

/** Desktop columns: emblem, name and one-liner, stage, signal, latest. */
const COLUMNS = "md:grid-cols-[44px_minmax(0,1fr)_9.5rem_11.5rem_4.5rem]";

export function CatalogueA({ catalogue, onOpen }: { catalogue: SampleCatalogue; onOpen: (s: SampleStartup) => void }) {
  const c = catalogue;
  const raisingCount = SAMPLE_STARTUPS.filter((s) => s.raising === true).length;
  const recent = SAMPLE_STARTUPS.reduce((sum, s) => sum + recentCount(s, 30), 0);

  return (
    <main id="catalogue" className="mx-auto w-full max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14 lg:px-14">
      <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className={cn(A_READOUT, "text-[56px] text-[#efe6d2] sm:text-[84px]")}>Startups</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#c9c3b6]">
            What Stanford founders are building, and what they&apos;ve posted lately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 lg:justify-end">
          <p className="flex items-center gap-2 font-mono text-[13px] text-[#c9c3b6]">
            <Led on />
            {raisingCount} raising
          </p>
          <p className="font-mono text-[13px] text-[#c9c3b6]">{recent} updates in the last 30 days</p>
          <a href="#dashboard" className={A_BUTTON.secondary}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            Add your startup
          </a>
        </div>
      </div>

      <section aria-label="Startups" className={cn(A_PANEL, "mt-10 overflow-hidden")}>
        <FilterRow c={c} />
        <div
          className={cn(
            "grid grid-cols-1 items-center gap-4 border-b border-[#1e2640] px-4 py-2.5 font-mono text-xs text-[#9aa1b2]",
            COLUMNS,
          )}
        >
          <p aria-live="polite" className="flex min-h-8 items-center gap-3 md:col-span-2">
            <span className="text-[#c9c3b6]">{resultLine(c)}</span>
            {c.active && (
              <button
                type="button"
                onClick={c.clear}
                className={cn(
                  "rounded-sm text-[#efe6d2] underline decoration-[#6b7590] underline-offset-4 hover:decoration-[#e8c062] [@media(pointer:coarse)]:min-h-11",
                  A_FOCUS,
                )}
              >
                Clear filters
              </button>
            )}
          </p>
          <span aria-hidden="true" className="max-md:hidden">
            Stage
          </span>
          <span aria-hidden="true" className="max-md:hidden">
            Last 90 days
          </span>
          <span aria-hidden="true" className="text-right max-md:hidden">
            Latest
          </span>
        </div>

        {c.results.length === 0 ? (
          <div className="flex flex-col items-start gap-4 px-4 py-10 sm:px-6">
            <p className="text-[15px] text-[#c9c3b6]">No startups match. Try a different search, or fewer filters.</p>
            <button type="button" onClick={c.clear} className={A_BUTTON.secondary}>
              Clear filters
            </button>
          </div>
        ) : (
          <ul>
            {c.results.map((s) => (
              <ChannelRow key={s.id} startup={s} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

/** One quiet row: search, sector, stage, Raising, and sort at the right. */
function FilterRow({ c }: { c: SampleCatalogue }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[#1e2640] p-3 sm:p-4">
      <SearchField value={c.q} onChange={c.setQ} className="w-full sm:w-72 lg:w-80" />
      <SelectMenu label="Sector" value={c.sector} onChange={c.setSector} options={SECTOR_OPTIONS} allLabel="All" />
      <SelectMenu label="Stage" value={c.stage} onChange={c.setStage} options={STAGE_OPTIONS} allLabel="Any" />
      <LedToggle pressed={c.raising} onChange={c.setRaising} srPrefix="Only startups that are">
        Raising
      </LedToggle>
      <SelectMenu
        bare
        label="Sort"
        value={c.sort}
        onChange={(v) => c.setSort((v || "newest") as CatalogueSort)}
        options={SORT_OPTIONS}
        className="sm:ml-auto"
      />
    </div>
  );
}

function ChannelRow({ startup: s, onOpen }: { startup: SampleStartup; onOpen: (s: SampleStartup) => void }) {
  const nameId = useId();
  const infoId = useId();
  const latest = s.updates[0];
  return (
    <li className="border-b border-[#1e2640] last:border-b-0">
      <button
        type="button"
        onClick={() => onOpen(s)}
        aria-labelledby={nameId}
        aria-describedby={infoId}
        className={cn(
          "group grid w-full grid-cols-[44px_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 text-left transition-colors duration-[120ms] hover:bg-[#111829] md:items-center",
          COLUMNS,
          "focus-visible:relative focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#fde68a]",
        )}
      >
        <StartupEmblem id={s.id} name={s.name} size={44} />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              id={nameId}
              className="min-w-0 truncate text-[17px] font-semibold text-[#efe6d2] decoration-[#e8c062] underline-offset-4 group-hover:underline"
            >
              {s.name}
            </span>
            {s.raising === true && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#e8c062]">
                <Led on />
                Raising
              </span>
            )}
          </span>
          <span id={infoId} className="mt-1 line-clamp-2 text-[15px] leading-6 text-[#c9c3b6]">
            {s.one_liner}
            <span className="sr-only">
              . {activityText(s)}
              {latest ? `, latest ${shortDate(latest.created_at)}` : ""}.
            </span>
          </span>
        </span>
        <span className="col-start-2 flex flex-col gap-1 font-mono text-xs text-[#c9c3b6] md:col-start-auto">
          <StageLeds stage={s.stage} />
          <span className="truncate text-[#9aa1b2]">{sectorText(s.sectors)}</span>
        </span>
        <span className="col-start-2 flex items-center justify-between gap-4 md:contents">
          <SignalLine startup={s} width={168} />
          <span className="whitespace-nowrap font-mono text-xs text-[#c9c3b6] md:text-right">
            {latest ? shortDate(latest.created_at) : <span className="text-[#9aa1b2]">None yet</span>}
          </span>
        </span>
      </button>
    </li>
  );
}
