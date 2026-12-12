// Structured data (schema.org JSON-LD) for search engines: WebSite on the
// homepage, CollectionPage with an ItemList on the catalogue, Organization and
// BreadcrumbList on each listed dossier. Only public fields, only absolute
// same-site or http(s) URLs.
//
// It's rendered with <JsonLd> in a <script type="application/ld+json">. The
// data includes text founders typed, so serializeJsonLd escapes everything
// that could end the script element or confuse a parser: <, > and & as \u
// escapes (no "</script>" or "<!--" survives), and U+2028/U+2029, which are
// line terminators in older JavaScript parsers. JSON.parse reads them back
// unchanged.

import { createElement } from "react";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { logoUrl } from "@/lib/logos";
import { absoluteUrl } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { isWebUrl, startupHref } from "@/lib/startups";

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue | undefined };
export type JsonLdObject = { [key: string]: JsonValue | undefined };

const UNSAFE = /[<>&\u2028\u2029]/g;
const ESCAPES: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/** JSON for inside a <script> element: plain JSON.stringify, with the unsafe characters escaped. */
export function serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string {
  return JSON.stringify(data).replace(UNSAFE, (c) => ESCAPES[c]);
}

/** One JSON-LD block. Server-rendered; the content is serialized by serializeJsonLd, never raw user text. */
export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  // The one sanctioned use of dangerouslySetInnerHTML for data: React would
  // escape text children into &lt; entities, which JSON parsers don't decode.
  return createElement("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: serializeJsonLd(data) },
  });
}

/** The homepage: the site itself. */
export function websiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description: SITE_DESCRIPTION,
  };
}

/** The catalogue as shown: the page, and the startups on it in order. */
export function catalogueJsonLd(
  page: { name: string; description: string },
  startups: readonly { slug: string; name: string }[],
): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: page.name,
    description: page.description,
    url: absoluteUrl(CATALOGUE_PATH),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: startups.length,
      itemListElement: startups.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(startupHref(s.slug)),
        name: s.name,
      })),
    },
  };
}

type OrganizationStartup = {
  slug: string;
  name: string;
  one_liner: string;
  description?: string | null;
  website: string | null;
  logo_path: string | null;
  founded_year: number | null;
  location: string | null;
  founders: readonly { name: string }[];
};

/** A listed startup: Organization plus its breadcrumb (Startups > name). */
export function startupJsonLd(startup: OrganizationStartup): JsonLdObject[] {
  const url = absoluteUrl(startupHref(startup.slug));
  const website = startup.website && isWebUrl(startup.website) ? startup.website : null;
  const logo = logoUrl(startup.logo_path);
  const organization: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${url}#organization`,
    name: startup.name,
    description: startup.description?.trim() || startup.one_liner,
    slogan: startup.one_liner,
    url,
    ...(website ? { sameAs: [website] } : {}),
    ...(logo ? { logo } : {}),
    ...(startup.founded_year ? { foundingDate: String(startup.founded_year) } : {}),
    ...(startup.location?.trim() ? { location: { "@type": "Place", name: startup.location.trim() } } : {}),
    ...(startup.founders.length > 0
      ? { founder: startup.founders.map((f) => ({ "@type": "Person", name: f.name })) }
      : {}),
  };
  const breadcrumb: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Startups", item: absoluteUrl(CATALOGUE_PATH) },
      { "@type": "ListItem", position: 2, name: startup.name, item: url },
    ],
  };
  return [organization, breadcrumb];
}
