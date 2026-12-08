import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { APP_BUTTON, AppPageHeader, AppSection } from "@/components/app/ui";
import { FeedSkeleton } from "@/components/dashboard/investor/skeletons";
import { EmptyState, LoadError } from "@/components/dashboard/investor/states";
import { UpdateEntry } from "@/components/dashboard/investor/update-entry";
import { requireViewer } from "@/lib/auth";
import { FEED_PAGE_SIZE, listFeed, listFollowedStartupIds, parseCursor } from "@/lib/follows-server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Updates",
  description: "Progress updates from the startups you follow, newest first.",
};

const PATH = "/dashboard/feed";
const SECTION_ID = "feed";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const olderHref = (cursor: string) => `${PATH}?before=${encodeURIComponent(cursor)}`;

// Updates from the startups an investor follows, newest first, 20 a page.
// "Older updates" moves on with ?before=<created_at of the last update shown>.
// Investor accounts only; others go to /dashboard.
export default function FeedPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-10">
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "updates" }]}
        title="Updates"
        description="Progress updates from the startups you follow, newest first."
      />
      <Suspense fallback={<FeedSkeleton />}>
        <Feed searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Feed({ searchParams }: { searchParams: SearchParams }) {
  const viewer = await requireViewer(PATH);
  if (viewer.role !== "investor") redirect("/dashboard");

  const { before: rawBefore } = await searchParams;
  let before: string | null = null;
  if (rawBefore !== undefined) {
    before = parseCursor(rawBefore);
    // Not a cursor this page made: start again from the newest.
    if (!before) redirect(PATH);
  }
  const here = before ? olderHref(before) : PATH;

  const followed = await listFollowedStartupIds(viewer.id);
  if (!followed.ok) {
    return (
      <LoadError
        id={SECTION_ID}
        title="Updates"
        message="The startups you follow couldn't be loaded. Try again in a moment."
        retryHref={here}
      />
    );
  }
  if (followed.data.length === 0) {
    return (
      <EmptyState
        id={SECTION_ID}
        title="Updates"
        message="You aren't following any startups yet. Follow startups in the catalogue and their updates will appear here."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  }

  const feed = await listFeed(followed.data, { before, limit: FEED_PAGE_SIZE });
  if (!feed.ok) {
    return (
      <LoadError
        id={SECTION_ID}
        title="Updates"
        message="Updates from the startups you follow couldn't be loaded. Try again in a moment."
        retryHref={here}
      />
    );
  }

  const { items, olderBefore } = feed.data;
  if (items.length === 0) {
    return before ? (
      <EmptyState
        id={SECTION_ID}
        title="Older updates"
        message="There are no older updates from the startups you follow."
        action={{ href: PATH, label: "Back to newest updates" }}
      />
    ) : (
      <EmptyState
        id={SECTION_ID}
        title="Updates"
        message="The startups you follow haven't posted any updates yet."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AppSection
        id={SECTION_ID}
        title={before ? "Older updates" : "From startups you follow"}
        meta="Newest first"
        bodyClassName="px-0 pb-0 pt-2 sm:px-0 sm:pb-0"
      >
        <ol className="divide-y divide-app-line">
          {items.map((item) => (
            <li key={item.id}>
              <UpdateEntry item={item} />
            </li>
          ))}
        </ol>
      </AppSection>

      {(before || olderBefore) && (
        <nav aria-label="More updates" className="flex flex-wrap items-center justify-between gap-3">
          {before ? (
            <Link href={PATH} className={cn(APP_BUTTON.ghost, "-ml-4 [@media(pointer:coarse)]:h-11")}>
              Newest updates
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}
          {olderBefore && (
            <Link href={olderHref(olderBefore)} className={cn(APP_BUTTON.secondary, "[@media(pointer:coarse)]:h-11")}>
              Older updates
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
