"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATALOGUE_SEARCH_ID, FocusIntentLink, focusCatalogueSearch, takeFocusIntent } from "@/components/catalogue/focus-intent";
import { CAT_FOCUS } from "@/components/catalogue/styles";
import {
  CATALOGUE_PATH,
  DEFAULT_FILTERS,
  SEARCH_MAX,
  SORTS,
  catalogueHref,
  hasActiveFilters,
  normalizeQuery,
  parseCatalogueSearch,
  type CatalogueFilters,
} from "@/lib/catalogue";
import { SECTORS, STAGES } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The catalogue's search, sort and filters. Every control is a link or a GET
// form, so it all works without JavaScript and every view has a shareable URL
// (lib/catalogue.ts parses and builds them). Sectors are divider tabs standing
// on the drawer's edge; the active one joins the panel below, which holds the
// stage and Raising filters. With JavaScript, the search updates the list
// shortly after typing stops.

/** The controls for the current URL. Reads search params, so render it inside <Suspense>. */
export function CatalogueControls() {
  const filters = parseCatalogueSearch(useSearchParams());
  return <ControlsLayout filters={filters} />;
}

/** The same controls with nothing selected: the static fallback while the URL is read. */
export function CatalogueControlsFallback() {
  return <ControlsLayout filters={DEFAULT_FILTERS} />;
}

function ControlsLayout({ filters }: { filters: CatalogueFilters }) {
  const active = hasActiveFilters(filters);
  const href = catalogueHref(filters);

  // After "Clear filters" (here or in the no-results panel), the link that had
  // focus is gone: continue from the search field instead of <body>.
  useEffect(() => {
    if (takeFocusIntent(href, "search")) focusCatalogueSearch();
  }, [href]);

  return (
    <div className="mt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchBox filters={filters} />
        <SortControl filters={filters} />
      </div>

      <SectorTabs filters={filters} className="mt-8" />
      <div className="rounded-b-md border-x border-b border-white/10 bg-[#11141b] px-3 py-3 sm:px-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <StageOptions filters={filters} />
          <RaisingToggle filters={filters} />
          {active && (
            <FocusIntentLink
              href={catalogueHref({ sort: filters.sort })}
              focus="search"
              className={cn(
                "inline-flex h-9 items-center rounded-sm text-sm text-zinc-300 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-amber-200 [@media(pointer:coarse)]:h-11 sm:ml-auto",
                CAT_FOCUS,
              )}
            >
              Clear filters
            </FocusIntentLink>
          )}
        </div>
      </div>
    </div>
  );
}

// An inset focus ring, because the tab strip scrolls (and so clips) on small screens.
const INSET_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:[outline-offset:-2px] focus-visible:outline-amber-200";

