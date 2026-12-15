import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RoleBoardFilters } from "@/components/roles/board-params";
import { searchTerms } from "@/lib/catalogue";
import { PUBLIC_STARTUPS_TAG } from "@/lib/public-data";
import { ROLE_COLUMNS, type StartupRole } from "@/lib/roles";
import { createPublicClient } from "@/lib/supabase/public";

// Cached public reads for the open roles board (/roles). They run as anon (no
// cookies; RLS shows only open roles of listed startups) inside "use cache",
// tagged with PUBLIC_STARTUPS_TAG so a team's role changes, which call
// invalidatePublicStartups(), show on the next request. Never selects
// created_by or any account id.

/** Most roles the board lists, newest first. */
export const ROLE_BOARD_LIMIT = 200;

/** The startup a role belongs to, as the board shows it. */
export type BoardStartup = { slug: string; name: string; logo_path: string | null; sectors: string[]; stage: string | null };

export type BoardRole = StartupRole & { startup: BoardStartup };

export type RoleBoardResult = { ok: true; roles: BoardRole[] } | { ok: false };

const BOARD_SELECT = `${ROLE_COLUMNS}, startups!inner(slug, name, logo_path, sectors, stage)` as const;

/**
 * Open roles of listed startups matching `filters`, newest first, at most
 * ROLE_BOARD_LIMIT. Pass parsed filters (parseRoleParams): every value is
 * already validated against its allowlist.
 */
export async function getOpenRoles(filters: RoleBoardFilters): Promise<RoleBoardResult> {
  "use cache";
  cacheTag(PUBLIC_STARTUPS_TAG);
  const supabase = await createPublicClient();
  let query = supabase.from("startup_roles").select(BOARD_SELECT).eq("is_open", true).eq("startups.listed", true);

  // Typed filters: supabase-js sends these as separate, encoded parameters.
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.area) query = query.eq("area", filters.area);
  // Roles open to any location match every location filter.
  if (filters.location) {
    query =
      filters.location === "open"
        ? query.eq("location", "open")
        : query.in("location", [filters.location, "open"]);
  }
  if (filters.commitment) query = query.eq("commitment", filters.commitment);
  // Each word must appear in the title. searchTerms() keeps no LIKE wildcards
  // or PostgREST syntax, so the pattern is only the word itself.
  for (const term of searchTerms(filters.q)) query = query.ilike("title", `%${term}%`);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(ROLE_BOARD_LIMIT);
  if (error) {
    console.error("Loading open roles failed:", error.code, error.message);
    cacheLife("seconds");
    return { ok: false };
  }
  cacheLife("hours");
  return {
    ok: true,
    roles: data.flatMap(({ startups, ...role }) => (startups ? [{ ...role, startup: startups }] : [])),
  };
}
