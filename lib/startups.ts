// Rules and display helpers for startups, shared by the forms, their Server
// Actions, the cards and the detail page. Keep the rules in step with the
// check constraints on public.startups (supabase/migrations/).

import {
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  LINKEDIN_HINT,
  URL_HINT,
  founderAffiliationLabel,
  founderRoleLabel,
  httpsUrlProblem,
  isFounderAffiliation,
  isFounderRole,
  isHttpsUrl,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  type FounderAffiliation,
  type FounderRole,
} from "@/lib/profiles";
import type { Json, Tables } from "@/lib/supabase/database.types";

export {
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  LINKEDIN_HINT,
  URL_HINT,
  founderAffiliationLabel,
  founderRoleLabel,
  httpsUrlProblem,
  isFounderAffiliation,
  isFounderRole,
  isHttpsUrl,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  type FounderAffiliation,
  type FounderRole,
};

export type Startup = Tables<"startups">;

/**
 * Columns for anything that shows a startup publicly (folders, dossiers,
 * feeds). Never select created_by for public views: it's an account id.
 */
export const STARTUP_PUBLIC_COLUMNS =
  "id, slug, name, one_liner, description, website, demo_url, stage, sectors, looking_for, location, founded_year, team_size, founders, raising, hiring, logo_path, listed, created_at, updated_at";

/** What a closed folder in the catalogue shows. */
export const STARTUP_FOLDER_COLUMNS = "id, slug, name, one_liner, stage, sectors, raising, hiring, logo_path, updated_at";
/** `updated_at` is optional so drafts (the editor's live preview) can omit it; folders show "Updated <date>" when present. */
export type FolderStartup = Pick<Startup, "id" | "slug" | "name" | "one_liner" | "stage" | "sectors" | "raising" | "logo_path"> &
  Partial<Pick<Startup, "updated_at">> & {
    /** Automatically true when the startup has at least one open role. */
    hiring?: boolean;
  };

/** The public dossier page of a startup. */
export const startupHref = (slug: string) => `/startups/${slug}`;

/** Slugs as the database makes them (startups_slug_format): lower case letters and digits in hyphenated words. */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const isSlug = (value: unknown): value is string => typeof value === "string" && value.length <= 72 && SLUG.test(value);

export const NAME_MAX = 80;               // startups_name_length
export const ONE_LINER_MAX = 140;
export const DESCRIPTION_MAX_WORDS = 200; // startups_description_valid
export const DESCRIPTION_MAX_CHARS = 2000;
export const DEMO_URL_MAX = 2048;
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

/** Sectors (up to MAX_SECTORS per startup; also reused for student & investor industry lists). */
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

/** Active "Looking for connections with" values accepted by server & DB. */
export const LOOKING_FOR_OPTIONS = [
  { value: "investors", label: "Investors" },
  { value: "students", label: "Interested students" },
] as const;
export type LookingFor = (typeof LOOKING_FOR_OPTIONS)[number]["value"];

/** Full display option list for Startup Looking For ChipGroup, including disabled Soon items. */
export const LOOKING_FOR_DISPLAY_OPTIONS: readonly { value: string; label: string; soon?: boolean }[] = [
  ...LOOKING_FOR_OPTIONS,
  { value: "mentorship", label: "Mentorship", soon: true },
  { value: "corporate_partners", label: "Corporate partners", soon: true },
];

export const isStage = (value: unknown): value is Stage => STAGES.some((s) => s.value === value);
export const isSector = (value: unknown): value is Sector => SECTORS.some((s) => s.value === value);
export const isLookingFor = (value: unknown): value is LookingFor => LOOKING_FOR_OPTIONS.some((o) => o.value === value);
export const stageLabel = (value: string | null) => STAGES.find((s) => s.value === value)?.label ?? null;
export const sectorLabel = (value: string) => SECTORS.find((s) => s.value === value)?.label ?? value;
export const lookingForLabel = (value: string) => LOOKING_FOR_OPTIONS.find((o) => o.value === value)?.label ?? value;

