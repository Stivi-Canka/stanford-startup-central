"use client";

import { Plus, Search, X } from "lucide-react";
import { useId, useRef } from "react";
import { shortDate, type SampleStartup } from "@/app/preview/_shared/sample";
import {
  SECTOR_OPTIONS,
  SORT_OPTIONS,
  STAGE_OPTIONS,
  resultLine,
  sectorText,
  stageLabel,
  useSampleCatalogue,
  type CatalogueSort,
} from "@/app/preview/_shared/use-catalogue";
import { StartupEmblem } from "@/components/startups/emblem";
import type { Sector, Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DotLeader, DotRow, LeaderValue, RaisingMark, RaisingToggle, TextSelect } from "./parts";
import { C_BUTTON, C_FOCUS, C_GRID, C_PAGE, SERIF } from "./styles";

// TEMPORARY (design-pass preview). Direction C's catalogue: an index, like a
// book's contents. Each startup is a name in Newsreader with a row of dots
// leading to its stage, gold when it's raising, then its one-liner and a mono
// line of facts. Space separates the entries; the emblems sit in the margin
// column. The heading and the filters (one quiet line) stand at the left edge.

/** The stage column at the end of each leader. */
const STAGE_COL = "5.5rem";

export function CatalogueC({ onOpen }: { onOpen: (id: string) => void }) {
  const c = useSampleCatalogue();
  const inputRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  const clearAll = () => {
    c.clear();
    inputRef.current?.focus();
  };

  return (
    <main id="main" className={cn(C_PAGE, "pt-10 sm:pt-14")}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={cn(SERIF, "text-[56px] font-light leading-[0.95] tracking-[-0.02em] text-[#efe6d2] sm:text-[88px]")}>
            Startups
          </h1>
          <p className={cn(SERIF, "mt-5 max-w-[34ch] text-[22px] leading-snug text-[#cfc8ba]")}>
            What Stanford founders are building, and what they&apos;ve done lately.
          </p>
        </div>
        <a href="#dashboard" className={cn(C_BUTTON.text, "self-start sm:mb-1 sm:self-auto")}>
          <Plus aria-hidden="true" strokeWidth={1.5} />
          Add your startup
        </a>
      </div>

      <form
        role="search"
        aria-label="Startups"
        onSubmit={(event) => event.preventDefault()}
        className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-1"
      >
        <div className="relative w-full sm:w-72 lg:w-80">
          <label htmlFor={searchId} className="sr-only">
            Search startups by name or one-liner
          </label>
          <Search
            aria-hidden="true"
            strokeWidth={1.5}
            className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa1b2]"
          />
          <input
            ref={inputRef}
            id={searchId}
            type="search"
            value={c.q}
            onChange={(event) => c.setQ(event.target.value)}
            maxLength={80}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder="Search names and one-liners"
            className={cn(
              "block h-10 w-full border-0 border-b border-[#6b7590] bg-transparent pl-7 pr-10 font-sans text-[15px] text-[#efe6d2] placeholder:text-[#9aa1b2]",
              "transition-colors duration-150 hover:border-[#9aa1b2] focus:border-[#e8c062] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fde68a] [@media(pointer:coarse)]:h-11",
            )}
          />
          {c.q && (
            <button
              type="button"
              onClick={() => {
                c.setQ("");
                inputRef.current?.focus();
              }}
              className={cn(
                "absolute right-0 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[2px] text-[#9aa1b2] hover:text-[#efe6d2] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
                C_FOCUS,
              )}
            >
              <X aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span className="sr-only">Clear search</span>
            </button>
          )}
        </div>

        <TextSelect
          label="Sector"
          value={c.sector}
          emptyLabel="All"
          options={SECTOR_OPTIONS}
          onChange={(value) => c.setSector(value as Sector | "")}
        />
        <TextSelect
          label="Stage"
          value={c.stage}
          emptyLabel="Any"
          options={STAGE_OPTIONS}
          onChange={(value) => c.setStage(value as Stage | "")}
        />
        <RaisingToggle on={c.raising} onToggle={() => c.setRaising(!c.raising)} />
        <TextSelect
          small
          label="Sort"
          value={c.sort}
          options={SORT_OPTIONS}
          onChange={(value) => c.setSort(value as CatalogueSort)}
          className="sm:ml-auto"
        />
      </form>

      <div className="mt-6 flex h-10 items-center gap-5">
        <p aria-live="polite" className="font-mono text-xs text-[#9aa1b2]">
          {resultLine(c)}
        </p>
        {c.active && (
          <button type="button" onClick={clearAll} className={cn(C_BUTTON.text, "text-[13px]")}>
            Clear filters
          </button>
        )}
      </div>

      {c.results.length === 0 ? (
        <div className="mt-10 max-w-[46ch]">
          <DotRow className="mb-8 opacity-70" />
          <p className={cn(SERIF, "text-[22px] leading-snug text-[#cfc8ba]")}>No startups match your search and filters.</p>
          <button type="button" onClick={clearAll} className={cn(C_BUTTON.secondary, "mt-6")}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-10 space-y-14">
          {c.results.map((startup) => (
            <IndexEntry key={startup.id} startup={startup} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </main>
  );
}

function IndexEntry({ startup, onOpen }: { startup: SampleStartup; onOpen: (id: string) => void }) {
  const latest = startup.updates[0];
  const raising = startup.raising === true;
  return (
    // The dossier's editorial grid: from lg the emblem sits in the margin
    // column, close to the name; below lg, beside it.
    <li className={cn(C_GRID, "relative")}>
      <span aria-hidden="true" className="hidden lg:flex lg:justify-end lg:pt-1.5">
        <StartupEmblem id={startup.id} name={startup.name} size={40} />
      </span>
      <div className="flex min-w-0 gap-3.5">
        <span aria-hidden="true" className="shrink-0 pt-1 lg:hidden">
          <StartupEmblem id={startup.id} name={startup.name} size={32} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline">
            <a
              href="#dossier"
              onClick={(event) => {
                event.preventDefault();
                onOpen(startup.id);
              }}
              className={cn(
                SERIF,
                "min-w-0 break-words rounded-[2px] text-[26px] leading-[1.15] text-[#efe6d2] decoration-[#e8c062] decoration-1 underline-offset-[7px] hover:underline focus-visible:underline sm:text-[34px]",
                // The whole entry is the link's hit area.
                "after:absolute after:inset-0 after:content-['']",
                C_FOCUS,
              )}
            >
              {startup.name}
            </a>
            <DotLeader gold={raising} under={STAGE_COL} />
            <LeaderValue width={STAGE_COL} className="font-mono text-[13px] text-[#9aa1b2]">
              {stageLabel(startup.stage)}
            </LeaderValue>
          </div>
          <p className={cn(SERIF, "mt-2 max-w-[60ch] text-[19px] leading-[1.5] text-[#cfc8ba]")}>{startup.one_liner}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-[#9aa1b2]">
            <span>{sectorText(startup.sectors)}</span>
            {startup.location && <span>{startup.location}</span>}
            <span>{latest ? `Updated ${shortDate(latest.created_at)}` : "No updates yet"}</span>
            {raising && <RaisingMark />}
          </p>
        </div>
      </div>
    </li>
  );
}
