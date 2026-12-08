import type { MetadataRoute } from "next";
import { absoluteUrl, CRAWL_DISALLOW } from "@/lib/seo";

// robots.txt: crawl everything public (the landing page, the catalogue, each
// listed startup's dossier, the privacy page), skip the dashboards and the
// auth pages, and find the startups through the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: CRAWL_DISALLOW },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
