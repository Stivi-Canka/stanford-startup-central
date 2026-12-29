import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import type { Tab } from "@/components/paper/tabs";

export const FOUNDER_STARTUP_PATH = "/dashboard";
export const FOUNDER_UPDATES_PATH = "/dashboard/startup/updates";
export const FOUNDER_TEAM_PATH = "/dashboard/startup/team";
export const FOUNDER_INBOX_PATH = "/dashboard/startup/inbox";
export const FOUNDER_ROLES_PATH = "/dashboard/startup/roles";

export type FounderTab = "startup" | "updates" | "team" | "roles" | "inbox";

const count = (n?: number) => (n !== undefined && n > 0 ? n : undefined);

/**
 * Shared Founder dashboard tabs: Startup (record editor), Updates, Team, Roles
 * and Inbox (count: pending intro requests and new applications). Team and
 * Inbox wait for the startup; Roles stays open, since cofounder matching works
 * before a startup is listed.
 */
export function founderTabs(
  current: FounderTab,
  counts: { updates?: number; inbox?: number; hasStartup?: boolean } = {},
): Tab[] {
  const hasStartup = counts.hasStartup ?? true;
  return [
    { href: FOUNDER_STARTUP_PATH, label: "Startup", current: current === "startup" },
    { href: FOUNDER_UPDATES_PATH, label: "Updates", current: current === "updates", count: count(counts.updates) },
    { href: FOUNDER_TEAM_PATH, label: "Team", current: current === "team", disabled: !hasStartup },
    { href: FOUNDER_ROLES_PATH, label: "Roles", current: current === "roles" },
    { href: FOUNDER_INBOX_PATH, label: "Inbox", current: current === "inbox", count: count(counts.inbox), disabled: !hasStartup },
  ];
}

/** A query failed: say so clearly with halftone dots, and offer to reload the page. */
export function LoadError({ what, retryHref }: { what: string; retryHref: string }) {
  return (
    <div role="alert">
      <EmptyState
        title={`Couldn't load ${what}`}
        message="Check your connection and try again."
        action={
          /* A full page load, so the data is fetched afresh. */
          <a href={retryHref} className={buttonClass({ variant: "secondary" })}>
            Try again
          </a>
        }
      />
    </div>
  );
}

/** A tab that needs a startup, before there is one. */
export function NoStartupYet() {
  return (
    <EmptyState
      title="No startup yet"
      message="List your startup to use this tab."
      action={
        <Link href={FOUNDER_STARTUP_PATH} className={buttonClass()}>
          List your startup
        </Link>
      }
    />
  );
}
