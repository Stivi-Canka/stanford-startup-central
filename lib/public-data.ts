import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { DOSSIER_UPDATES_LIMIT, type DossierStartup } from "@/components/paper/dossier";
import { fetchCatalogue, type CatalogueFilters, type CatalogueResult } from "@/lib/catalogue";
import {
  STARTUP_FOLDER_COLUMNS,
  STARTUP_PUBLIC_COLUMNS,
  isSector,
  isSlug,
  parseFounders,
  type FolderStartup,
} from "@/lib/startups";
import type { Database } from "@/lib/supabase/database.types";
import { ROLE_COLUMNS, ROLES_PER_STARTUP_MAX } from "@/lib/roles";
import { createPublicClient } from "@/lib/supabase/public";
import { UPDATE_PUBLIC_COLUMNS, type PublicUpdate } from "@/lib/updates";

// Cached reads of what everyone may see: the catalogue, its stats, listed
// dossiers, related startups and the share images. Each runs as anon (no
// cookies, RLS applies) inside "use cache", so pages reuse one result across
// visitors instead of querying Supabase on every request.
//
// Freshness: every entry carries PUBLIC_STARTUPS_TAG (dossiers and share
// images also startupTag(slug)), and the founder's Server Actions call
// invalidatePublicStartups() after any write, so an edit or a new update shows
// at once for the founder and on the next request for everyone else. Lifetimes
// ("hours") only bound how stale a change made outside the app can get.
// Failures are cached for "seconds" (a dynamic hole, retried within a minute).
//
// Nothing here may read cookies, headers or the session: an owner's unlisted
// startup is read outside the cache (app/startups/_lib/dossier.ts).

/** Every cached public read of startups or their updates. */
export const PUBLIC_STARTUPS_TAG = "startups";
/** One startup's dossier and share image. Slugs never change, so neither does the tag. */
export const startupTag = (slug: string) => `startup:${slug}`;

/**
 * Expire the cached public reads after a founder's write, so the next render
 * reads fresh data (read-your-own-writes). Server Actions only (updateTag).
 */
