import "server-only";

import type { Startup } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import type { PublicUpdate } from "@/lib/updates";

// Queries for an investor's follows and the updates feed built from them.
//
// Follows are private. RLS lets an account read only its own follows, and
// every query here also filters on follower_id = the viewer, so the primary
// key (follower_id, startup_id) serves it. Nothing here selects follower_id
// or author_id, and nothing returned identifies another account.
//
// These use the session client (cookies), so call them inside <Suspense>.
// Followed startups that were unlisted since are invisible to the follower
// (RLS on startups), so `startups!inner` drops those follows quietly.

/** A query that either loaded or failed (already logged on the server). */
export type Loaded<T> = { ok: true; data: T } | { ok: false };

/** A followed startup as the following list shows it. */
export type FollowedStartup = Pick<Startup, "id" | "slug" | "name" | "one_liner" | "stage" | "logo_path">;

export type FollowedEntry = { startup: FollowedStartup; followedAt: string };

/** A startup's newest update, as the following list shows it. */
export type LatestUpdate = { id: string; startupId: string; title: string; createdAt: string };

/** The startup an update belongs to, for the feed. */
export type FeedStartup = Pick<Startup, "id" | "slug" | "name" | "logo_path">;

/** One update in the feed, with its startup. */
export type FeedItem = Pick<PublicUpdate, "id" | "title" | "body" | "created_at" | "updated_at"> & { startup: FeedStartup };

export type FeedPage = {
  items: FeedItem[];
  /** The cursor for the next (older) page, or null on the last page. */
  olderBefore: string | null;
};

/** Updates per feed page. */
export const FEED_PAGE_SIZE = 20;

/** Startup ids per `.in()` filter, so the request URL stays well under the gateway's limit. */
const IDS_PER_QUERY = 100;

function chunks<T>(list: T[], size = IDS_PER_QUERY): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/**
 * A sortable number for a Postgres timestamp, to the microsecond (Date.parse
 * stops at milliseconds). Only used to merge results from several queries.
 */
function timeKey(timestamp: string): number {
  const ms = Date.parse(timestamp);
  const fraction = /\.(\d+)/.exec(timestamp)?.[1] ?? "";
  const micros = Number(fraction.padEnd(6, "0").slice(3, 6)) || 0;
  return ms * 1000 + micros;
}

/** Newest first, then by id (descending), the same order the queries use. */
function newestFirst(a: { created_at: string; id: string }, b: { created_at: string; id: string }) {
  const diff = timeKey(b.created_at) - timeKey(a.created_at);
  if (diff !== 0) return diff;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

/**
 * The startups the viewer follows and can still see, newest follow first.
 * One query.
 */
export async function listFollowedStartups(viewerId: string): Promise<Loaded<FollowedEntry[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select("created_at, startups!inner(id, slug, name, one_liner, stage, logo_path)")
    .eq("follower_id", viewerId)
    .order("created_at", { ascending: false })
    .order("startup_id", { ascending: false });
  if (error) {
    console.error("Loading follows failed:", error.code, error.message);
    return { ok: false };
  }
  return {
    ok: true,
    data: data.flatMap((row) => (row.startups ? [{ startup: row.startups, followedAt: row.created_at }] : [])),
  };
}

/**
 * The ids of the startups the viewer follows and can still see, newest follow
 * first. One query.
 */
export async function listFollowedStartupIds(viewerId: string): Promise<Loaded<string[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select("startup_id, startups!inner(id)")
    .eq("follower_id", viewerId)
    .order("created_at", { ascending: false })
    .order("startup_id", { ascending: false });
  if (error) {
    console.error("Loading follows failed:", error.code, error.message);
    return { ok: false };
  }
  return { ok: true, data: data.map((row) => row.startup_id) };
}

/**
 * Each startup's newest update (from the startup_latest_updates view), keyed
 * by startup id. Startups without updates are missing from the map. One query
 * per 100 startups.
 */
export async function listLatestUpdates(startupIds: string[]): Promise<Loaded<Map<string, LatestUpdate>>> {
  const latest = new Map<string, LatestUpdate>();
  if (startupIds.length === 0) return { ok: true, data: latest };

  const supabase = await createClient();
  const results = await Promise.all(
    chunks(startupIds).map((ids) =>
      supabase.from("startup_latest_updates").select("id, startup_id, title, created_at").in("startup_id", ids),
    ),
  );
  for (const { data, error } of results) {
    if (error) {
      console.error("Loading latest updates failed:", error.code, error.message);
      return { ok: false };
    }
    for (const row of data) {
      // The view's columns are typed nullable; real rows always have them.
      if (!row.id || !row.startup_id || !row.title || !row.created_at) continue;
      latest.set(row.startup_id, { id: row.id, startupId: row.startup_id, title: row.title, createdAt: row.created_at });
    }
  }
  return { ok: true, data: latest };
}

/**
 * Updates from the given startups, newest first: `limit` of them, older than
 * the `before` cursor when given. One query per 100 startups; with several,
 * each returns its own newest `limit + 1` and they're merged, which gives the
 * same page as a single query would.
 */
export async function listFeed(
  startupIds: string[],
  { before = null, limit = FEED_PAGE_SIZE }: { before?: string | null; limit?: number } = {},
): Promise<Loaded<FeedPage>> {
  if (startupIds.length === 0) return { ok: true, data: { items: [], olderBefore: null } };

  const supabase = await createClient();
  const results = await Promise.all(
    chunks(startupIds).map((ids) => {
      let query = supabase
        .from("startup_updates")
        .select("id, title, body, created_at, updated_at, startups(id, slug, name, logo_path)")
        .in("startup_id", ids);
      if (before) query = query.lt("created_at", before);
      return query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit + 1);
    }),
  );

  const rows: FeedItem[] = [];
  for (const { data, error } of results) {
    if (error) {
      console.error("Loading the feed failed:", error.code, error.message);
      return { ok: false };
    }
    for (const row of data) {
      if (!row.startups) continue;
      const { startups: startup, ...update } = row;
      rows.push({ ...update, startup });
    }
  }
  rows.sort(newestFirst);

  const items = rows.slice(0, limit);
  const hasOlder = rows.length > limit;
  return { ok: true, data: { items, olderBefore: hasOlder ? toCursor(items[items.length - 1].created_at) : null } };
}

// The feed's cursor (?before=) is the created_at of the last update shown,
// kept to the microsecond so nothing between pages is skipped or repeated.
// Always written in UTC with a "Z", so it needs no escaping in a URL.

const CURSOR = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d{1,6})?(Z|\+00:00| 00:00|\+00)$/;

/** A timestamp from the database as a feed cursor ("...Z"). */
export function toCursor(timestamp: string): string {
  const match = CURSOR.exec(timestamp);
  return match ? `${match[1]}${match[2] ?? ""}Z` : new Date(timestamp).toISOString();
}

/**
 * A ?before= value as a valid cursor, or null when it isn't one: a real UTC
 * date and time (to the microsecond at most). Accepts "+00:00" too, and the
 * space a "+" turns into when a URL isn't escaped.
 */
export function parseCursor(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const match = CURSOR.exec(value);
  if (!match) return null;
  const ms = Date.parse(`${match[1]}Z`);
  // Date.parse rolls invalid dates over (Feb 31 becomes Mar 3): reject those.
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 19) !== match[1]) return null;
  return `${match[1]}${match[2] ?? ""}Z`;
}
