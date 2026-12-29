import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { markAllNotificationsRead, openNotification } from "@/app/actions/notifications";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { RelativeTime } from "@/components/paper/relative-time";
import { Skeleton } from "@/components/paper/skeleton";
import { FOCUS, LINK, META, TABULAR } from "@/components/paper/tokens";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Intro requests, applications, event decisions, matches, team news and updates from startups you follow.",
};

const PATH = "/dashboard/notifications";

// Every account's notifications, newest first. Opening one marks it read and
// goes where it points (a Server Action form, so it works without JavaScript).
export default function NotificationsPage() {
  return (
    <MastheadPage title="Notifications" context="Activity and followed updates">
      <div className="w-full max-w-2xl">
        <Suspense fallback={<NotificationsSkeleton />}>
          <Notifications />
        </Suspense>
      </div>
    </MastheadPage>
  );
}

/** The count line, then rows with the unread dot's indent. */
function NotificationsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading your notifications</span>
      <div aria-hidden="true">
        <div className="flex h-8 items-center justify-between [@media(pointer:coarse)]:h-11">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="mt-4 divide-y divide-rule border-y border-rule">
          {["w-3/5", "w-2/3", "w-1/2", "w-3/5"].map((width, i) => (
            <div key={i} className="py-3.5 pl-7 pr-2">
              <div className="flex h-6 items-center">
                <Skeleton tone="strong" className={cn("h-3.5", width)} />
              </div>
              <div className="mt-0.5 flex h-4 items-center">
                <Skeleton className="h-2.5 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type NotificationApplication = { role_title: string; status: string } | null;
type NotificationEventApplication = { event_title: string; status: string; event_id: string } | null;

/** "<event title>: you're accepted" and the other outcomes the club sends. */
function describeEventStatus(application: NotificationEventApplication): string {
  const title = application?.event_title?.trim() || "An event";
  switch (application?.status) {
    case "accepted":
      return `${title}: you're accepted`;
    case "waitlisted":
      return `${title}: you're waitlisted`;
    case "not_selected":
      return `${title}: not selected this time`;
    default:
      return `${title}: your application was updated`;
  }
}

function describe(
  kind: string,
  name: string,
  count: number,
  application: NotificationApplication,
  eventApplication: NotificationEventApplication,
): string {
  const role = application?.role_title?.trim() || null;
  switch (kind) {
    case "intro_request":
      return `New intro request for ${name}`;
    case "interest":
      return `A student is interested in ${name}`;
    case "intro_accepted":
      return `${name} accepted your request`;
    case "intro_declined":
      return `${name} replied: Not now`;
    case "startup_updates":
      return count > 1 ? `${name} posted ${count} updates` : `${name} posted an update`;
    case "team_joined":
      return `A teammate joined ${name}`;
    case "cofounder_match":
      return "You have a new cofounder match";
    case "role_interest":
      return role ? `New application for ${role} at ${name}` : `New application for ${name}`;
    case "application_status":
      if (application?.status === "not_a_fit") return `${name} replied: Not a fit`;
      return role ? `${name} contacted you about ${role}` : `${name} contacted you about your application`;
    case "event_status":
      return describeEventStatus(eventApplication);
    case "investor_approved":
      return "You're an approved investor";
    case "investor_declined":
      return "Your investor application was declined";
    case "two_factor_reset":
      return "An admin reset your two-factor";
    default:
      return "Something new";
  }
}

async function Notifications() {
  await requireViewer(PATH);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, kind, count, updated_at, read_at, startups(name), role_applications(role_title, status), event_applications(event_title, status, event_id)",
    )
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("Loading notifications failed:", error.code, error.message);
    return (
      <div role="alert">
        <EmptyState
          title="Couldn't load your notifications"
          message="Check your connection, then try again."
          action={
            <a href={PATH} className={buttonClass({ variant: "secondary" })}>
              Try again
            </a>
          }
        />
      </div>
    );
  }
  const items = data ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        title="No notifications"
        message="Requests, applications, matches and followed updates appear here."
        action={
          <Link href="/startups" className={buttonClass({ variant: "secondary" })}>
            Browse startups
          </Link>
        }
      />
    );
  }
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={cn(META, TABULAR)}>{unread > 0 ? `${unread} unread` : "All read"}</p>
        <div className="flex items-center gap-4">
          {unread > 0 && (
            <form action={markAllNotificationsRead}>
              <button type="submit" className={buttonClass({ variant: "secondary", size: "xs" })}>
                Mark all read
              </button>
            </form>
          )}
          <Link href="/dashboard/account#notifications" className={cn(LINK, "text-sm")}>
            Preferences
          </Link>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-rule border-y border-rule">
        {items.map((n) => {
          const name = n.startups?.name?.trim() || "A startup";
          return (
            <li key={n.id}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <button
                  type="submit"
                  className={cn(
                    FOCUS,
                    "flex w-full items-start gap-3 rounded-paper px-2 py-3.5 text-left transition-colors duration-120 ease-out hover:bg-paper-wash",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn("mt-2 size-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-gold")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-base leading-6", n.read_at ? "text-ink-2" : "font-semibold text-ink")}>
                      {describe(n.kind, name, n.count, n.role_applications, n.event_applications)}
                      {!n.read_at && <span className="sr-only"> (unread)</span>}
                    </span>
                    <RelativeTime date={n.updated_at} className={cn(META, "mt-0.5 block")} />
                  </span>
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
