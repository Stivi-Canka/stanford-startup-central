import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { FollowingList } from "@/components/dashboard/investor/following-list";
import { listFollowedFolders } from "@/components/dashboard/investor/following-data";
import { EmptyState, FEED_PATH, LoadError } from "@/components/dashboard/investor/states";
import { UpdateEntry } from "@/components/dashboard/investor/update-entry";
import { FEED_PAGE_SIZE, listFeed, listFollowedStartupIds } from "@/lib/follows-server";

// The two tabs' content, shared by /dashboard (Following) and the tab pages.
// Both read the session (the follows are private), so render them inside
// <Suspense>, after the caller has checked the viewer is an investor.

/** The feed's "Show older" link: ?before=<created_at of the last update shown>. */
export const olderHref = (cursor: string) => `${FEED_PATH}?before=${encodeURIComponent(cursor)}`;

/** Following: the followed startups as folders, each with Unfollow. One query. */
export async function FollowingView({ viewerId, retryHref }: { viewerId: string; retryHref: string }) {
  const follows = await listFollowedFolders(viewerId);
  return (
    <section aria-labelledby="following-title">
      <h2 id="following-title" className="sr-only">
        Following
      </h2>
      {follows.ok ? (
        <FollowingList startups={follows.data} />
      ) : (
        <LoadError message="Couldn't load the startups you follow." retryHref={retryHref} />
      )}
    </section>
  );
}

/**
 * Feed: updates from the followed startups, newest first, 20 a page, older
 * than `before` when given. Two queries: the follows, then the updates.
 */
export async function FeedView({ viewerId, before }: { viewerId: string; before: string | null }) {
  const here = before ? olderHref(before) : FEED_PATH;
  return (
    <section aria-labelledby="feed-title">
      <h2 id="feed-title" className="sr-only">
        {before ? "Older updates" : "Feed"}
      </h2>
      <FeedBody viewerId={viewerId} before={before} here={here} />
    </section>
  );
}

async function FeedBody({ viewerId, before, here }: { viewerId: string; before: string | null; here: string }) {
  const followed = await listFollowedStartupIds(viewerId);
  if (!followed.ok) return <LoadError message="Couldn't load the startups you follow." retryHref={here} />;
  if (followed.data.length === 0) {
    return (
      <EmptyState
        title="Your feed is empty"
        message="Updates from the startups you follow show up here, newest first."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  }

  const feed = await listFeed(followed.data, { before, limit: FEED_PAGE_SIZE });
  if (!feed.ok) return <LoadError message="Couldn't load updates." retryHref={here} />;

  const { items, olderBefore } = feed.data;
  if (items.length === 0) {
    return before ? (
      <EmptyState message="No older updates." action={{ href: FEED_PATH, label: "Newest updates" }} />
    ) : (
      <EmptyState
        title="No updates yet"
        message="The startups you follow haven't posted an update yet."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  }

  return (
    <div className="max-w-[880px]">
      <ol className="divide-y divide-rule border-b border-rule">
        {items.map((item) => (
          <li key={item.id}>
            <UpdateEntry item={item} />
          </li>
        ))}
      </ol>

      {(before || olderBefore) && (
        <nav aria-label="More updates" className="mt-8 flex flex-wrap items-center gap-3">
          {olderBefore && (
            <Link href={olderHref(olderBefore)} className={buttonClass({ variant: "secondary" })}>
              Show older
            </Link>
          )}
          {before && (
            <Link href={FEED_PATH} className={buttonClass({ variant: "quiet" })}>
              Newest updates
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
