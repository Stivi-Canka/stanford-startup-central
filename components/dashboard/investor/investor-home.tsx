import Link from "next/link";
import { Suspense } from "react";
import { Bookmark, Compass, Newspaper, Settings } from "lucide-react";
import { APP_LINK, AppPageHeader, AppSection, Tile, TileGrid } from "@/components/app/ui";
import { InvestorHomeSkeleton } from "@/components/dashboard/investor/skeletons";
import { EmptyState, LoadError } from "@/components/dashboard/investor/states";
import { UpdateEntry } from "@/components/dashboard/investor/update-entry";
import type { Viewer } from "@/lib/auth";
import { listFeed, listFollowedStartupIds } from "@/lib/follows-server";
import { formatDate } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The investor's dashboard home, rendered by /dashboard for investor accounts:
// tiles for following, the feed, the catalogue and settings, then the five
// newest updates from the startups they follow. Two queries: the follows,
// then the updates.

const LATEST_COUNT = 5;
const SECTION_ID = "latest-updates";

/** The investor's dashboard home: following, the updates feed, discover, settings. */
export function InvestorHome({ viewer }: { viewer: Viewer }) {
  return (
    <div>
      <AppPageHeader
        trail={[{ label: "dashboard" }]}
        title="Your startups"
        description="The startups you follow and their latest updates. Only you can see who you follow."
      />
      <Suspense fallback={<InvestorHomeSkeleton />}>
        <InvestorHomeBody viewerId={viewer.id} />
      </Suspense>
    </div>
  );
}

async function InvestorHomeBody({ viewerId }: { viewerId: string }) {
  const followed = await listFollowedStartupIds(viewerId);
  const feed = followed.ok ? await listFeed(followed.data, { limit: LATEST_COUNT }) : null;

  const count = followed.ok ? followed.data.length : null;
  const items = feed?.ok ? feed.data.items : null;
  const newest = items?.[0];

  return (
    <>
      <TileGrid label="Your dashboard" className="mt-10 lg:grid-cols-4">
        <Tile
          href="/dashboard/following"
          icon={Bookmark}
          label="Following"
          status={
            count === null
              ? "Couldn't load"
              : count === 0
                ? "Not following anyone yet"
                : `${count} ${count === 1 ? "startup" : "startups"}`
          }
          statusOn={Boolean(count)}
        />
        <Tile
          href="/dashboard/feed"
          icon={Newspaper}
          label="Updates"
          status={
            items === null ? (
              "Couldn't load"
            ) : newest ? (
              <>
                Latest <time dateTime={newest.created_at}>{formatDate(newest.created_at)}</time>
              </>
            ) : (
              "No updates yet"
            )
          }
          statusOn={Boolean(newest)}
        />
        <Tile href="/startups" icon={Compass} label="Discover" status="Browse the catalogue" />
        <Tile href="/dashboard/account" icon={Settings} label="Settings" status="Switch account type, sign out" />
      </TileGrid>

      <div className="mt-12">
        {items === null ? (
          <LoadError
            id={SECTION_ID}
            title="Latest updates"
            message="Updates from the startups you follow couldn't be loaded. Try again in a moment."
            retryHref="/dashboard"
          />
        ) : count === 0 ? (
          <EmptyState
            id={SECTION_ID}
            title="Latest updates"
            message="Follow startups in the catalogue and their progress updates will appear here."
            action={{ href: "/startups", label: "Browse startups" }}
          />
        ) : items.length === 0 ? (
          <EmptyState
            id={SECTION_ID}
            title="Latest updates"
            message="The startups you follow haven't posted any updates yet."
            action={{ href: "/startups", label: "Browse startups" }}
          />
        ) : (
          <AppSection
            id={SECTION_ID}
            title="Latest updates"
            meta="Newest first"
            bodyClassName="px-0 pb-0 pt-2 sm:px-0 sm:pb-0"
          >
            <ol className="divide-y divide-app-line">
              {items.map((item) => (
                <li key={item.id}>
                  <UpdateEntry item={item} excerpt />
                </li>
              ))}
            </ol>
            <p className="border-t border-app-line px-4 py-4 text-sm sm:px-5">
              <Link href="/dashboard/feed" className={cn(APP_LINK, "inline-flex items-center [@media(pointer:coarse)]:min-h-11")}>
                See all updates
              </Link>
            </p>
          </AppSection>
        )}
      </div>
    </>
  );
}
