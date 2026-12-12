import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import type { Tab } from "@/components/paper/tabs";

export const FOUNDER_STARTUP_PATH = "/dashboard";
export const FOUNDER_UPDATES_PATH = "/dashboard/startup/updates";

/** Shared Founder dashboard tabs: Startup (record editor) and Updates. */
export function founderTabs(current: "startup" | "updates", updatesCount?: number): Tab[] {
  return [
    { href: FOUNDER_STARTUP_PATH, label: "Startup", current: current === "startup" },
    {
      href: FOUNDER_UPDATES_PATH,
      label: "Updates",
      current: current === "updates",
      count: updatesCount !== undefined && updatesCount > 0 ? updatesCount : undefined,
    },
  ];
}

/** A query failed: say so clearly with halftone dots, and offer to reload the page. */
export function LoadError({ what, retryHref }: { what: string; retryHref: string }) {
  return (
    <div role="alert">
      <EmptyState
        title="Couldn't load your dashboard"
        message={`Couldn't load ${what}. Check your connection, then try again.`}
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
