import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";
import { getViewer, type Viewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Admins (Milestone 6). public.admins is an allowlist managed only through
// migrations or the SQL editor; RLS lets an account see only its own row, so
// this check can never be granted from the app. Every /admin page and admin
// action calls requireAdmin() on the server; RLS and the admin RPCs check
// again (private.is_admin), and writes are recorded in admin_audit_logs.

/** Whether this account is on the admin allowlist. One query per request. */
export const isAdmin = cache(async (userId: string): Promise<boolean> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) {
    console.error("Checking admin access failed:", error.code, error.message);
    return false;
  }
  return Boolean(data);
});

/**
 * The signed-in admin, or a 404 for everyone else (signed out included), so
 * admin pages are indistinguishable from pages that don't exist.
 */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer || !(await isAdmin(viewer.id))) notFound();
  return viewer;
}

/** For Server Actions: the admin viewer, or null (callers return a generic error). */
export async function getAdmin(): Promise<Viewer | null> {
  const viewer = await getViewer();
  if (!viewer || !(await isAdmin(viewer.id))) return null;
  return viewer;
}

/** Record an admin read or export in admin_audit_logs (writes are recorded by triggers). */
export async function recordAdminView(action: string, targetKind?: string, targetId?: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_record", {
    action,
    target_kind: targetKind,
    target_id: targetId,
  });
  if (error) console.error("Recording an admin view failed:", error.code, error.message);
}