function SectorTabs({ filters, className }: { filters: CatalogueFilters; className?: string }) {
  const tabs: { value: CatalogueFilters["sector"]; label: string }[] = [
    { value: null, label: "All sectors" },
    ...SECTORS.map((s) => ({ value: s.value, label: s.label })),
  ];
  const scrollerRef = useRef<HTMLDivElement>(null);
  /** More tabs past the right edge (the strip scrolls and its scrollbar is hidden). */
  const [more, setMore] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const update = () => setMore(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  return (
    <div role="group" aria-label="Sector" className={className}>
      {/* Scrolls sideways when the tabs don't fit: on phones and tablets, and in
          the narrowest lg windows. Phones show the cut-off tab at the screen
          edge; from sm, the right edge fades while more tabs are past it. */}
      <div
        ref={scrollerRef}
        data-more={more || undefined}
        className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0 sm:data-[more]:[mask-image:linear-gradient(to_right,#000_calc(100%_-_2.5rem),transparent)] [&::-webkit-scrollbar]:hidden"
      >
        <ul className="relative flex w-max min-w-full items-end gap-1 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-white/10">
          {tabs.map((tab) => {
            const current = filters.sector === tab.value;
            return (
              <li key={tab.value ?? "all"} className="shrink-0">
                <Link
                  href={catalogueHref({ ...filters, sector: tab.value, page: 1 })}
                  scroll={false}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    "relative flex h-10 items-center whitespace-nowrap rounded-t-md border-x border-t px-3.5 text-sm transition-colors duration-200 lg:px-3 [@media(pointer:coarse)]:h-11",
                    INSET_FOCUS,
                    current
                      ? "z-[1] border-white/10 bg-[#11141b] font-medium text-white before:absolute before:inset-x-3 before:top-0 before:h-px before:bg-amber-200/70"
                      : "border-transparent bg-white/[0.035] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100",
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const OPTION =
  "relative inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 text-sm transition-colors duration-200 [@media(pointer:coarse)]:h-11";
const OPTION_ON = "bg-white/[0.08] font-medium text-white shadow-[inset_0_-2px_0_rgb(253_230_138/0.7)]";
const OPTION_OFF = "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100";

function StageOptions({ filters }: { filters: CatalogueFilters }) {
  const options: { value: CatalogueFilters["stage"]; label: string }[] = [
    { value: null, label: "Any stage" },
    ...STAGES.map((s) => ({ value: s.value, label: s.label })),
  ];
  return (
    <div role="group" aria-label="Stage" className="flex flex-wrap items-center gap-1">
      <span aria-hidden="true" className="mr-2 text-xs text-zinc-400">
        Stage
      </span>
      {options.map((option) => {
        const current = filters.stage === option.value;
        return (
          <Link
            key={option.value ?? "any"}
            href={catalogueHref({ ...filters, stage: option.value, page: 1 })}
            scroll={false}
            aria-current={current ? "true" : undefined}
            className={cn(OPTION, CAT_FOCUS, current ? OPTION_ON : OPTION_OFF)}
          >
            {option.label}
          </Link>
        );
      })}
    </div>
  );
}

function RaisingToggle({ filters }: { filters: CatalogueFilters }) {
  const on = filters.raising;
  return (
    <div role="group" aria-label="Fundraising" className="flex items-center">
      <Link
        href={catalogueHref({ ...filters, raising: !on, page: 1 })}
        scroll={false}
        aria-current={on ? "true" : undefined}
        className={cn(OPTION, "gap-2", CAT_FOCUS, on ? OPTION_ON : OPTION_OFF)}
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 rounded-full transition-colors",
            on ? "bg-[#e8c062] shadow-[0_0_6px_rgb(232_192_98/0.6)]" : "ring-1 ring-inset ring-[#e8c062]/70",
          )}
        />
        <span className="sr-only">Only startups that are </span>
        Raising
      </Link>
    </div>
  );
}

function SortControl({ filters }: { filters: CatalogueFilters }) {
  return (
    <div role="group" aria-label="Sort" className="flex shrink-0 items-center gap-2">
      <span aria-hidden="true" className="text-xs text-zinc-400">
        Sort
      </span>
      <div className="flex rounded-md border border-white/10 bg-black/30 p-0.5">
        {SORTS.map((sort) => {
          const current = filters.sort === sort.value;
          return (
            <Link
              key={sort.value}
              href={catalogueHref({ ...filters, sort: sort.value, page: 1 })}
              scroll={false}
              aria-current={current ? "true" : undefined}
              className={cn(
                "inline-flex h-9 items-center whitespace-nowrap rounded-[5px] px-3 text-sm transition-colors duration-200 [@media(pointer:coarse)]:h-11",
                CAT_FOCUS,
                current ? "bg-white/[0.09] font-medium text-white" : "text-zinc-400 hover:text-zinc-100",
              )}
            >
              {sort.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Search by name and one-liner. Without JavaScript it's a GET form (the
 * other filters ride along as hidden fields). With it, the list updates 400ms
 * after typing stops, replacing the history entry, and Enter or the button
 * applies the search at once.
 */
function SearchBox({ filters }: { filters: CatalogueFilters }) {
  const router = useRouter();
  const inputId = CATALOGUE_SEARCH_ID;
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(filters.q);
  const [shownQ, setShownQ] = useState(filters.q);
  /** The last search this box sent, so its own URL updates don't overwrite newer typing. */
  const sent = useRef<string | null>(null);
  const latest = useRef(filters);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    latest.current = filters;
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The URL's search changed from elsewhere (Clear filters, back/forward): show it.
  if (filters.q !== shownQ) {
    setShownQ(filters.q);
    if (filters.q !== sent.current && filters.q !== normalizeQuery(value)) setValue(filters.q);
  }

  const apply = (raw: string, mode: "push" | "replace") => {
    window.clearTimeout(timer.current);
    const current = latest.current;
    const q = normalizeQuery(raw);
    if (q === current.q) return;
    sent.current = q;
    const href = catalogueHref({ ...current, q, page: 1 });
    if (mode === "push") router.push(href, { scroll: false });
    else router.replace(href, { scroll: false });
  };

  return (
    <form
      role="search"
      action={CATALOGUE_PATH}
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        apply(value, "push");
      }}
      className="flex w-full sm:max-w-md"
    >
      <label htmlFor={inputId} className="sr-only">
        Search startups by name or one-liner
      </label>
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          strokeWidth={1.75}
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          name="q"
          value={value}
          maxLength={SEARCH_MAX}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Search names and one-liners"
          onChange={(event) => {
            const next = event.target.value;
            setValue(next);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => apply(next, "replace"), 400);
          }}
          className={cn(
            // white/40: about 3.7:1 against the field and the page (WCAG 1.4.11 needs 3:1).
            "h-10 w-full rounded-l-md border border-white/40 bg-black/40 pl-9 pr-10 text-sm text-white placeholder:text-zinc-400 transition-colors hover:border-white/55 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:pr-12 [&::-webkit-search-cancel-button]:appearance-none",
            "focus-visible:border-amber-200/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200",
          )}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              apply("", "push");
              inputRef.current?.focus();
            }}
            className={cn(
              "absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-zinc-400 transition-colors hover:text-white [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
              CAT_FOCUS,
            )}
          >
            <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            <span className="sr-only">Clear search</span>
          </button>
        )}
      </div>
      {filters.sector && <input type="hidden" name="sector" value={filters.sector} />}
      {filters.stage && <input type="hidden" name="stage" value={filters.stage} />}
      {filters.raising && <input type="hidden" name="raising" value="1" />}
      {filters.sort !== "newest" && <input type="hidden" name="sort" value={filters.sort} />}
      <button
        type="submit"
        className={cn(
          "inline-flex h-10 shrink-0 items-center rounded-r-md border border-l-0 border-white/40 bg-white/[0.06] px-4 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/[0.1] hover:text-white [@media(pointer:coarse)]:h-11",
          CAT_FOCUS,
        )}
      >
        Search
      </button>
    </form>
  );
}
