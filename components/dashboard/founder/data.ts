import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { requireViewer, type Viewer } from "@/lib/auth";
import { STARTUP_PUBLIC_COLUMNS, type Startup } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Server-side reads for the founder dashboard. They read the session cookie,
// so call them inside a <Suspense> boundary. Every query is scoped to the
// viewer's own startup (created_by = viewer.id); RLS enforces it regardless.

/** The founder's startup, with every public column (never created_by). */
export type OwnStartup = Pick<
  Startup,
  | "id"
  | "slug"
  | "name"
  | "one_liner"
  | "website"
  | "stage"
  | "sectors"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising"
  | "logo_path"
  | "listed"
  | "created_at"
  | "updated_at"
>;

export type OwnStartupResult = { status: "ok"; startup: OwnStartup } | { status: "none" } | { status: "error" };

/**
 * The signed-in founder, or a redirect: to sign in (then back to `next`) when
 * signed out, and to /dashboard for other account types. The account type is
 * only a preference (it picks the dashboard); ownership is checked on every
 * read and write.
 */
export async function requireFounder(next: string): Promise<Viewer> {
  const viewer = await requireViewer(next);
  if (viewer.role !== "founder") redirect("/dashboard");
  return viewer;
}

/** The startup this account owns (one per account), listed or not. One query per request. */
export const loadOwnStartup = cache(async (userId: string): Promise<OwnStartupResult> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .select(STARTUP_PUBLIC_COLUMNS)
    .eq("created_by", userId)
    .maybeSingle();
  if (error) {
    console.error("Loading the founder's startup failed:", error.code, error.message);
    return { status: "error" };
  }
  return data ? { status: "ok", startup: data } : { status: "none" };
});

/**
 * For founder pages that need a startup: the founder and their startup. With
 * no startup yet, redirects to /dashboard, which opens the create flow.
 */
export async function requireOwnStartup(next: string): Promise<{ viewer: Viewer; result: Exclude<OwnStartupResult, { status: "none" }> }> {
  const viewer = await requireFounder(next);
  const result = await loadOwnStartup(viewer.id);
  if (result.status === "none") redirect("/dashboard");
  return { viewer, result };
}
