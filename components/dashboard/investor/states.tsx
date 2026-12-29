import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { EmptyState as PaperEmptyState } from "@/components/paper/empty";
import { Tabs, type Tab } from "@/components/paper/tabs";
import { cn } from "@/lib/utils";

// The investor dashboard's shared pieces (DESIGN.md): tab definitions,
// 2-column folder grid sized for the 8-column main workspace (~378px per folder
// on desktop, matching the catalogue's 3-column grid), and designed empty/error states.

export const FOLLOWING_PATH = "/dashboard/following";
export const FEED_PATH = "/dashboard/feed";
export const OPPORTUNITIES_PATH = "/dashboard/opportunities";
export const MATCHES_PATH = "/dashboard/matches";
export const DISCOVER_PATH = "/dashboard/discover";
/** M4's Intros tab, now folded into Opportunities (students) and Discover (investors); redirects. */
export const INTROS_PATH = "/dashboard/intros";

/** Grid of followed folders inside the 8-col workspace: 2 cols from sm, 1 below. */
export const FOLDER_GRID = "grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2";

/**
 * One item in FOLDER_GRID as three subgrid rows (the folder's tab and body, then
 * what sits under it), as in the catalogue (components/catalogue/grid.ts): the
 * covers in a row start on one line however many lines a name's tab takes. The
 * folder inside spans the first two rows with `FOLDER_ROWS`.
 */
export const FOLDER_ITEM = "row-span-3 grid grid-rows-subgrid gap-y-0";
/** The folder (or the link round it) inside a FOLDER_ITEM: the tab and body rows. */
export const FOLDER_ROWS = "row-span-2 grid grid-rows-subgrid gap-y-0";

export type StudentTab = "following" | "feed" | "opportunities" | "matches";
export type InvestorTab = "following" | "feed" | "discover";

const followingTab = (current: boolean, followingCount?: number): Tab => ({
  href: FOLLOWING_PATH,
  label: "Following",
  current,
  count: followingCount !== undefined && followingCount > 0 ? followingCount : undefined,
});

/** Student dashboard tabs: Following, Feed, Opportunities, Matches. */
export function studentTabs(current: StudentTab, followingCount?: number): Tab[] {
  return [
    followingTab(current === "following", followingCount),
    { href: FEED_PATH, label: "Feed", current: current === "feed" },
    { href: OPPORTUNITIES_PATH, label: "Opportunities", current: current === "opportunities" },
    { href: MATCHES_PATH, label: "Matches", current: current === "matches" },
  ];
}

/** Investor dashboard tabs: Following, Feed, Discover. */
export function investorTabs(current: InvestorTab, followingCount?: number): Tab[] {
  return [
    followingTab(current === "following", followingCount),
    { href: FEED_PATH, label: "Feed", current: current === "feed" },
    { href: DISCOVER_PATH, label: "Discover", current: current === "discover" },
  ];
}

/** Member dashboard tabs: Following and Feed. */
export function memberTabs(current: "following" | "feed"): Tab[] {
  return [followingTab(current === "following"), { href: FEED_PATH, label: "Feed", current: current === "feed" }];
}

/** Tabs for the viewer's mode on the two pages every account has (Following, Feed). */
export function sharedTabs(role: string | null, current: "following" | "feed"): Tab[] {
  if (role === "student") return studentTabs(current);
  return role === "investor" ? investorTabs(current) : memberTabs(current);
}

/** Tab navigation header (no duplicate h1; MastheadPage owns the page <h1>). */
export function InvestorHeader({ current, followingCount }: { current: InvestorTab; followingCount?: number }) {
  return <Tabs label="Your startups" tabs={investorTabs(current, followingCount)} />;
}

/** One sentence and one primary action over a patch of halftone dots. */
export function EmptyState({
  title,
  message,
  action,
}: {
  title?: string;
  message: string;
  action: { href: string; label: string };
}) {
  return (
    <PaperEmptyState
      title={title}
      message={message}
      action={
        <Link href={action.href} className={buttonClass()}>
          {action.label}
        </Link>
      }
    />
  );
}

/** Something didn't load. "Try again" is a plain link, so it reloads the page for real. */
export function LoadError({ message, retryHref, className }: { message: string; retryHref: string; className?: string }) {
  return (
    <div role="alert" className={cn("min-w-0", className)}>
      <PaperEmptyState
        message={message}
        action={
          <a href={retryHref} className={buttonClass({ variant: "secondary" })}>
            Try again
          </a>
        }
      />
    </div>
  );
}
