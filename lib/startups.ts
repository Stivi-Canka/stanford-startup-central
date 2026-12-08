// Rules and display helpers for startups, shared by the forms, their Server
// Actions, the cards and the detail page. Keep the rules in step with the
// check constraints on public.startups (supabase/migrations/).

import type { Json, Tables } from "@/lib/supabase/database.types";

export type Startup = Tables<"startups">;

/**
 * Columns for anything that shows a startup publicly (folders, dossiers,
 * feeds). Never select created_by for public views: it's an account id.
 */
export const STARTUP_PUBLIC_COLUMNS =
  "id, slug, name, one_liner, website, stage, sectors, location, founded_year, team_size, founders, raising, logo_path, listed, created_at, updated_at";

/** What a closed folder in the catalogue shows. */
export const STARTUP_FOLDER_COLUMNS = "id, slug, name, one_liner, stage, sectors, raising, logo_path";
export type FolderStartup = Pick<Startup, "id" | "slug" | "name" | "one_liner" | "stage" | "sectors" | "raising" | "logo_path">;

/** The public dossier page of a startup. */
export const startupHref = (slug: string) => `/startups/${slug}`;

/** Slugs as the database makes them (startups_slug_format): lower case letters and digits in hyphenated words. */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const isSlug = (value: unknown): value is string => typeof value === "string" && value.length <= 72 && SLUG.test(value);

export const NAME_MAX = 80;               // app-only; the database just requires a name
export const ONE_LINER_MAX = 140;
export const LOCATION_MAX = 80;
export const MAX_SECTORS = 3;
export const MAX_FOUNDERS = 8;
export const FOUNDER_NAME_MAX = 80;
export const FOUNDER_PROGRAM_MAX = 80;
export const FOUNDED_YEAR_MIN = 1900;
export const TEAM_SIZE_MAX = 100000;

/** Stages, in order. Stored as the key; shown as the label. */
export const STAGES = [
  { value: "idea", label: "Idea" },
  { value: "pre_seed", label: "Pre-seed" },
  { value: "seed", label: "Seed" },
  { value: "series_a_plus", label: "Series A+" },
] as const;
export type Stage = (typeof STAGES)[number]["value"];

/** Sectors (up to MAX_SECTORS per startup). Stored as the key; shown as the label. */
export const SECTORS = [
  { value: "ai", label: "AI" },
  { value: "climate", label: "Climate" },
  { value: "health", label: "Health" },
  { value: "fintech", label: "Fintech" },
  { value: "consumer", label: "Consumer" },
  { value: "enterprise", label: "Enterprise" },
  { value: "hardware", label: "Hardware" },
  { value: "deep_tech", label: "Deep Tech" },
  { value: "education", label: "Education" },
  { value: "other", label: "Other" },
] as const;
export type Sector = (typeof SECTORS)[number]["value"];

export const isStage = (value: unknown): value is Stage => STAGES.some((s) => s.value === value);
export const isSector = (value: unknown): value is Sector => SECTORS.some((s) => s.value === value);
export const stageLabel = (value: string | null) => STAGES.find((s) => s.value === value)?.label ?? null;
export const sectorLabel = (value: string) => SECTORS.find((s) => s.value === value)?.label ?? value;

/** A founder as entered: their name, and their Stanford program and year (e.g. "MBA '26"). */
export type Founder = { name: string; program?: string };

/** The founders column as a clean list, ignoring anything malformed. */
export function parseFounders(json: Json): Founder[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const program = typeof item.program === "string" ? item.program.trim() : "";
    return name ? [program ? { name, program } : { name }] : [];
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether a value looks like a startup id (a UUID), so bad URLs never reach the database. */
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

// Same pattern as the startups_website_url check constraint.
const WEB_URL = /^https?:\/\/[^\s/?#]+\.[^\s/?#]+\S*$/i;

export function isWebUrl(value: string) {
  return WEB_URL.test(value) && URL.canParse(value);
}

/** Length as Postgres char_length() counts it (code points, not UTF-16 units). */
export function charLength(value: string) {
  return [...value].length;
}

/** A website's domain for display ("example.com"), or the URL itself if it can't be parsed. */
export function displayHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** "Dec 7, 2026" for any timestamp (UTC, so server and browser agree). */
export function formatDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** The date a startup was added, like "Dec 7, 2026" (UTC, so server and browser agree). */
export function formatAdded(createdAt: string) {
  return new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
