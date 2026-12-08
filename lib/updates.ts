// Progress updates (public.startup_updates). Keep the rules in step with the
// check constraints in supabase/migrations/*_v1_startup_updates.sql.

import type { Tables } from "@/lib/supabase/database.types";

export type StartupUpdate = Tables<"startup_updates">;

export const UPDATE_TITLE_MAX = 120;
export const UPDATE_BODY_MAX = 2000;

/** Columns for showing updates publicly (never author_id). */
export const UPDATE_PUBLIC_COLUMNS = "id, startup_id, title, body, created_at, updated_at";
export type PublicUpdate = Pick<StartupUpdate, "id" | "startup_id" | "title" | "body" | "created_at" | "updated_at">;

/** Whether an update was edited after posting (more than a minute later). */
export const wasEdited = (u: Pick<StartupUpdate, "created_at" | "updated_at">) =>
  new Date(u.updated_at).getTime() - new Date(u.created_at).getTime() > 60_000;
