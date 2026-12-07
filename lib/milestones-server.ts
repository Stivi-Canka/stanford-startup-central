// Server-side reads of milestones that more than one page needs.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Milestone } from "@/lib/milestones";

/** What a startup card shows of its most recent milestone. */
export type LatestMilestone = Pick<Milestone, "kind" | "title" | "happened_on">;

/**
 * The most recent milestone of each startup in `startupIds`, in one query, as
 * a Map from startup id. Startups without milestones are simply missing. Pass
 * either Supabase client (lib/supabase/server.ts or lib/supabase/public.ts).
 * On an error this logs and returns an empty Map, so cards just leave the line out.
 */
export async function latestMilestones(
  supabase: SupabaseClient<Database>,
  startupIds: string[],
): Promise<Map<string, LatestMilestone>> {
  const latest = new Map<string, LatestMilestone>();
  if (startupIds.length === 0) return latest;

  // Newest first, so the first row seen for each startup is its latest.
  const { data, error } = await supabase
    .from("milestones")
    .select("startup_id, kind, title, happened_on")
    .in("startup_id", startupIds)
    .order("happened_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Loading latest milestones failed:", error.code, error.message);
    return latest;
  }

  for (const { startup_id, ...milestone } of data) {
    if (!latest.has(startup_id)) latest.set(startup_id, milestone);
  }
  return latest;
}
