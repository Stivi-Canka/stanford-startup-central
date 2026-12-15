import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { EVENTS_TAG } from "@/lib/events-cache";
import { absoluteUrl, PRIVACY_LAST_UPDATED } from "@/lib/seo";
import { startupHref } from "@/lib/startups";
import { createPublicClient } from "@/lib/supabase/public";

// sitemap.xml: the public pages (the open roles board and events too), every listed startup's dossier
// and every published event. Unlisted startups and unpublished events never appear (they're filtered
// here, and RLS hides them from anon).
//
// With cacheComponents, an uncached database read would render this on every
// request, so it's cached ("use cache"): prerendered at build, then refreshed
// in the background about hourly. If the read fails it still returns the
// static pages, cached for only a few minutes so the startups come back soon.

const PAGE_SIZE = 1000;      // PostgREST's usual max rows per request
const MAX_URLS = 50_000;     // the sitemap protocol's limit per file

type Row = { slug: string; updated_at: string };

async function listedStartups(): Promise<Row[]> {
  const supabase = await createPublicClient();
  const rows: Row[] = [];
  // Page through in a stable order. Advance by what came back, so a lower
  // max-rows setting on the project can't skip startups.
  while (rows.length < MAX_URLS) {
    const { data, error } = await supabase
      .from("startups")
      .select("slug, updated_at")
      .eq("listed", true)
      .order("slug")
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw new Error(`${error.code}: ${error.message}`);
    if (!data.length) break;
    rows.push(...data);
  }
  return rows.slice(0, MAX_URLS - 5 - PAGE_SIZE);
}

type EventRow = { id: string; updated_at: string };

/** Published events (newest first), or null when the read fails. */
async function publishedEvents(): Promise<EventRow[] | null> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, updated_at")
    .eq("published", true)
    .order("starts_at", { ascending: false })
    .limit(PAGE_SIZE);
  if (error) {
    console.error("Sitemap: loading published events failed:", error.code, error.message);
    return null;
  }
  return data;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  // Founder edits call updateTag("startups") (lib/public-data.ts), so a new or
  // unlisted startup reaches the sitemap at once instead of within the hour.
  cacheTag("startups");
  // Admin event edits call invalidateEvents() (lib/events-cache.ts).
  cacheTag(EVENTS_TAG);

  const home = { url: absoluteUrl("/") };
  const privacy = { url: absoluteUrl("/privacy"), lastModified: PRIVACY_LAST_UPDATED };
  const events = await publishedEvents();
  const eventPages = [
    { url: absoluteUrl("/events") },
    ...(events ?? []).map((e) => ({ url: absoluteUrl(`/events/${e.id}`), lastModified: e.updated_at })),
  ];

  try {
    const startups = await listedStartups();
    // The catalogue changes whenever a listed startup does.
    const newest = startups.reduce<string | undefined>(
      (max, s) => (!max || Date.parse(s.updated_at) > Date.parse(max) ? s.updated_at : max),
      undefined,
    );
    if (events) cacheLife("hours");
    else cacheLife("minutes");
    return [
      home,
      { url: absoluteUrl("/startups"), ...(newest ? { lastModified: newest } : {}) },
      { url: absoluteUrl("/roles") },
      ...eventPages,
      privacy,
      ...startups.map((s) => ({ url: absoluteUrl(startupHref(s.slug)), lastModified: s.updated_at })),
    ];
  } catch (error) {
    console.error("Sitemap: loading listed startups failed:", error instanceof Error ? error.message : error);
    cacheLife("minutes");
    return [home, { url: absoluteUrl("/startups") }, { url: absoluteUrl("/roles") }, ...eventPages, privacy];
  }
}
