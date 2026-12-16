import { Bell } from "lucide-react";
import Link from "next/link";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { FOCUS_SCENE } from "@/components/paper/tokens";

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
    <Link
      href={NOTIFICATIONS_PATH}
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-paper-board/80 transition-colors duration-120 ease-out hover:text-white [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:size-4 [&_svg]:stroke-[1.5]",
        FOCUS_SCENE,
      )}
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
    </Link>
  );
}
