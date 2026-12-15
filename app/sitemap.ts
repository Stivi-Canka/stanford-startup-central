import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { absoluteUrl, PRIVACY_LAST_UPDATED } from "@/lib/seo";
import { startupHref } from "@/lib/startups";
import { createPublicClient } from "@/lib/supabase/public";

// sitemap.xml: the public pages (the open roles board too) and every listed startup's dossier. Unlisted
// startups never appear (they're filtered here, and RLS hides them from anon).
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
  return rows.slice(0, MAX_URLS - 4);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  // Founder edits call updateTag("startups") (lib/public-data.ts), so a new or
  // unlisted startup reaches the sitemap at once instead of within the hour.
  cacheTag("startups");

  const home = { url: absoluteUrl("/") };
  const privacy = { url: absoluteUrl("/privacy"), lastModified: PRIVACY_LAST_UPDATED };

  try {
    const startups = await listedStartups();
    // The catalogue changes whenever a listed startup does.
    const newest = startups.reduce<string | undefined>(
      (max, s) => (!max || Date.parse(s.updated_at) > Date.parse(max) ? s.updated_at : max),
      undefined,
    );
    cacheLife("hours");
    return [
      home,
      { url: absoluteUrl("/startups"), ...(newest ? { lastModified: newest } : {}) },
      { url: absoluteUrl("/roles") },
      privacy,
      ...startups.map((s) => ({ url: absoluteUrl(startupHref(s.slug)), lastModified: s.updated_at })),
    ];
  } catch (error) {
    console.error("Sitemap: loading listed startups failed:", error instanceof Error ? error.message : error);
    cacheLife("minutes");
    return [home, { url: absoluteUrl("/startups") }, { url: absoluteUrl("/roles") }, privacy];
  }
}