/** Word count matching Postgres whitespace tokenization and Field's live word counter. */
export function countWords(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * A founder listed on a startup dossier: name, optional structured role,
 * Stanford affiliation, LinkedIn URL (https-only), and legacy free-text program.
 */
export type Founder = {
  name: string;
  role?: FounderRole;
  affiliation?: FounderAffiliation;
  linkedin?: string;
  /** Legacy v1 program/year text (e.g. "MBA '26"), preserved for existing records. */
  program?: string;
};

/** The founders jsonb column as a sanitized list, dropping malformed fields/entries. */
export function parseFounders(json: Json): Founder[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const name = typeof item.name === "string" ? item.name.trim() : "";
    if (!name) return [];

    const entry: Founder = { name };
    if (isFounderRole(item.role)) entry.role = item.role;
    if (isFounderAffiliation(item.affiliation)) entry.affiliation = item.affiliation;
    if (typeof item.linkedin === "string") {
      const link = item.linkedin.trim();
      if (isLinkedInUrl(link)) entry.linkedin = link;
    }
    if (typeof item.program === "string") {
      const program = item.program.trim();
      if (program) entry.program = program;
    }
    return [entry];
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether a value looks like a startup or user id (UUID), so bad URLs never reach the database. */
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

// ---------------------------------------------------------------------------
// Listing completeness (the founder dashboard's Meter and checklist)
// ---------------------------------------------------------------------------

/** A one-liner this long or longer reads as a real pitch rather than a placeholder. */
export const ONE_LINER_GOOD_LENGTH = 40;
/** An update within this many days keeps the listing current. */
export const RECENT_UPDATE_DAYS = 30;

/**
 * Where each checklist item is fixed: anchors in the founder's editor on
 * /dashboard (the editor gives these ids to its sections), or the composer.
 */
export const STARTUP_CHECKLIST_HREFS = {
  logo: "/dashboard#logo",
  description: "/dashboard#description",
  oneLiner: "/dashboard#one-liner",
  founders: "/dashboard#founders",
  link: "/dashboard#links",
  stage: "/dashboard#stage",
  update: "/dashboard/startup/updates#new-update-title",
} as const;

export type StartupCompletenessItem = { id: string; label: string; done: boolean; href: string };

export type StartupCompleteness = {
  percent: number;
  completed: number;
  total: number;
  items: StartupCompletenessItem[];
};

type CompletenessStartup = Pick<Startup, "logo_path" | "description" | "one_liner" | "founders" | "website" | "demo_url" | "stage">;

/**
 * How complete a founder's listing is, in the same shape as
 * studentCompleteness (lib/profiles.ts). `nowMs` is passed in rather than read
 * here, so server components read the clock only after io() (CLAUDE.md).
 * `latestUpdateAt` is the newest update's created_at, or null for none.
 */
export function startupCompleteness(
  startup: CompletenessStartup,
  updatesTotal: number,
  latestUpdateAt: string | null,
  nowMs: number,
): StartupCompleteness {
  const founders = parseFounders(startup.founders);
  const latest = latestUpdateAt ? Date.parse(latestUpdateAt) : Number.NaN;
  const recent = Number.isFinite(latest) && nowMs - latest <= RECENT_UPDATE_DAYS * 86_400_000;
  const h = STARTUP_CHECKLIST_HREFS;
  const items: StartupCompletenessItem[] = [
    { id: "logo", label: "Upload a logo", done: Boolean(startup.logo_path), href: h.logo },
    { id: "description", label: "Write a description", done: Boolean(startup.description?.trim()), href: h.description },
    {
      id: "one-liner",
      label: `Sharpen the one-liner (${ONE_LINER_GOOD_LENGTH}+ characters)`,
      done: charLength(startup.one_liner.trim()) >= ONE_LINER_GOOD_LENGTH,
      href: h.oneLiner,
    },
    {
      id: "founders",
      label: "List the founders with their roles",
      done: founders.length > 0 && founders.every((f) => Boolean(f.role)),
      href: h.founders,
    },
    {
      id: "link",
      label: "Add a website or demo link",
      done: Boolean(startup.website?.trim() || startup.demo_url?.trim()),
      href: h.link,
    },
    { id: "stage", label: "Set the stage", done: isStage(startup.stage), href: h.stage },
    // One update item: the first update, then keeping it fresh.
    updatesTotal === 0
      ? { id: "update", label: "Post your first update", done: false, href: h.update }
      : { id: "update", label: `Post an update in the last ${RECENT_UPDATE_DAYS} days`, done: recent, href: h.update },
  ];
  const completed = items.filter((item) => item.done).length;
  const total = items.length;
  return { percent: Math.round((completed / total) * 100), completed, total, items };
}
