import "server-only";

import type { Loaded } from "@/lib/follows-server";
import type { FolderStartup } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

/**
 * The startups the viewer follows and can still see, newest follow first, with
 * the columns a closed folder shows (STARTUP_FOLDER_COLUMNS). The same query as
 * listFollowedStartups() in lib/follows-server.ts, plus sectors and raising.
 * Filters on follower_id (RLS also allows only the viewer's own follows) and
 * selects nothing that identifies an account. `startups!inner` drops follows
 * of startups unlisted since. Session client: call it inside <Suspense>.
 */
export async function listFollowedFolders(viewerId: string): Promise<Loaded<FolderStartup[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select("created_at, startups!inner(id, slug, name, one_liner, stage, sectors, raising, logo_path)")
    .eq("follower_id", viewerId)
    .order("created_at", { ascending: false })
    .order("startup_id", { ascending: false });
  if (error) {
    console.error("Loading follows failed:", error.code, error.message);
    return { ok: false };
  }
  return { ok: true, data: data.flatMap((row) => (row.startups ? [row.startups] : [])) };
}
