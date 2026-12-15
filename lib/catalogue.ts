// The catalogue (/startups): its URL parameters, links that keep them, and the
// one query that lists startups. Everything a visitor can put in the URL is
// parsed here, on the server, before it reaches the database:
//   ?q=      search in names, one-liners and descriptions (trimmed, at most SEARCH_MAX characters)
//   ?sector= one of SECTORS        ?stage= one of STAGES
//   ?raising=1                     only startups that are raising
//   ?students=1                    only startups open to students (open roles, or looking_for has "students")
//   ?sort=newest                   newly added first (default: recent activity, updated_at)
//                                  (?sort=updated, from older links, is the default)
//   ?page=N                        show N pages of CATALOGUE_PAGE_SIZE (works without JS)
// Unknown values are ignored, never echoed into a query.
//
// No server-only imports: the search box (a client component) uses
// catalogueHref and normalizeQuery too.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import {
  STARTUP_FOLDER_COLUMNS,
  isSector,
  isStage,
  type FolderStartup,
  type Sector,
  type Stage,
} from "@/lib/startups";

export const CATALOGUE_PATH = "/startups";
export const CATALOGUE_PAGE_SIZE = 24;
/** "Show more" stops here (CATALOGUE_MAX_PAGE * CATALOGUE_PAGE_SIZE startups). */
export const CATALOGUE_MAX_PAGE = 20;
/** Longest search the catalogue accepts, in characters. */
export const SEARCH_MAX = 80;
/** At most this many words of a search are matched (each must appear). */
const SEARCH_MAX_TERMS = 6;

/** The first is the default (left out of URLs). Recent activity follows updated_at, which posting an update touches. */
export const SORTS = [
  { value: "recent", label: "Recent activity" },
  { value: "newest", label: "Newly added" },
] as const;
export type CatalogueSort = (typeof SORTS)[number]["value"];
const DEFAULT_SORT: CatalogueSort = "recent";

/** A ?sort= value as a sort: "newest", else the default ("updated" and "recent" included). */
const parseSort = (value: string | undefined): CatalogueSort => (value === "newest" ? "newest" : DEFAULT_SORT);

export type CatalogueFilters = {
  /** The search as typed, trimmed and capped ("" for none). Shown back in the search box. */
  q: string;
  sector: Sector | null;
  stage: Stage | null;
  raising: boolean;
  /** Only startups open to students: hiring (open roles) or looking for students. */
  students: boolean;
  sort: CatalogueSort;
  /** 1-based; the grid shows page * CATALOGUE_PAGE_SIZE startups. */
  page: number;
};

export const DEFAULT_FILTERS: CatalogueFilters = {
  q: "",
  sector: null,
  stage: null,
  raising: false,
  students: false,
  sort: DEFAULT_SORT,
  page: 1,
};

export type CatalogueSearchParams = Record<string, string | string[] | undefined>;

/** The first value of a search param (?a=1&a=2 gives "1"). */
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** A search as the catalogue keeps it: whitespace collapsed, trimmed, at most SEARCH_MAX characters. */
export function normalizeQuery(value: string): string {
  // Count code points, not UTF-16 units, so an emoji isn't cut in half.
  return [...value.replace(/\s+/g, " ").trim()].slice(0, SEARCH_MAX).join("").trim();
}

/** Every catalogue param, validated. Anything unknown or malformed falls back to the default. */
export function parseCatalogueParams(params: CatalogueSearchParams): CatalogueFilters {
  const q = normalizeQuery(first(params.q) ?? "");
  const sector = first(params.sector);
  const stage = first(params.stage);
  const page = Number(first(params.page));
  return {
    q,
    sector: isSector(sector) ? sector : null,
    stage: isStage(stage) ? stage : null,
    raising: first(params.raising) === "1",
    students: first(params.students) === "1",
    sort: parseSort(first(params.sort)),
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, CATALOGUE_MAX_PAGE) : 1,
  };
}

/**
 * The same as parseCatalogueParams, for URLSearchParams in the browser
 * (useSearchParams). Takes the first value of each key, like the server.
 */
export function parseCatalogueSearch(search: { get(name: string): string | null }): CatalogueFilters {
  const value = (name: string) => search.get(name) ?? undefined;
  return parseCatalogueParams({
    q: value("q"),
    sector: value("sector"),
    stage: value("stage"),
    raising: value("raising"),
    students: value("students"),
    sort: value("sort"),
    page: value("page"),
  });
}

/** Whether anything narrows the list (search, sector, stage, raising or students; not sort or page). */
export function hasActiveFilters(f: CatalogueFilters): boolean {
  return Boolean(f.q || f.sector || f.stage || f.raising || f.students);
}

