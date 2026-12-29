import "server-only";

import type { Viewer } from "@/lib/auth";
import { normalizeRoles, type Role } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

// Writing the account's own row in public.profiles: the roles it asked for and
// the dashboard it has open. Neither gives access to anything
// (docs/permissions.md).

type ProfileChanges = { role?: Role | null; roles?: Role[]; display_name?: string | null };

/** Upsert-by-update: the profiles trigger creates a row at sign-up, but older accounts may lack one. */
export async function saveProfile(userId: string, changes: ProfileChanges) {
  const supabase = await createClient();
  const update = () => supabase.from("profiles").update(changes).eq("id", userId).select("id");

  const { data, error } = await update();
  if (error) return error;
  if (data.length > 0) return null;

  // No row yet. Insert sets id/role/roles; display_name follows via update if needed.
  const insertRow: { id: string; role?: Role | null; roles?: Role[] } = { id: userId };
  if (changes.role !== undefined) insertRow.role = changes.role;
  if (changes.roles !== undefined) insertRow.roles = changes.roles;

  const { error: insertError } = await supabase.from("profiles").insert(insertRow);
  if (insertError && insertError.code !== "23505") return insertError;
  if (changes.display_name === undefined && !insertError) return null;
  const { error: retryError } = await update();
  return retryError;
}

/** The roles held once `role` is among the chosen ones. */
export function heldWith(viewer: Viewer, role: Role): Role[] {
  const opens = role === "investor" ? viewer.investor.status === "approved" : viewer.stanfordVerified;
  return opens ? normalizeRoles([...viewer.roles, role]) : viewer.roles;
}

/**
 * Record `role` among the chosen roles. It becomes the open dashboard when it's
 * held, or when no other role is (so it opens by itself once it is).
 */
export function chooseRole(viewer: Viewer, role: Role, changes: { display_name?: string } = {}) {
  const active = heldWith(viewer, role).includes(role) ? role : (viewer.role ?? role);
  return saveProfile(viewer.id, { ...changes, role: active, roles: normalizeRoles([...viewer.chosenRoles, role]) });
}
