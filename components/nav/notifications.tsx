import { Bell } from "lucide-react";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { NavLink } from "./nav-link";
import { ICON_BUTTON_QUIET } from "./styles";

// The header's bell: unread in-app notifications (own rows only, RLS). Rendered
// inside the header's account <Suspense>, after the session is known.

export const NOTIFICATIONS_PATH = "/dashboard/notifications";

/** Unread notifications for the signed-in viewer (0 on failure). One query per request. */
export const unreadNotificationCount = cache(async (): Promise<number> => {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) console.error("Counting notifications failed:", error.code, error.message);
  return count ?? 0;
});

export const countLabel = (n: number) => (n > 99 ? "99+" : String(n));

export async function NotificationBell() {
  const unread = await unreadNotificationCount();
  return (
    // NavLink marks the bell current on the Notifications page (aria-current and a faint wash).
    <NavLink
      href={NOTIFICATIONS_PATH}
      section="notifications"
      title="Notifications"
      className={cn("relative", ICON_BUTTON_QUIET.scene)}
      currentClassName={ICON_BUTTON_QUIET.current}
    >
      <Bell aria-hidden="true" strokeWidth={1.5} />
      <span className="sr-only">{unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}</span>
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-0 top-0.5 min-w-[18px] rounded-full bg-gold px-1 text-center font-mono text-[11px] font-semibold leading-[18px] tabular-nums text-ink"
        >
          {countLabel(unread)}
        </span>
      )}
    </NavLink>
  );
}