/**
 * A link to the catalogue with `filters`, leaving out defaults so URLs stay
 * short and shareable. Changing any filter should reset `page` to 1: pass
 * `{ ...filters, sector, page: 1 }`.
 */
export function catalogueHref(filters: Partial<CatalogueFilters>): string {
  const f = { ...DEFAULT_FILTERS, ...filters };
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.sector) params.set("sector", f.sector);
  if (f.stage) params.set("stage", f.stage);
  if (f.raising) params.set("raising", "1");
  if (f.students) params.set("students", "1");
  if (f.sort !== DEFAULT_SORT) params.set("sort", f.sort);
  if (f.page > 1) params.set("page", String(f.page));
  const query = params.toString();
  return query ? `${CATALOGUE_PATH}?${query}` : CATALOGUE_PATH;
}

/**
 * The words of a search, made safe to put inside a PostgREST filter string.
 *
 * PostgREST parses `or=(name.ilike.<value>,one_liner.ilike.<value>,...)` itself,
 * so characters with meaning in that syntax could change the filter: commas
 * and parentheses (separate and group conditions), double quotes and
 * backslashes (quoting), and `*` and `%` (wildcards; PostgREST turns `*` into
 * `%`), plus `_` (LIKE's single-character wildcard) and `:` and `.` (operator
 * syntax). Instead of escaping them, keep an allowlist: letters (with their
 * combining marks), digits, and
 * `-`, `&`, `'`, `+`, `#`, `@`, `/` and `.`; everything else becomes a space and
 * splits words. Each word is also double-quoted in the filter (see
 * fetchCatalogue), which PostgREST documents for values with reserved
 * characters, so the `.` that's left can't be read as syntax either.
 */
export function searchTerms(q: string): string[] {
  const cleaned = q.normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}\-&'+#@/.]+/gu, " ");
  const words = cleaned
    .split(" ")
    // A lone separator ("-", ".") would match almost everything; drop it.
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  return [...new Set(words.map((word) => word.toLowerCase()))].slice(0, SEARCH_MAX_TERMS);
}

export type CatalogueResult =
  | { ok: true; startups: FolderStartup[]; total: number | null; limit: number }
  | { ok: false };

/**
 * Listed startups matching `filters`, the first `page * CATALOGUE_PAGE_SIZE`
 * in the chosen order, with the exact total. Pages read it through the cached
 * getCatalogue (lib/public-data.ts). Pass the public (anon) client:
 * RLS already hides unlisted startups from it, and the query filters on
 * `listed` too, so an owner's unlisted startup never shows here either.
 * Selects only STARTUP_FOLDER_COLUMNS (never created_by).
 */
export async function fetchCatalogue(
  supabase: SupabaseClient<Database>,
  filters: CatalogueFilters,
): Promise<CatalogueResult> {
  const limit = filters.page * CATALOGUE_PAGE_SIZE;
  let query = supabase
    .from("startups")
    .select(STARTUP_FOLDER_COLUMNS, { count: "exact" })
    .eq("listed", true);

  // Typed filters: supabase-js sends these as separate, encoded parameters.
  if (filters.sector) query = query.contains("sectors", [filters.sector]);
  if (filters.stage) query = query.eq("stage", filters.stage);
  if (filters.raising) query = query.eq("raising", true);
  // Open to students: a startup with open roles (hiring, kept in sync by the
  // database) or one looking for students. A fixed filter string, no user input.
  if (filters.students) query = query.or("hiring.eq.true,looking_for.cs.{students}");

  // Search: each word must appear in the name, the one-liner or the description. Each .or() is
  // its own parameter, and PostgREST ANDs them. The words come from
  // searchTerms(), so they hold no PostgREST syntax; quoting them is a second guard.
  // (Checked against this project's PostgREST: repeated `or` parameters are
  // ANDed, and a double-quoted value keeps its `%` wildcards.)
  for (const term of searchTerms(filters.q)) {
    const pattern = `"%${term}%"`;
    query = query.or(`name.ilike.${pattern},one_liner.ilike.${pattern},description.ilike.${pattern}`);
  }

  // A tiebreak on id keeps the order stable, so "Show more" never repeats or skips one.
  const column = filters.sort === "newest" ? "created_at" : "updated_at";
  const { data, error, count } = await query
    .order(column, { ascending: false })
    .order("id", { ascending: false })
    .range(0, limit - 1);

  if (error) {
    console.error("Loading the catalogue failed:", error.code, error.message);
    return { ok: false };
  }
  return { ok: true, startups: data, total: count, limit };
}
