import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { EVENT_COLUMNS, eventEndMs } from "@/lib/events";
import { EVENTS_TAG } from "@/lib/events-cache";
import { isUuid } from "@/lib/startups";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

// Cached public reads of published events (/events, /events/<id>, the
// sitemap). They run as anon (no cookies; RLS shows only published events)
// inside "use cache", tagged EVENTS_TAG so admin writes, which call
// invalidateEvents(), show on the next request. Never selects created_by.
//
// Nothing here reads the clock: an entry is reused across requests, so the
// split into upcoming and past happens in the page (splitEvents), after io().

/** A published event as everyone may see it (every column but created_by). */
export type PublicEvent = Omit<Tables<"events">, "created_by">;

/** Most published events one read returns (newest first). */
export const EVENTS_LIMIT = 200;
/** Most past events /events lists. */
export const PAST_EVENTS_MAX = 30;

export type EventsResult = { ok: true; events: PublicEvent[] } | { ok: false };

/** Published events, newest start first, at most EVENTS_LIMIT. */
export async function getPublishedEvents(): Promise<EventsResult> {
  "use cache";
  cacheTag(EVENTS_TAG);
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("published", true)
    .order("starts_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(EVENTS_LIMIT);
  if (error) {
    console.error("Loading events failed:", error.code, error.message);
    cacheLife("seconds");
    return { ok: false };
  }
  cacheLife("hours");
  return { ok: true, events: data };
}

export type EventResult = { kind: "ok"; event: PublicEvent } | { kind: "not_found" } | { kind: "error" };

/** One published event by id. Anything that isn't a uuid is not found. */
export async function getPublishedEvent(id: string): Promise<EventResult> {
  "use cache";
  cacheTag(EVENTS_TAG);
  if (!isUuid(id)) {
    cacheLife("hours");
    return { kind: "not_found" };
  }
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("id", id.toLowerCase())
    .eq("published", true)
    .maybeSingle();
  if (error) {
    console.error("Loading an event failed:", error.code, error.message);
    cacheLife("seconds");
    return { kind: "error" };
  }
  cacheLife("hours");
  return data ? { kind: "ok", event: data } : { kind: "not_found" };
}

/**
 * Upcoming events (not yet over: eventEndMs, their end time or
 * EVENT_DEFAULT_HOURS after they start, is at or after `nowMs`; soonest first) and past ones (newest first, at most PAST_EVENTS_MAX). Pure:
 * the caller reads the clock after io().
 */
export function splitEvents(events: readonly PublicEvent[], nowMs: number) {
  const upcoming: PublicEvent[] = [];
  const past: PublicEvent[] = [];
  for (const e of events) {
    const end = eventEndMs(e);
    (Number.isFinite(end) && end >= nowMs ? upcoming : past).push(e);
  }
  upcoming.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  past.sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  return { upcoming, past: past.slice(0, PAST_EVENTS_MAX) };
}
