// Site-wide names, copy and URLs, shared by metadata, the header, the About
// panel, the OG image and the sitemap.

export const SITE_NAME = "Stanford Startup Central";

/** The one-line description used in metadata and the About panel. */
export const SITE_DESCRIPTION =
  "Follow what Stanford founders are building. Founders share progress updates; investors and anyone curious follow along.";

/** The hero's tagline. */
export const SITE_TAGLINE = "Follow what Stanford founders are building, update by update.";

export const STUDENT_LED = "A student-led project of Stanford Founders Club.";
export const DISCLAIMER = "A student-led project of Stanford Founders Club. Not an official Stanford University website.";

/**
 * The site's absolute origin, without a trailing slash: the production domain
 * on Vercel production builds, the deployment's own URL on previews, else
 * localhost. Used for metadataBase, the sitemap and robots.txt.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
