"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { switchActiveRole } from "@/app/actions/account";
import { getViewer } from "@/lib/auth";
import { emailEnabled } from "@/lib/email/config";
import type { Role } from "@/lib/profiles";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// In-app notifications (public.notifications, own rows only) and preferences
// (public.notification_preferences). Email preferences can only be changed
// while email is switched on for the site (lib/email/config.ts).

const NOTIFICATIONS_PATH = "/dashboard/notifications";

/** Mark one notification read, then go where it points (a same-site path from the server). */
export async function openNotification(formData: FormData) {
  const id = formData.get("id");
  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=${encodeURIComponent(NOTIFICATIONS_PATH)}`);
  if (typeof id !== "string" || !isUuid(id)) redirect(NOTIFICATIONS_PATH);

  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .select("kind, startup_id, startups(slug), event_applications(event_id)")
    .maybeSingle();
  revalidatePath("/", "layout");
  if (!data) redirect(NOTIFICATIONS_PATH);

  // Some notifications belong to one dashboard mode. Switch to it first so a
  // multi-role account lands on the page instead of bouncing to /dashboard.
  const mode = modeFor(data.kind, viewer.roles);
  if (mode === "missing") redirect(NOTIFICATIONS_PATH);
  if (mode && viewer.role !== mode) {
    const switched = await switchActiveRole(mode);
    if (switched.status !== "ok") redirect(NOTIFICATIONS_PATH);
  }
  redirect(
    notificationTarget(data.kind, data.startups?.slug ?? null, mode ?? viewer.role, data.event_applications?.event_id ?? null),
  );
}

/**
 * The dashboard mode a notification needs: a role, null when any mode will do,
 * or "missing" when the account no longer holds the role it needs.
 */
function modeFor(kind: string, roles: Role[]): Role | null | "missing" {
  switch (kind) {
    case "application_status":
      return roles.includes("student") ? "student" : "missing";
    case "investor_approved":
      return roles.includes("investor") ? "investor" : null;
    case "cofounder_match":
      // Matching prefers the student side when an account holds both (private.cofounder_side).
      if (roles.includes("student")) return "student";
      return roles.includes("founder") ? "founder" : "missing";
    default:
      return null;
  }
}

/** Where a notification leads. Always a same-site path. */
function notificationTarget(kind: string, slug: string | null, mode: Role | null, eventId: string | null): string {
  switch (kind) {
    case "intro_request":
    case "interest":
    case "role_interest":
      return "/dashboard/startup/inbox";
    case "application_status":
      return "/dashboard/opportunities";
    case "cofounder_match":
      return mode === "founder" ? "/dashboard/startup/roles#cofounders" : "/dashboard/matches";
    case "team_joined":
      return "/dashboard/startup/team";
    case "intro_accepted":
    case "intro_declined":
      return "/dashboard/intros";
    case "startup_updates":
      return slug && /^[a-z0-9-]{1,100}$/.test(slug) ? `/startups/${slug}` : "/dashboard/feed";
    case "investor_approved":
      return mode === "investor" ? "/dashboard/discover" : "/dashboard/account#your-roles";
    case "investor_declined":
      return "/dashboard/account#your-roles";
    case "two_factor_reset":
      return "/dashboard/account#two-factor";
    case "event_status":
      return eventId && isUuid(eventId) ? `/events/${eventId.toLowerCase()}` : NOTIFICATIONS_PATH;
    default:
      return NOTIFICATIONS_PATH;
  }
}

export async function markAllNotificationsRead() {
  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=${encodeURIComponent(NOTIFICATIONS_PATH)}`);
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) console.error("markAllNotificationsRead failed:", error.code, error.message);
  revalidatePath("/", "layout");
}

export type PreferencesState = { status: "idle" | "ok" | "error"; message?: string };

export async function saveNotificationPreferences(_prev: PreferencesState, formData: FormData): Promise<PreferencesState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: "Your session has ended. Sign in again, then retry." };
  const on = (name: string) => formData.get(name) === "on";
  const inApp = {
    intros_in_app: on("intros_in_app"),
    updates_in_app: on("updates_in_app"),
    team_in_app: on("team_in_app"),
  };
  // With email off the Email boxes are disabled (so not posted): keep the saved
  // email choices instead of turning them all off.
  const values = emailEnabled()
    ? { ...inApp, intros_email: on("intros_email"), updates_email: on("updates_email"), digest_email: on("digest_email") }
    : inApp;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notification_preferences")
    .upsert(values, { onConflict: "user_id" })
    .select("user_id");
  if (error || !data?.length) {
    if (error) console.error("saveNotificationPreferences failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your preferences. Please try again." };
  }
  revalidatePath("/dashboard/account");
  return { status: "ok", message: "Saved" };
}
