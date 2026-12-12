// Helpers for search and sharing: the site's Open Graph image (app/opengraph-image.tsx,
// reused by app/twitter-image.tsx), absolute URLs for the sitemap and robots.txt,
// and the paths crawlers should skip.

import { SITE_NAME, siteUrl } from "@/lib/site";

/** The size of the site's share image (Open Graph and Twitter). */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

/** Alt text for the share image: what it shows, not a slogan. */
export const OG_IMAGE_ALT = `${SITE_NAME}: a row of folders drawn in dots against a gold horizon at night.`;

/**
 * The site's share image, for a page that sets its own `openGraph` metadata.
 * Next.js replaces the whole `openGraph` object of a parent segment, so a page
 * that sets `openGraph` without `images` loses the root image; spread this in:
 * `openGraph: { title, description, images: [SITE_OG_IMAGE] }`.
 * Not on dossiers: any `openGraph.images` would override their own
 * file-based image (app/startups/[slug]/opengraph-image.tsx).
 */
export const SITE_OG_IMAGE = { url: "/opengraph-image", ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT };

/** An absolute URL on this site for a same-site path ("/startups" -> "https://.../startups"). */
export function absoluteUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? `${siteUrl()}/` : `${siteUrl()}${clean}`;
}

/**
 * Paths crawlers should skip: the signed-in dashboards and the auth pages
 * (forms and one-time email links, nothing worth indexing).
 */
export const CRAWL_DISALLOW = ["/dashboard", "/auth"];

/** When /privacy last changed (ISO date): shown on the page and used as its sitemap lastModified. */
export const PRIVACY_LAST_UPDATED = "2026-12-12";
