import "server-only";

import { cache } from "react";
import type { Loaded } from "@/lib/follows-server";
import type { FolderStartup } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

/**
 * The startups the viewer follows and can still see, newest follow first, with
 * the columns a closed folder shows (STARTUP_FOLDER_COLUMNS). Cached per request
 * so the main Following list and the aside ProfileCard share one query.
 * Session client: call only inside <Suspense>.
 */
export const listFollowedFolders = cache(async (viewerId: string): Promise<Loaded<FolderStartup[]>> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select("created_at, startups!inner(id, slug, name, one_liner, stage, sectors, raising, logo_path, updated_at)")
    .eq("follower_id", viewerId)
    .order("created_at", { ascending: false })
    .order("startup_id", { ascending: false });
  if (error) {
    console.error("Loading follows failed:", error.code, error.message);
    return { ok: false };
  }
  return { ok: true, data: data.flatMap((row) => (row.startups ? [row.startups] : [])) };
});
