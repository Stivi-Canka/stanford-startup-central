import "server-only";

import { notFound, redirect } from "next/navigation";
import { getViewer, twoFactorPath, type Viewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Admins (Milestone 6). public.admins is an allowlist managed only through
// migrations or the SQL editor; RLS lets an account see only its own row, so
// this check can never be granted from the app. Every /admin page and admin
// action calls requireAdmin() on the server; RLS and the admin RPCs check
// again (private.is_admin_aal2), and writes are recorded in admin_audit_logs.

/**
 * The signed-in admin, or a 404 for everyone else (signed out included), so
 * admin pages are indistinguishable from pages that don't exist. Admin tools
 * need two-factor: without it, an admin goes to set it up or enter a code, then
 * back to `next`.
 */
export async function requireAdmin(next = "/admin"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) notFound();
  if (!viewer.twoFactor) redirect(twoFactorPath(next));
  return viewer;
}

/** For Server Actions: the admin viewer, or null (callers return a generic error). */
export async function getAdmin(): Promise<Viewer | null> {
  const viewer = await getViewer();
  return viewer?.isAdmin && viewer.twoFactor ? viewer : null;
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
