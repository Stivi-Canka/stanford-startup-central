"use server";

import { revalidatePath } from "next/cache";
import { FOUNDER_ROLES_PATH } from "@/components/dashboard/founder/states";
import { getMembership, getViewer, teamBlockMessage } from "@/lib/auth";
import { cleanSingleLine, hasControlCharacters } from "@/lib/profiles";
import { invalidatePublicStartups } from "@/lib/public-data";
import {
  ROLE_COMP_MAX,
  ROLE_DESCRIPTION_MAX,
  ROLE_TITLE_MAX,
  isCompPeriod,
  isRoleArea,
  isRoleCommitment,
  isRoleLocation,
  isRoleType,
} from "@/lib/roles";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/database.types";

// The founder dashboard's Roles tab (public.startup_roles). Any member of the
// startup's team (owner or editor) adds, edits, closes, reopens and deletes its
// roles. Every query is scoped to the viewer's own startup; RLS (team-only
// writes) and the table's CHECK constraints and triggers (20 open roles, 200 in
// all) are the final guard. Open roles show on the dossier, the public Open
// roles board and as a Hiring badge, so each write expires the public cache.

export type RoleField =
  | "title"
  | "type"
  | "area"
  | "location"
  | "commitment"
  | "compMin"
  | "compMax"
  | "compPeriod"
  | "equityMin"
  | "equityMax"
  | "description";

/** What the role form sends: every value as typed ("" for empty). */
export type RoleInput = Partial<Record<RoleField, string | null>>;

export type RoleActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Partial<Record<RoleField, string>> };

const SIGNED_OUT = "Your session has ended. Sign in again, then retry.";
const NOT_FOUND = "This role couldn't be found. It may have been deleted.";
const NO_TEAM = "List your startup first, then add roles from your dashboard.";
const CHECK_FIELDS = "Fix the highlighted fields.";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type RoleValues = Required<
  Pick<
    TablesUpdate<"startup_roles">,
    | "title"
    | "type"
    | "area"
    | "location"
    | "commitment"
    | "comp_min"
    | "comp_max"
    | "comp_period"
    | "equity_min"
    | "equity_max"
    | "description"
  >
>;

/** A database refusal, in words. */
function roleError(error: { code?: string; hint?: string | null; message?: string }, fallback: string): string {
  if (error.hint === "role_limit") {
    return error.message === "Too many roles"
      ? "Your startup has 200 roles, the most it can keep. Delete an old one first."
      : "You can have 20 open roles at a time. Close one first.";
  }
  if (error.code === "42501") return "Only your startup's team can manage its roles.";
  if (error.code === "23514") return "Some details weren't accepted. Check the role and try again.";
  return fallback;
}

/** The viewer's team startup (id and slug), or why it couldn't be found. */
async function teamStartup(): Promise<{ supabase: Supabase; startupId: string; slug: string } | { error: string }> {
  const viewer = await getViewer();
  if (!viewer) return { error: SIGNED_OUT };
  const blocked = teamBlockMessage(viewer);
  if (blocked) return { error: blocked };
  const membership = await getMembership(viewer.id);
  if (!membership) return { error: NO_TEAM };
  const supabase = await createClient();
  const { data, error } = await supabase.from("startups").select("id, slug").eq("id", membership.startupId).maybeSingle();
  if (error) {
    console.error("Finding the team's startup failed:", error.code, error.message);
    return { error: "Couldn't reach your startup. Check your connection and try again." };
  }
  if (!data) return { error: NO_TEAM };
  return { supabase, startupId: data.id, slug: data.slug };
}

// The roles show on the dossier, the catalogue (Hiring badge, "Open to
// students") and the public roles board, and on this tab.
function revalidateRoles(slug: string) {
  invalidatePublicStartups(slug);
  revalidatePath(FOUNDER_ROLES_PATH);
  revalidatePath("/roles");
}

const text = (value: unknown): string | null => (typeof value === "string" ? value : value == null ? "" : null);

