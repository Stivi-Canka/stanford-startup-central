"use client";

import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { takeFocusIntent } from "@/components/catalogue/focus-intent";
import { buttonClass } from "@/components/paper/button";
import { INPUT } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { LABEL } from "@/components/paper/tokens";
import {
  DEFAULT_ROLE_FILTERS,
  ROLES_PATH,
  ROLE_SEARCH_MAX,
  parseRoleParams,
  rolesHref,
  type RoleBoardFilters,
} from "@/components/roles/board-params";
import { normalizeQuery } from "@/lib/catalogue";
import { ROLE_AREAS, ROLE_COMMITMENTS, ROLE_LOCATIONS, ROLE_TYPES } from "@/lib/roles";
import { cn } from "@/lib/utils";

// The board's filter bar: a title search and four selects (type, area,
// location, commitment). Without JavaScript it's a plain GET form with a
// Search button. With it, a select applies as soon as it changes and the
// search on Enter, keeping URLs short (rolesHref) and shareable.

type SelectKey = "type" | "area" | "location" | "commitment";

type Option = { value: string; label: string };

// A native select can't truncate with an ellipsis, so long labels were cut
// mid-word in the narrow columns. The filter shows these short forms; cards and
// the dossier keep the full labels from lib/roles.ts (roles open to any
// location read "Any location" in both). "On-site (Bay Area)" clips at 390px.
const SHORT_LABELS: Partial<Record<SelectKey, Record<string, string>>> = {
  type: { founding_team: "Founding team", part_time: "Part-time", full_time: "Full-time" },
  area: { product_management: "Product", business_development: "Business dev." },
  location: { onsite_bay_area: "On-site" },
  commitment: { part_time: "Part-time", few_hours: "Few hours" },
};

const shorten = (key: SelectKey, options: readonly Option[]): readonly Option[] =>
  options.map((option) => ({ ...option, label: SHORT_LABELS[key]?.[option.value] ?? option.label }));

const SELECTS: readonly { key: SelectKey; label: string; options: readonly Option[] }[] = [
  { key: "type", label: "Type", options: shorten("type", ROLE_TYPES) },
  { key: "area", label: "Area", options: shorten("area", ROLE_AREAS) },
  { key: "location", label: "Location", options: shorten("location", ROLE_LOCATIONS) },
  { key: "commitment", label: "Commitment", options: shorten("commitment", ROLE_COMMITMENTS) },
];

/** The filters for the current URL. Reads search params, so render inside <Suspense>. */
export function RoleFilters() {
  const filters = parseRoleParams(Object.fromEntries(useSearchParams()));
  return <FilterForm filters={filters} />;
}

/** The same bar with nothing selected: the static fallback while the URL is read. */
export function RoleFiltersFallback() {
  return <FilterForm filters={DEFAULT_ROLE_FILTERS} />;
}

function FilterForm({ filters }: { filters: RoleBoardFilters }) {
  const router = useRouter();
  const href = rolesHref(filters);
  const [shownHref, setShownHref] = useState(href);
  const [chosen, setChosen] = useState(filters);
  const [q, setQ] = useState(filters.q);
  const input = useRef<HTMLInputElement>(null);

  // A new URL (back/forward, Clear filters): show what's applied. The fields stay mounted, so they keep focus.
  if (href !== shownHref) {
    setShownHref(href);
    setChosen(filters);
    setQ(filters.q);
  }

  // Clear filters goes away once followed, and hands its focus to the search.
  useEffect(() => {
    if (takeFocusIntent(href, "search")) input.current?.focus();
  }, [href]);

  const go = (next: Partial<RoleBoardFilters>) => {
    const wanted = { ...chosen, q: normalizeQuery(q), ...next };
    setChosen(wanted);
    router.push(rolesHref(wanted), { scroll: false });
  };

  return (
    <form
      role="search"
      aria-label="Filter roles"
      action={ROLES_PATH}
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        go({});
      }}
      className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))_auto] lg:items-end"
    >
      <div className="col-span-2 sm:col-span-4 lg:col-span-1">
        <label htmlFor="roles-search" className={cn(LABEL, "mb-1.5 block")}>
          Search
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            strokeWidth={1.5}
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
          />
          <input
            ref={input}
            id="roles-search"
            type="search"
            name="q"
            value={q}
            maxLength={ROLE_SEARCH_MAX}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder="Role title"
            onChange={(event) => setQ(event.target.value)}
            className={cn(INPUT, "pl-9 [&::-webkit-search-cancel-button]:appearance-none", q && "pr-11")}
          />
          {/* Replaces the browser's own clear button (off-palette blue): clears, doesn't search. Ring inset to stay inside the field. */}
          {q && (
            <button
              type="button"
              title="Clear search"
              onClick={() => {
                setQ("");
                input.current?.focus();
              }}
              className={buttonClass({
                variant: "quiet",
                size: "icon-sm",
                className: "absolute right-0.5 top-1/2 -translate-y-1/2 focus-visible:-outline-offset-2",
              })}
            >
              <X aria-hidden="true" strokeWidth={1.5} />
              <span className="sr-only">Clear search</span>
            </button>
          )}
        </div>
      </div>
      {SELECTS.map((select) => (
        <Select
          key={select.key}
          id={`roles-${select.key}`}
          name={select.key}
          label={select.label}
          value={chosen[select.key] ?? ""}
          onChange={(event) => go({ [select.key]: event.target.value || null })}
          // An applied filter gets the ink edge, as in the catalogue.
          selectClassName={chosen[select.key] ? "border-ink hover:border-ink" : undefined}
          className="min-w-0"
        >
          <option value="">Any</option>
          {select.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ))}
      {/* The form's submit: applies every field without JavaScript (with it, selects apply on change). */}
      <button type="submit" className={buttonClass({ variant: "secondary", className: "col-span-2 sm:col-span-4 lg:col-span-1" })}>
        Search
      </button>
    </form>
  );
}
