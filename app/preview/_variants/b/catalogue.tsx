"use client";

import { Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";
import {
  SECTOR_OPTIONS,
  SORT_OPTIONS,
  STAGE_OPTIONS,
  resultLine,
  useSampleCatalogue,
  type CatalogueSort,
  type SampleCatalogue,
} from "@/app/preview/_shared/use-catalogue";
import type { Sector, Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { ArchiveFolder } from "./folder";
import { BTN_DARK, CHEVRON_STONE, FOCUS_DARK, MONO, SELECT_DARK } from "./tokens";

// TEMPORARY (design-pass preview, direction B). The catalogue as a drawer of
// folders. The heading is the drawer's label holder; the filters are one
// quiet row under it, and the folders are the point.

export function ArchiveCatalogue({ onOpen }: { onOpen: (id: string) => void }) {
  const c = useSampleCatalogue();
  return (
    <>
      <DrawerLabel />
      <FilterRow c={c} />
      <div className="mt-4 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1">
        <p aria-live="polite" className={cn(MONO, "text-xs text-[#9aa1b2]")}>
          {resultLine(c)}
        </p>
        {c.active && c.results.length > 0 && (
          <button type="button" onClick={c.clear} className={cn(BTN_DARK.text, "h-8 text-[13px]")}>
            Clear filters
          </button>
        )}
      </div>

      {c.results.length === 0 ? (
        <EmptyDrawer onClear={c.clear} />
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {c.results.map((startup, index) => (
            <li key={startup.id}>
              <ArchiveFolder startup={startup} index={index} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * "Startups" on a stone card in a drawer's label holder: a thin dark frame
 * with a rivet at each end. The one bold heading moment on the page.
 */
function DrawerLabel() {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="inline-flex items-center gap-2.5 rounded-[3px] border border-[#3a4256] bg-[#0b0f1a] p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_1px_0_rgb(0_0_0/0.6)]">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3a4256] shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]" />
          <h1 className="rounded-[2px] bg-[#efe6d2] px-4 pb-1 pt-0.5 text-[40px] font-semibold leading-[1.15] tracking-tight text-[#1a1c22] shadow-[inset_0_-2px_0_rgb(26_28_34/0.08)] sm:text-5xl sm:leading-[1.15]">
            Startups
          </h1>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3a4256] shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]" />
        </div>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#c9c3b6]">
          What Stanford founders are building, one folder each. Open one for the record and its updates.
        </p>
      </div>
      <Link href="/auth/sign-up?role=founder" className={cn(BTN_DARK.secondary, "self-start sm:self-auto")}>
        <Plus aria-hidden="true" strokeWidth={1.75} />
        Add your startup
      </Link>
    </div>
  );
}

function FilterRow({ c }: { c: SampleCatalogue }) {
  const searchId = useId();
  const sectorId = useId();
  const stageId = useId();
  const sortId = useId();
  const input = useRef<HTMLInputElement>(null);

  return (
    <div role="search" aria-label="Filter startups" className="mt-12 flex flex-wrap items-center gap-x-2 gap-y-3">
      <div className="relative w-full sm:w-72">
        <label htmlFor={searchId} className="sr-only">
          Search startups by name or one-liner
        </label>
        <Search aria-hidden="true" strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa1b2]" />
        <input
          ref={input}
          id={searchId}
          type="search"
          value={c.q}
          onChange={(event) => c.setQ(event.target.value)}
          placeholder="Search names and one-liners"
          autoComplete="off"
          spellCheck={false}
          className={cn(
            "h-10 w-full rounded-[3px] border border-[#6b7590] bg-[#0b0f1a] pl-9 pr-10 text-sm text-[#efe6d2] placeholder:text-[#9aa1b2] transition-colors hover:border-[#9aa1b2] [@media(pointer:coarse)]:h-11 [&::-webkit-search-cancel-button]:appearance-none",
            FOCUS_DARK,
          )}
        />
        {c.q && (
          <button
            type="button"
            onClick={() => {
              c.setQ("");
              input.current?.focus();
            }}
            className={cn(
              "absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[2px] text-[#9aa1b2] hover:text-[#efe6d2] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
              FOCUS_DARK,
            )}
          >
            <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            <span className="sr-only">Clear search</span>
          </button>
        )}
      </div>

      <label htmlFor={sectorId} className="sr-only">
        Sector
      </label>
      <select
        id={sectorId}
        value={c.sector}
        onChange={(event) => c.setSector(event.target.value as Sector | "")}
        className={cn(SELECT_DARK, c.sector && "border-[#c9c3b6]")}
        style={CHEVRON_STONE}
      >
        <option value="">All sectors</option>
        {SECTOR_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <label htmlFor={stageId} className="sr-only">
        Stage
      </label>
      <select
        id={stageId}
        value={c.stage}
        onChange={(event) => c.setStage(event.target.value as Stage | "")}
        className={cn(SELECT_DARK, c.stage && "border-[#c9c3b6]")}
        style={CHEVRON_STONE}
      >
        <option value="">Any stage</option>
        {STAGE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <RaisingToggle on={c.raising} onChange={c.setRaising} />

      <div className="flex items-center gap-1.5 sm:ml-auto">
        <label htmlFor={sortId} className={cn(MONO, "text-xs text-[#9aa1b2]")}>
          Sort
        </label>
        <select
          id={sortId}
          value={c.sort}
          onChange={(event) => c.setSort(event.target.value as CatalogueSort)}
          className={cn(
            MONO,
            "h-9 appearance-none rounded-none border-0 border-b border-dashed border-[#6b7590] bg-transparent bg-no-repeat pl-1 pr-6 text-[13px] text-[#efe6d2] transition-colors hover:border-[#e8c062] [@media(pointer:coarse)]:h-11",
            FOCUS_DARK,
          )}
          style={{ ...CHEVRON_STONE, backgroundPosition: "right 0.25rem center" }}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** Raising as a toggle: plain when off, the gold stamp's double border when on. */
export function RaisingToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        MONO,
        "inline-flex h-10 items-center rounded-[3px] px-3 text-[13px] transition-colors [@media(pointer:coarse)]:h-11",
        on
          ? "border-[3px] border-double border-[#e8c062] px-[10px] font-medium text-[#e8c062]"
          : "border border-[#6b7590] text-[#c9c3b6] hover:border-[#9aa1b2] hover:text-[#efe6d2]",
        FOCUS_DARK,
      )}
    >
      <span className="sr-only">Only startups that are </span>
      Raising
    </button>
  );
}

/** Nothing matches: an empty folder outline, one line and one action. */
function EmptyDrawer({ onClear }: { onClear: () => void }) {
  return (
    <div className="mt-6 flex flex-col items-start gap-4 rounded-[4px] border border-dashed border-[#3a4256] px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[15px] text-[#c9c3b6]">No folders match. Try a different search or fewer filters.</p>
      <button type="button" onClick={onClear} className={BTN_DARK.secondary}>
        Clear filters
      </button>
    </div>
  );
}
