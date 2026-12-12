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

/** Grid of followed folders inside the 8-col workspace: 2 cols from sm, 1 below. */
export const FOLDER_GRID = "grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2";

/** Following / Feed tabs shared across /dashboard, /dashboard/following, and /dashboard/feed. */
export function investorTabs(current: "following" | "feed", followingCount?: number): Tab[] {
  return [
    {
      href: FOLLOWING_PATH,
      label: "Following",
      current: current === "following",
      count: followingCount !== undefined && followingCount > 0 ? followingCount : undefined,
    },
    { href: FEED_PATH, label: "Feed", current: current === "feed" },
  ];
}

/** Tab navigation header (no duplicate h1; MastheadPage owns the page <h1>). */
export function InvestorHeader({ current, followingCount }: { current: "following" | "feed"; followingCount?: number }) {
  return <Tabs label="Your startups" tabs={investorTabs(current, followingCount)} />;
}

/** One sentence and one secondary action over a patch of halftone dots. */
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
        <Link href={action.href} className={buttonClass({ variant: "secondary" })}>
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