export function invalidatePublicStartups(slug?: string | null) {
  updateTag(PUBLIC_STARTUPS_TAG);
  if (slug && isSlug(slug)) updateTag(startupTag(slug));
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

/** fetchCatalogue as anon, cached per filter set. */
export async function getCatalogue(filters: CatalogueFilters): Promise<CatalogueResult> {
  "use cache";
  cacheTag(PUBLIC_STARTUPS_TAG);
  const result = await fetchCatalogue(await createPublicClient(), filters);
  if (result.ok) cacheLife("hours");
  else cacheLife("seconds");
  return result;
}

export type CatalogueStatsData = { startups: number; raising: number; updates: number };

const DAY_MS = 86_400_000;

/**
 * Listed startups, how many are raising, and updates posted in the last 30
 * days (of visible startups: RLS hides updates of unlisted ones from anon).
 * The clock is read inside the cache, so the window is as of the entry's
 * creation. null when a count fails.
 */
export async function getCatalogueStats(): Promise<CatalogueStatsData | null> {
  "use cache";
  cacheTag(PUBLIC_STARTUPS_TAG);
  const supabase = await createPublicClient();
  const since = new Date(Date.now() - 30 * DAY_MS).toISOString();
  const listed = () => supabase.from("startups").select("id", { count: "exact", head: true }).eq("listed", true);
  const [startups, raising, updates] = await Promise.all([
    listed(),
    listed().eq("raising", true),
    supabase.from("startup_updates").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  for (const r of [startups, raising, updates]) {
    if (r.error || r.count === null) {
      if (r.error) console.error("Loading catalogue stats failed:", r.error.code, r.error.message);
      cacheLife("seconds");
      return null;
    }
  }
  cacheLife("hours");
  return { startups: startups.count ?? 0, raising: raising.count ?? 0, updates: updates.count ?? 0 };
}

// ---------------------------------------------------------------------------
// Dossiers
// ---------------------------------------------------------------------------

export type DossierRead =
  | { kind: "found"; startup: DossierStartup; updates: PublicUpdate[] }
  | { kind: "missing" }
  | { kind: "error" };

const DOSSIER_SELECT =
  `${STARTUP_PUBLIC_COLUMNS}, startup_updates(${UPDATE_PUBLIC_COLUMNS}), startup_verifications(owner_verified), startup_roles(${ROLE_COLUMNS})` as const;

/**
 * One startup by slug with its newest updates and its open roles (newest
 * first): a listed one (`teamStartupId` null), or the viewer's own team's
 * startup, listed or not (pass the session client and the team's startup id;
 * RLS enforces the same). Public columns only: never created_by or author_id.
 */
export async function readDossier(
  supabase: SupabaseClient<Database>,
  slug: string,
  teamStartupId: string | null,
): Promise<DossierRead> {
  const base = supabase
    .from("startups")
    .select(DOSSIER_SELECT)
    .eq("slug", slug)
    // Open roles only, even for the team (who may also read their closed ones).
    .eq("startup_roles.is_open", true);
  const scoped = teamStartupId ? base.eq("id", teamStartupId) : base.eq("listed", true);
  const { data, error } = await scoped
    .order("created_at", { referencedTable: "startup_updates", ascending: false })
    .order("id", { referencedTable: "startup_updates", ascending: false })
    .limit(DOSSIER_UPDATES_LIMIT, { referencedTable: "startup_updates" })
    .order("created_at", { referencedTable: "startup_roles", ascending: false })
    .order("id", { referencedTable: "startup_roles", ascending: false })
    .limit(ROLES_PER_STARTUP_MAX, { referencedTable: "startup_roles" })
    .maybeSingle();
  if (error) {
    console.error("Loading a dossier failed:", error.code, error.message);
    return { kind: "error" };
  }
  if (!data) return { kind: "missing" };
  const { startup_updates: updates, startup_verifications: verification, startup_roles: roles, founders, ...rest } = data;
  const ownerVerified = Array.isArray(verification)
    ? Boolean(verification[0]?.owner_verified)
    : Boolean(verification?.owner_verified);
  // The team's accounts (names, roles, verification; never ids or emails to outsiders).
  // On the team's own read (session client), also whether moderators hid it:
  // moderation_hidden isn't granted to anon, so the public select never names it.
  const [{ data: teamRows, error: teamError }, moderation] = await Promise.all([
    supabase.rpc("startup_team", { target_startup_id: rest.id }),
    teamStartupId
      ? supabase.from("startups").select("moderation_hidden").eq("id", rest.id).maybeSingle()
      : Promise.resolve(null),
  ]);
  if (teamError) console.error("Loading a startup's team failed:", teamError.code, teamError.message);
  if (moderation?.error) console.error("Loading a startup's moderation state failed:", moderation.error.code, moderation.error.message);
  const moderationHidden = Boolean(moderation?.data?.moderation_hidden);
  const team = (teamRows ?? []).map((m) => ({
    name: m.display_name?.trim() || null,
    role: m.role === "owner" ? ("owner" as const) : ("editor" as const),
    verified: Boolean(m.stanford_verified),
  }));
  return {
    kind: "found",
    startup: { ...rest, founders: parseFounders(founders), ownerVerified, team, roles: roles ?? [], moderationHidden },
    updates,
  };
}

/**
 * A listed startup's dossier, cached per slug. "missing" (unknown, or not
 * listed) is cached briefly; listing a startup invalidates it anyway.
 * Validate the slug (isSlug) before calling.
 */
export async function getListedDossier(slug: string): Promise<DossierRead> {
  "use cache";
  cacheTag(PUBLIC_STARTUPS_TAG, startupTag(slug));
  const result = await readDossier(await createPublicClient(), slug, null);
  if (result.kind === "found") cacheLife("hours");
  else if (result.kind === "missing") cacheLife("minutes");
  else cacheLife("seconds");
  return result;
}

const RELATED_LIMIT = 3;

/**
 * Up to three other listed startups for the bottom of a dossier: those
 * sharing a sector first (most recently active), topped up with the most
 * recently active of the rest. Never `slug` itself. Empty on failure.
 */
export async function getRelatedStartups(slug: string, sectors: readonly string[]): Promise<FolderStartup[]> {
  "use cache";
  cacheTag(PUBLIC_STARTUPS_TAG);
  const supabase = await createPublicClient();
  const listedOthers = () =>
    supabase
      .from("startups")
      .select(STARTUP_FOLDER_COLUMNS)
      .eq("listed", true)
      .neq("slug", slug)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false });

  const related: FolderStartup[] = [];
  const known = sectors.filter(isSector);
  if (known.length > 0) {
    const { data, error } = await listedOthers().overlaps("sectors", known).limit(RELATED_LIMIT);
    if (error) {
      console.error("Loading related startups failed:", error.code, error.message);
      cacheLife("seconds");
      return [];
    }
    related.push(...data);
  }
  if (related.length < RELATED_LIMIT) {
    // Ask for enough to skip the ones already chosen.
    const { data, error } = await listedOthers().limit(RELATED_LIMIT * 2);
    if (error) {
      console.error("Loading recent startups failed:", error.code, error.message);
      cacheLife("seconds");
      return related;
    }
    const chosen = new Set(related.map((s) => s.id));
    related.push(...data.filter((s) => !chosen.has(s.id)).slice(0, RELATED_LIMIT - related.length));
  }
  cacheLife("hours");
  return related;
}
