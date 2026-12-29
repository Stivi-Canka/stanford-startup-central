"use client";

import { markAllNotificationsRead } from "@/app/actions/notifications";
import { buttonClass } from "@/components/paper/button";

/**
 * "Mark all read" on the Notifications page. The button goes away once nothing
 * is unread, so the count line beside it (`countId`) takes the focus.
 */
export function MarkAllRead({ countId }: { countId: string }) {
  return (
    <form action={markAllNotificationsRead} onSubmit={() => document.getElementById(countId)?.focus()}>
      <button type="submit" className={buttonClass({ variant: "secondary", size: "xs" })}>
        Mark all read
      </button>
    </form>
  );
}
