import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { cache } from "react";
import { DOSSIER_UPDATES_LIMIT, type DossierStartup } from "@/components/startups/dossier";
import { getViewer } from "@/lib/auth";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { STARTUP_PUBLIC_COLUMNS, isSlug, isUuid, parseFounders, startupHref } from "@/lib/startups";
import type { Database } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { UPDATE_PUBLIC_COLUMNS, type PublicUpdate } from "@/lib/updates";

// Loading one startup's dossier for /startups/[slug] and its overlay.
//
// - Listed startups are read as anon (createPublicClient, no cookies), the
//   startup and its newest updates in one query.
// - If that finds nothing, the visitor may be the owner of an unlisted one:
//   read it with their session, only where created_by is their own id (RLS
//   enforces the same). Everyone else gets a 404.
// - A UUID is a legacy /startups/<id> link: look up the slug and redirect.
//   (Slugs are never UUID-shaped; the slug trigger adds a suffix to those.)
// Only public columns are selected: never created_by or author_id.

type Client = SupabaseClient<Database>;

export type DossierResult =
  | { kind: "found"; startup: DossierStartup; updates: PublicUpdate[] }
  | { kind: "redirect"; slug: string }
  | { kind: "missing" }
  | { kind: "error" };

const DOSSIER_SELECT = `${STARTUP_PUBLIC_COLUMNS}, startup_updates(${UPDATE_PUBLIC_COLUMNS})` as const;

/** One startup by slug with its newest updates: listed ones, or `ownerId`'s own. */
async function readDossier(supabase: Client, slug: string, ownerId: string | null): Promise<DossierResult> {
  const base = supabase.from("startups").select(DOSSIER_SELECT).eq("slug", slug);
  const scoped = ownerId ? base.eq("created_by", ownerId) : base.eq("listed", true);
  const { data, error } = await scoped
    .order("created_at", { referencedTable: "startup_updates", ascending: false })
    .order("id", { referencedTable: "startup_updates", ascending: false })
    .limit(DOSSIER_UPDATES_LIMIT, { referencedTable: "startup_updates" })
    .maybeSingle();
  if (error) {
    console.error("Loading a dossier failed:", error.code, error.message);
    return { kind: "error" };
  }
  if (!data) return { kind: "missing" };
  const { startup_updates: updates, founders, ...rest } = data;
  return { kind: "found", startup: { ...rest, founders: parseFounders(founders) }, updates };
}

/** The slug for a legacy id link: a listed startup's, or the signed-in owner's own. */
async function slugForId(id: string): Promise<DossierResult> {
  const publicClient = await createPublicClient();
  const { data, error } = await publicClient.from("startups").select("slug").eq("id", id).eq("listed", true).maybeSingle();
  if (error) {
    console.error("Looking up a startup id failed:", error.code, error.message);
    return { kind: "error" };
  }
  if (data) return { kind: "redirect", slug: data.slug };

  const viewer = await getViewer();
  if (!viewer) return { kind: "missing" };
  const supabase = await createClient();
  const { data: own, error: ownError } = await supabase
    .from("startups")
    .select("slug")
    .eq("id", id)
    .eq("created_by", viewer.id)
    .maybeSingle();
  if (ownError) console.error("Looking up an own startup id failed:", ownError.code, ownError.message);
  return own ? { kind: "redirect", slug: own.slug } : { kind: "missing" };
}

/**
 * The dossier for a /startups/<param> URL. Reads the session only when the
 * public read finds nothing, so call it inside <Suspense> (or in
 * generateMetadata). React's cache() shares one lookup per request between
 * the metadata and the page.
 */
export const loadDossier = cache(async (param: string): Promise<DossierResult> => {
  if (isUuid(param)) return slugForId(param.toLowerCase());
  if (!isSlug(param)) return { kind: "missing" };

  const listed = await readDossier(await createPublicClient(), param, null);
  if (listed.kind !== "missing") return listed;

  const viewer = await getViewer();
  if (!viewer) return listed;
  return readDossier(await createClient(), param, viewer.id);
});

/**
 * Metadata for a dossier URL: the startup's name and one-liner, its canonical
 * URL and Open Graph text (with the site's share image, which a page's own
 * openGraph would otherwise drop). Unlisted dossiers and misses aren't indexed.
 * Legacy id links redirect from here too.
 */
export async function dossierMetadata(param: string): Promise<Metadata> {
  const result = await loadDossier(param);
  if (result.kind === "redirect") permanentRedirect(startupHref(result.slug));
  if (result.kind === "missing") return { title: "Startup not found", robots: { index: false, follow: false } };
  if (result.kind === "error") return { title: "Startup", robots: { index: false } };

  const { startup } = result;
  const path = startupHref(startup.slug);
  return {
    title: startup.name,
    description: startup.one_liner,
    alternates: { canonical: path },
    robots: startup.listed ? undefined : { index: false, follow: false },
    openGraph: {
      title: startup.name,
      description: startup.one_liner,
      url: path,
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      images: [SITE_OG_IMAGE],
    },
  };
}
