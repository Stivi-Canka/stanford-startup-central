import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { EmptyState as PaperEmptyState } from "@/components/paper/empty";
import { H1 } from "@/components/paper/tokens";
import { Tabs } from "@/components/paper/tabs";
import { cn } from "@/lib/utils";

// The investor dashboard's shared pieces (DESIGN.md §6.8, §6.15): the page
// title with the Following / Feed tabs, and the empty and error states. Plain
// components, so the client following grid can use them too.

export const FOLLOWING_PATH = "/dashboard/following";
export const FEED_PATH = "/dashboard/feed";

/** The grid of folders: 3 / 2 / 1 columns, 32px between columns, 40px between rows (DESIGN.md §6.9). */
export const FOLDER_GRID = "grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3";

/** "Your startups", then the two tabs with the current one marked. Static: no session. */
export function InvestorHeader({ current }: { current: "following" | "feed" }) {
  return (
    <header>
      <h1 className={H1}>Your startups</h1>
      <Tabs
        label="Your startups"
        className="mt-6"
        tabs={[
          { href: FOLLOWING_PATH, label: "Following", current: current === "following" },
          { href: FEED_PATH, label: "Feed", current: current === "feed" },
        ]}
      />
    </header>
  );
}

/** One sentence and one secondary action over a patch of dots. */
export function EmptyState({ message, action }: { message: string; action: { href: string; label: string } }) {
  return (
    <PaperEmptyState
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
    <div className={cn("flex flex-col items-start", className)}>
      <p role="alert" className="text-base leading-6 text-danger">
        {message}
      </p>
      <a href={retryHref} className={cn(buttonClass({ variant: "secondary" }), "mt-4")}>
        Try again
      </a>
    </div>
  );
}
