"use client";

import Link from "next/link";
import { useCallback, useId, useMemo, useState, useTransition } from "react";
import { setFollowing } from "@/app/actions/follows";
import { APP_BUTTON, APP_FOCUS, APP_LINK, AppSection, StatusLine } from "@/components/app/ui";
import { EmptyState } from "@/components/dashboard/investor/states";
import { StartupEmblem } from "@/components/startups/emblem";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The startups an investor follows (/dashboard/following), with Unfollow on
// each row. An unfollowed row stays where it was, marked "Unfollowed", with
// "Follow again" on the same button, so a slip is one click to undo and focus
// never jumps. setFollowing() revalidates /dashboard, so the server sends a
// fresh list without that startup; the list keeps the rows it started with
// for as long as the page is open (and takes in any new ones the server adds).

export type FollowingRowData = {
  id: string;
  slug: string;
  name: string;
  oneLiner: string;
  /** The stage's label ("Seed"), or null when not set. */
  stage: string | null;
  logoPath: string | null;
  /** The newest update: null when there's none, undefined when it couldn't be loaded. */
  latest: { title: string; createdAt: string; dateLabel: string } | null | undefined;
};

const SECTION_ID = "following-list";

export function FollowingList({ rows, latestFailed = false }: { rows: FollowingRowData[]; latestFailed?: boolean }) {
  const [initial] = useState(rows);
  const [unfollowed, setUnfollowed] = useState<ReadonlySet<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");

  // The rows this page opened with (refreshed from the server where it still
  // has them), plus any it has since added, newest first.
  const shown = useMemo(() => {
    const known = new Set(initial.map((r) => r.id));
    const fresh = new Map(rows.map((r) => [r.id, r]));
    const added = rows.filter((r) => !known.has(r.id));
    return [...added, ...initial.map((r) => fresh.get(r.id) ?? r)];
  }, [initial, rows]);

  const onChange = useCallback((id: string, following: boolean, message?: string) => {
    setUnfollowed((prev) => {
      const next = new Set(prev);
      if (following) next.delete(id);
      else next.add(id);
      return next;
    });
    if (message) setAnnouncement(message);
  }, []);

  if (shown.length === 0) {
    return (
      <EmptyState
        id={SECTION_ID}
        title="Startups"
        message="You aren't following any startups yet. Follow startups in the catalogue to track their progress here."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  }

  const count = shown.filter((r) => !unfollowed.has(r.id)).length;

  return (
    <AppSection
      id={SECTION_ID}
      title="Startups"
      meta={`${count} followed`}
      bodyClassName="px-0 pb-0 pt-2 sm:px-0 sm:pb-0"
    >
      {latestFailed && (
        <p className="border-b border-app-line px-4 pb-4 pt-2 text-sm text-app-danger sm:px-5">
          Latest updates couldn&apos;t be loaded. Refresh the page to try again.
        </p>
      )}
      <ul className="divide-y divide-app-line">
        {shown.map((row) => (
          <FollowingRow key={row.id} row={row} onChange={onChange} />
        ))}
      </ul>
      <p className="border-t border-app-line px-4 py-4 text-sm text-app-muted sm:px-5">
        <Link href="/startups" className={APP_LINK}>
          Browse startups
        </Link>{" "}
        to find more to follow.
      </p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </AppSection>
  );
}

function FollowingRow({
  row,
  onChange,
}: {
  row: FollowingRowData;
  onChange: (id: string, following: boolean, message?: string) => void;
}) {
  const [following, setFollowingState] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const errorId = useId();

  const toggle = () => {
    // aria-disabled rather than disabled while saving, so focus stays on the button.
    if (pending) return;
    const next = !following;
    setError(null);
    setFollowingState(next);
    onChange(row.id, next);
    startTransition(async () => {
      const result = await setFollowing(row.id, next);
      if (result.ok) {
        onChange(row.id, next, next ? `Following ${row.name} again.` : `Unfollowed ${row.name}.`);
      } else {
        setFollowingState(!next);
        onChange(row.id, !next);
        setError(result.error);
      }
    });
  };

  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:px-5">
      {/* The name is right beside it, so the logo's alt text would only repeat it. */}
      <span aria-hidden="true" className="flex">
        <StartupEmblem id={row.id} name={row.name} logoPath={row.logoPath} size={40} className="rounded-sm" />
      </span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Link
            href={startupHref(row.slug)}
            className={cn(
              "break-words rounded-sm text-[15px] font-medium underline decoration-app-line-strong underline-offset-4 transition-colors hover:decoration-app-gold",
              following ? "text-app-text" : "text-app-muted",
              APP_FOCUS,
            )}
          >
            {row.name}
          </Link>
          {row.stage && (
            <span className="font-mono text-xs text-app-faint">
              <span className="sr-only">Stage: </span>
              {row.stage}
            </span>
          )}
        </div>
        <p className="mt-1 max-w-prose break-words text-sm leading-relaxed text-app-muted">{row.oneLiner}</p>
        <LatestUpdateLine latest={row.latest} />
      </div>

      <div className="col-start-2 flex flex-col items-start gap-2 sm:col-start-3 sm:row-start-1 sm:items-end">
        <button
          type="button"
          onClick={toggle}
          aria-disabled={pending || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            APP_BUTTON.secondary,
            "h-9 px-3 font-mono text-xs aria-disabled:opacity-60 [@media(pointer:coarse)]:h-11",
          )}
        >
          {following ? "Unfollow" : "Follow again"}
          <span className="sr-only"> {row.name}</span>
        </button>
        {!following && !error && <StatusLine>Unfollowed</StatusLine>}
        <p id={errorId} className={error ? "max-w-56 text-sm text-app-danger sm:text-right" : "sr-only"} aria-live="polite">
          {error}
        </p>
      </div>
    </li>
  );
}

function LatestUpdateLine({ latest }: { latest: FollowingRowData["latest"] }) {
  if (latest === undefined) return null;
  if (latest === null) {
    return (
      <p className="mt-3">
        <StatusLine>No updates yet</StatusLine>
      </p>
    );
  }
  return (
    <div className="mt-3 border-l border-app-line pl-3">
      <p className="font-mono text-xs text-app-faint">
        Latest update <time dateTime={latest.createdAt}>{latest.dateLabel}</time>
      </p>
      <p className="mt-1 break-words text-sm text-app-text">{latest.title}</p>
    </div>
  );
}
