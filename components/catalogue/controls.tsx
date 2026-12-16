"use client";

import { Check, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATALOGUE_SEARCH_ID, focusCatalogueSearch, takeFocusIntent } from "@/components/catalogue/focus-intent";
import { buttonClass } from "@/components/paper/button";
import { INPUT } from "@/components/paper/field";
import { Menu, MenuButton, MenuContent, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/paper/menu";
import { FOCUS } from "@/components/paper/tokens";
import {
  CATALOGUE_PATH,
  DEFAULT_FILTERS,
  SEARCH_MAX,
  SORTS,
  catalogueHref,
  normalizeQuery,
  parseCatalogueSearch,
  type CatalogueFilters,
} from "@/lib/catalogue";
import { SECTORS, STAGES, sectorLabel, stageLabel, type Sector, type Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The catalogue's one quiet filter row (DESIGN.md §6): search-as-you-type
// ("/" focuses it), Sector and Stage menus, the gold Raising toggle, the ink
// "Open to students" toggle, and an optional right-side action slot ("Add your
// startup") aligned on the 1200px grid. The sort sits on the results line
// (SortMenu). Every view has a shareable URL; without JavaScript the search is
// a GET form and the toggles are links.

/** The controls for the current URL. Reads search params, so render inside <Suspense>. */
export function CatalogueControls({ action }: { action?: React.ReactNode }) {
  const filters = parseCatalogueSearch(useSearchParams());
  return <ControlsLayout filters={filters} action={action} />;
}

/** The same controls with nothing selected: the static fallback while the URL is read. */
export function CatalogueControlsFallback({ action }: { action?: React.ReactNode }) {
  return <ControlsLayout filters={DEFAULT_FILTERS} action={action} />;
}

function ControlsLayout({ filters, action }: { filters: CatalogueFilters; action?: React.ReactNode }) {
  const href = catalogueHref(filters);
  // After "Clear filters", the link that had focus may be gone: continue from the search field.
  useEffect(() => {
    if (takeFocusIntent(href, "search")) focusCatalogueSearch();
  }, [href]);

  return (
    <div className="flex flex-wrap items-center gap-3 lg:flex-nowrap">
      <SearchBox filters={filters} />
      <div className="order-last grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-center gap-2 sm:flex lg:order-none lg:w-auto">
        <FilterMenu
          name="Sector"
          value={filters.sector ? sectorLabel(filters.sector) : "All"}
          options={[{ value: null, label: "All sectors" }, ...SECTORS.map((s) => ({ value: s.value as Sector, label: s.label }))]}
          current={filters.sector}
          hrefFor={(sector) => catalogueHref({ ...filters, sector, page: 1 })}
        />
        <FilterMenu
          name="Stage"
          value={filters.stage ? (stageLabel(filters.stage) ?? "Any") : "Any"}
          options={[{ value: null, label: "Any stage" }, ...STAGES.map((s) => ({ value: s.value as Stage, label: s.label }))]}
          current={filters.stage}
          hrefFor={(stage) => catalogueHref({ ...filters, stage, page: 1 })}
        />
        <RaisingLink filters={filters} />
        <StudentsLink filters={filters} />
      </div>
      {action ? <div className="flex shrink-0 items-center empty:hidden lg:ml-auto">{action}</div> : null}
    </div>
  );
}

function FilterMenu<T extends string>({
  name,
  value,
  options,
  current,
  hrefFor,
}: {
  name: string;
  value: string;
  options: { value: T | null; label: string }[];
  current: T | null;
  hrefFor: (value: T | null) => string;
}) {
  const router = useRouter();
  return (
    <Menu>
      <MenuTrigger asChild>
        <MenuButton
          name={name}
          value={value}
          compact={current ? "value" : "name"}
          className={cn("max-sm:min-w-0 max-sm:justify-between max-sm:px-2 max-sm:text-sm", current && "border-ink")}
        />
      </MenuTrigger>
      <MenuContent>
        <MenuRadioGroup
          value={current ?? ""}
          onValueChange={(next) => router.push(hrefFor((next || null) as T | null), { scroll: false })}
        >
          {options.map((option, i) => (
            <div key={option.value ?? "all"}>
              <MenuRadioItem value={option.value ?? ""}>{option.label}</MenuRadioItem>
              {i === 0 && <MenuSeparator />}
            </div>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

/** A filter toggle: outlined when off. Shared shape of Raising and Open to students. */
const TOGGLE =
  "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-control border px-2.5 text-sm leading-5 font-semibold transition-colors duration-120 ease-out sm:px-3 [@media(pointer:coarse)]:h-11";
const TOGGLE_OFF = "border-field bg-paper-sheet text-ink-2 hover:border-ink-2 hover:text-ink active:bg-paper-wash";

/** Raising: outlined when off, solid gold Raising fill when on. A link, so it works without JavaScript. */
function RaisingLink({ filters }: { filters: CatalogueFilters }) {
  const on = filters.raising;
  return (
    <Link
      href={catalogueHref({ ...filters, raising: !on, page: 1 })}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={cn(TOGGLE, on ? "border-gold bg-gold text-ink hover:border-gold-ink active:bg-gold/90" : TOGGLE_OFF, FOCUS)}
    >
      {on && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5" strokeWidth={1.5} />}
      <span className="sr-only">Only startups that are </span>
      Raising
    </Link>
  );
}

/**
 * Open to students: outlined when off, solid ink when on (gold stays
 * Raising's). "Students" on phones, where the row is tight. A link too.
 */
function StudentsLink({ filters }: { filters: CatalogueFilters }) {
  const on = filters.students;
  return (
    <Link
      href={catalogueHref({ ...filters, students: !on, page: 1 })}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={cn(TOGGLE, on ? "border-ink bg-ink text-paper-sheet hover:bg-ink-hover active:bg-ink-pressed" : TOGGLE_OFF, FOCUS)}
    >
      {on && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5" strokeWidth={1.5} />}
      <span className="sr-only">Only startups open to students</span>
      <span aria-hidden="true" className="sm:hidden">
        Students
      </span>
      <span aria-hidden="true" className="max-sm:hidden">
        Open to students
      </span>
    </Link>
  );
}

/** The sort on the results line: a quiet menu ("Sort: Newest"). Reads search params. */
export function SortMenu() {
  const filters = parseCatalogueSearch(useSearchParams());
  const router = useRouter();
  const label = SORTS.find((s) => s.value === filters.sort)?.label ?? SORTS[0].label;
  return (
    <Menu>
      <MenuTrigger asChild>
        <MenuButton quiet name="Sort" value={label} className="text-sm" compact="value" />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuRadioGroup
          value={filters.sort}
          onValueChange={(sort) => router.push(catalogueHref({ ...filters, sort: sort as CatalogueFilters["sort"], page: 1 }), { scroll: false })}
        >
          {SORTS.map((sort) => (
            <MenuRadioItem key={sort.value} value={sort.value}>
              {sort.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

/** Whether a key press is someone typing (in a field, an editable region or a menu), not a shortcut. */
function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || Boolean(target.closest("input, textarea, select, [contenteditable], [role=menu], [role=listbox]"));
}

/**
 * Search by name, one-liner and description. Without JavaScript it's a GET
 * form (the other filters ride along as hidden fields; Enter submits). With
 * it, the list updates 250ms after typing stops, replacing the history entry;
 * Esc or the clear button empties it. "/" anywhere on the page focuses it
 * (not while typing, and not while a dialog such as the dossier is open).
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.defaultPrevented) return;
      if (isTyping(event.target) || document.querySelector("dialog[open]")) return;
      const input = inputRef.current;
      if (!input) return;
      event.preventDefault();
      input.focus();
      input.select();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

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

  const clear = () => {
    setValue("");
    apply("", "push");
    inputRef.current?.focus();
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
      className="relative min-w-0 flex-1 lg:max-w-[400px]"
    >
      <label htmlFor={inputId} className="sr-only">
        Search startups
      </label>
      <Search aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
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
        aria-keyshortcuts="/"
        placeholder="Search startups"
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            clear();
          }
        }}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => apply(next, "replace"), 250);
        }}
        className={cn(INPUT, "peer pl-9 pr-11 [&::-webkit-search-cancel-button]:appearance-none")}
      />
      {/* The shortcut, on desktop while the field is empty and unfocused. */}
      {!value && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 hidden h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded-[3px] border border-rule-strong bg-paper-wash px-1 font-mono text-[11px] leading-none text-ink-3 lg:flex lg:peer-focus:hidden"
        >
          /
        </kbd>
      )}
      {value && (
        <button
          type="button"
          title="Clear search"
          onClick={clear}
          className={buttonClass({ variant: "quiet", size: "icon-sm", className: "absolute right-0.5 top-1/2 -translate-y-1/2" })}
        >
          <X aria-hidden="true" strokeWidth={1.5} />
          <span className="sr-only">Clear search</span>
        </button>
      )}
      {filters.sector && <input type="hidden" name="sector" value={filters.sector} />}
      {filters.stage && <input type="hidden" name="stage" value={filters.stage} />}
      {filters.raising && <input type="hidden" name="raising" value="1" />}
      {filters.students && <input type="hidden" name="students" value="1" />}
      {filters.sort !== DEFAULT_FILTERS.sort && <input type="hidden" name="sort" value={filters.sort} />}
    </form>
  );
}
