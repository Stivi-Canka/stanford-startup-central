import "server-only";

import { cache } from "react";
import { getOwnStartupId } from "@/lib/auth";
import { STARTUP_PUBLIC_COLUMNS, type Startup } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import type { PublicUpdate } from "@/lib/updates";

// Server-side reads for the founder dashboard. They read the session cookie,
// so call them inside a <Suspense> boundary. Every query is scoped to the
// startup of the viewer's team (public.startup_members); RLS enforces it regardless.

/** The founder's startup, with every public column (never created_by). */
export type OwnStartup = Pick<
  Startup,
  | "id"
  | "slug"
  | "name"
  | "one_liner"
  | "description"
  | "website"
  | "demo_url"
  | "stage"
  | "sectors"
  | "looking_for"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising"
  | "hiring"
  | "logo_path"
  | "listed"
  | "created_at"
  | "updated_at"
> & {
  /** Hidden by moderators (Milestone 6): stays unlisted until they restore it. Team-only column. */
  moderation_hidden: boolean;
};

/** The startup's public columns plus moderation_hidden (granted to signed-in users; the team reads its own). */
const OWN_STARTUP_COLUMNS = `${STARTUP_PUBLIC_COLUMNS}, moderation_hidden` as const;

export type OwnStartupResult = { status: "ok"; startup: OwnStartup } | { status: "none" } | { status: "error" };

/** The startup this account's team runs (owner or editor), listed or not. One query per request. */
export const loadOwnStartup = cache(async (userId: string): Promise<OwnStartupResult> => {
  const startupId = await getOwnStartupId(userId);
  if (!startupId) return { status: "none" };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .select(OWN_STARTUP_COLUMNS)
    .eq("id", startupId)
    .maybeSingle();
  if (error) {
    console.error("Loading the founder's startup failed:", error.code, error.message);
    return { status: "error" };
  }
  return data ? { status: "ok", startup: data } : { status: "none" };
});

/** How many of the founder's updates the dashboard lists, newest first. */
export const OWN_UPDATES_LIMIT = 100;

export type OwnUpdates =
  | {
      status: "ok";
      /** moderation_hidden: hidden by moderators, still listed here for the team. */
      updates: (Pick<PublicUpdate, "id" | "title" | "body" | "created_at" | "updated_at"> & { moderation_hidden: boolean })[];
      total: number;
    }
  | { status: "error" };

/** The newest updates of the founder's own startup (scoped by its id, which came from the viewer's team membership), with the total. */
export const loadOwnUpdates = cache(async (startupId: string): Promise<OwnUpdates> => {
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("startup_updates")
    .select("id, title, body, created_at, updated_at, moderation_hidden", { count: "exact" })
    .eq("startup_id", startupId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(OWN_UPDATES_LIMIT);
  if (error) {
    console.error("Loading the founder's updates failed:", error.code, error.message);
    return { status: "error" };
  }
  return { status: "ok", updates: data, total: count ?? data.length };
});
