"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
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

const SELECTS: readonly { key: SelectKey; label: string; options: readonly { value: string; label: string }[] }[] = [
  { key: "type", label: "Type", options: ROLE_TYPES },
  { key: "area", label: "Area", options: ROLE_AREAS },
  { key: "location", label: "Location", options: ROLE_LOCATIONS },
  { key: "commitment", label: "Commitment", options: ROLE_COMMITMENTS },
];

/** The filters for the current URL. Reads search params, so render inside <Suspense>. */
export function RoleFilters() {
  const filters = parseRoleParams(Object.fromEntries(useSearchParams()));
  // Remount on a new URL so the fields show what's applied (back/forward, Clear filters).
  return <FilterForm key={rolesHref(filters)} filters={filters} />;
}

/** The same bar with nothing selected: the static fallback while the URL is read. */
export function RoleFiltersFallback() {
  return <FilterForm filters={DEFAULT_ROLE_FILTERS} />;
}

function FilterForm({ filters }: { filters: RoleBoardFilters }) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q);

  const go = (next: Partial<RoleBoardFilters>) => {
    router.push(rolesHref({ ...filters, q: normalizeQuery(q), ...next }), { scroll: false });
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
            id="roles-search"
            type="search"
            name="q"
            value={q}
            maxLength={ROLE_SEARCH_MAX}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Role title"
            onChange={(event) => setQ(event.target.value)}
            className={cn(INPUT, "pl-9")}
          />
        </div>
      </div>
      {SELECTS.map((select) => (
        <Select
          key={select.key}
          id={`roles-${select.key}`}
          name={select.key}
          label={select.label}
          // Uncontrolled, so a choice shows at once; the form remounts with the new URL.
          defaultValue={filters[select.key] ?? ""}
          onChange={(event) => go({ [select.key]: event.target.value || null })}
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
      <button type="submit" className={buttonClass({ variant: "secondary", className: "col-span-2 sm:col-span-4 lg:col-span-1" })}>
        Search
      </button>
    </form>
  );
}
