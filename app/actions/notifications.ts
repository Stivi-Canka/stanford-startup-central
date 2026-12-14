"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// In-app notifications (public.notifications, own rows only) and preferences
// (public.notification_preferences). Email preferences are stored now and used
// once email sending is switched on (Milestone 7).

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
    .select("kind, startup_id, startups(slug)")
    .maybeSingle();
  revalidatePath("/", "layout");
  redirect(data ? notificationTarget(data.kind, data.startups?.slug ?? null) : NOTIFICATIONS_PATH);
}

/** Where a notification leads. Always a same-site path. */
function notificationTarget(kind: string, slug: string | null): string {
  switch (kind) {
    case "intro_request":
    case "interest":
      return "/dashboard/startup/inbox";
    case "team_joined":
      return "/dashboard/startup/team";
    case "intro_accepted":
    case "intro_declined":
      return "/dashboard/intros";
    case "startup_updates":
      return slug && /^[a-z0-9-]{1,100}$/.test(slug) ? `/startups/${slug}` : "/dashboard/feed";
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
  const values = {
    intros_in_app: on("intros_in_app"),
    updates_in_app: on("updates_in_app"),
    team_in_app: on("team_in_app"),
    intros_email: on("intros_email"),
    updates_email: on("updates_email"),
    digest_email: on("digest_email"),
  };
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
  return { status: "ok", message: "Preferences saved." };
}