/** A whole number of dollars ("120,000", "$40"), or null for empty; undefined if it isn't one. */
function parseDollars(raw: string): number | null | undefined {
  const value = raw.replace(/[\s,$]/g, "");
  if (!value) return null;
  if (!/^\d{1,9}$/.test(value)) return undefined;
  const n = Number(value);
  return n <= ROLE_COMP_MAX ? n : undefined;
}

/** A percentage from 0 to 100 with up to 2 decimals ("0.5", "1%"), or null for empty; undefined if it isn't one. */
function parsePercent(raw: string): number | null | undefined {
  const value = raw.replace(/[\s%]/g, "");
  if (!value) return null;
  if (!/^(\d{1,3}(\.\d{0,2})?|\.\d{1,2})$/.test(value)) return undefined;
  const n = Number(value);
  return n >= 0 && n <= 100 ? n : undefined;
}

/** Check a role form against the startup_roles constraints. */
function validateRole(input: RoleInput):
  | { ok: true; values: RoleValues }
  | { ok: false; fieldErrors: Partial<Record<RoleField, string>> } {
  const errors: Partial<Record<RoleField, string>> = {};
  const raw = (field: RoleField) => text(input?.[field]);

  const titleRaw = raw("title");
  const title = titleRaw === null ? "" : cleanSingleLine(titleRaw);
  if (titleRaw === null || !title) errors.title = "Give the role a title.";
  else if ([...title].length > ROLE_TITLE_MAX) errors.title = `Keep the title to ${ROLE_TITLE_MAX} characters.`;
  else if (hasControlCharacters(title)) errors.title = "Remove the unusual characters from the title.";

  const type = raw("type");
  if (!isRoleType(type)) errors.type = "Choose the type of role.";

  const optional = <T extends string>(field: RoleField, valid: (v: unknown) => v is T, message: string): T | null => {
    const value = raw(field);
    if (!value) {
      if (value === null) errors[field] = message;
      return null;
    }
    if (!valid(value)) {
      errors[field] = message;
      return null;
    }
    return value;
  };
  const area = optional("area", isRoleArea, "Choose an area from the list.");
  const location = optional("location", isRoleLocation, "Choose a location from the list.");
  const commitment = optional("commitment", isRoleCommitment, "Choose a commitment from the list.");

  const compMin = parseDollars(raw("compMin") ?? "x");
  const compMax = parseDollars(raw("compMax") ?? "x");
  if (compMin === undefined) errors.compMin = "Enter a whole number of dollars, up to 10,000,000.";
  if (compMax === undefined) errors.compMax = "Enter a whole number of dollars, up to 10,000,000.";
  const hasPay = compMin != null || compMax != null;
  const periodRaw = raw("compPeriod");
  let compPeriod: string | null = null;
  if (hasPay) {
    if (isCompPeriod(periodRaw)) compPeriod = periodRaw;
    else errors.compPeriod = "Choose whether the pay is per hour, month or year.";
  } else if (periodRaw === null || (periodRaw && !isCompPeriod(periodRaw))) {
    errors.compPeriod = "Choose a period from the list.";
  }
  if (compMin != null && compMax != null && compMin > compMax) {
    errors.compMax = "The top of the range can't be below the bottom.";
  }

  const equityMin = parsePercent(raw("equityMin") ?? "x");
  const equityMax = parsePercent(raw("equityMax") ?? "x");
  if (equityMin === undefined) errors.equityMin = "Enter a percentage from 0 to 100, with up to 2 decimals.";
  if (equityMax === undefined) errors.equityMax = "Enter a percentage from 0 to 100, with up to 2 decimals.";
  if (equityMin != null && equityMax != null && equityMin > equityMax) {
    errors.equityMax = "The top of the range can't be below the bottom.";
  }

  const descriptionRaw = raw("description");
  const description = descriptionRaw === null ? "" : descriptionRaw.replace(/\r\n?/g, "\n").trim();
  if (descriptionRaw === null) errors.description = "Write the description as text.";
  else if ([...description].length > ROLE_DESCRIPTION_MAX) {
    errors.description = `Keep the description to ${ROLE_DESCRIPTION_MAX.toLocaleString("en-US")} characters.`;
  } else if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(description)) {
    errors.description = "Remove the unusual characters from the description.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, fieldErrors: errors };
  return {
    ok: true,
    values: {
      title,
      type: type as string,
      area,
      location,
      commitment,
      comp_min: compMin ?? null,
      comp_max: compMax ?? null,
      comp_period: compPeriod,
      equity_min: equityMin ?? null,
      equity_max: equityMax ?? null,
      description: description || null,
    },
  };
}

/** Add a role to the viewer's startup. It opens straight away. */
export async function createRole(input: RoleInput): Promise<RoleActionResult> {
  const checked = validateRole(input);
  if (!checked.ok) return { ok: false, error: CHECK_FIELDS, fieldErrors: checked.fieldErrors };
  const team = await teamStartup();
  if ("error" in team) return { ok: false, error: team.error };

  const { data, error } = await team.supabase
    .from("startup_roles")
    .insert({ ...checked.values, startup_id: team.startupId, is_open: true })
    .select("id")
    .single();
  if (error || !data) {
    if (error) console.error("createRole failed:", error.code, error.message);
    return { ok: false, error: roleError(error ?? {}, "Couldn't add the role. Please try again.") };
  }
  revalidateRoles(team.slug);
  return { ok: true };
}

/** Edit one of the startup's roles. */
export async function updateRole(id: string, input: RoleInput): Promise<RoleActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const checked = validateRole(input);
  if (!checked.ok) return { ok: false, error: CHECK_FIELDS, fieldErrors: checked.fieldErrors };
  const team = await teamStartup();
  if ("error" in team) return { ok: false, error: team.error };

  const { data, error } = await team.supabase
    .from("startup_roles")
    .update(checked.values)
    .eq("id", id)
    .eq("startup_id", team.startupId)
    .select("id");
  if (error) {
    console.error("updateRole failed:", error.code, error.message);
    return { ok: false, error: roleError(error, "Couldn't save the role. Please try again.") };
  }
  if (!data?.length) return { ok: false, error: NOT_FOUND };
  revalidateRoles(team.slug);
  return { ok: true };
}

/** Close a role (it leaves the dossier and the board; applications stay) or reopen it. */
export async function setRoleOpen(id: string, open: boolean): Promise<RoleActionResult> {
  if (!isUuid(id) || typeof open !== "boolean") return { ok: false, error: NOT_FOUND };
  const team = await teamStartup();
  if ("error" in team) return { ok: false, error: team.error };

  const { data, error } = await team.supabase
    .from("startup_roles")
    .update({ is_open: open })
    .eq("id", id)
    .eq("startup_id", team.startupId)
    .select("id");
  if (error) {
    console.error("setRoleOpen failed:", error.code, error.message);
    return {
      ok: false,
      error: roleError(error, open ? "Couldn't reopen the role. Please try again." : "Couldn't close the role. Please try again."),
    };
  }
  if (!data?.length) return { ok: false, error: NOT_FOUND };
  revalidateRoles(team.slug);
  return { ok: true };
}

/** Delete a role and, with it, its applications. */
export async function deleteRole(id: string): Promise<RoleActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const team = await teamStartup();
  if ("error" in team) return { ok: false, error: team.error };

  const { data, error } = await team.supabase
    .from("startup_roles")
    .delete()
    .eq("id", id)
    .eq("startup_id", team.startupId)
    .select("id");
  if (error) {
    console.error("deleteRole failed:", error.code, error.message);
    return { ok: false, error: roleError(error, "Couldn't delete the role. Please try again.") };
  }
  if (!data?.length) return { ok: false, error: NOT_FOUND };
  revalidateRoles(team.slug);
  return { ok: true };
}
