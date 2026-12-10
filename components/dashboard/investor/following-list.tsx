"use client";

import Link from "next/link";
import { useCallback, useId, useMemo, useState, useTransition } from "react";
import { setFollowing } from "@/app/actions/follows";
import { buttonClass } from "@/components/paper/button";
import { StartupFolder } from "@/components/paper/folder";
import folderStyles from "@/components/paper/folder.module.css";
import { FOCUS, META } from "@/components/paper/tokens";
import { EmptyState, FOLDER_GRID } from "@/components/dashboard/investor/states";
import { startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The startups an investor follows, as the catalogue's folders, each with
// Unfollow under it. An unfollowed folder stays where it was, faded and marked
// "Unfollowed", with "Follow again" on the same button, so a slip is one click
// to undo and focus never jumps. setFollowing() revalidates /dashboard, so the
// server sends a fresh list without that startup; the grid keeps the folders
// it started with for as long as the page is open (and takes in any new ones
// the server adds).

export function FollowingList({ startups }: { startups: FolderStartup[] }) {
  const [initial] = useState(startups);
  const [unfollowed, setUnfollowed] = useState<ReadonlySet<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");

  // The folders this page opened with (refreshed from the server where it
  // still has them), plus any it has since added, newest first.
  const shown = useMemo(() => {
    const known = new Set(initial.map((s) => s.id));
    const fresh = new Map(startups.map((s) => [s.id, s]));
    const added = startups.filter((s) => !known.has(s.id));
    return [...added, ...initial.map((s) => fresh.get(s.id) ?? s)];
  }, [initial, startups]);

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
      <EmptyState message="You're not following any startups yet." action={{ href: "/startups", label: "Browse startups" }} />
    );
  }

  return (
    <>
      <ul className={FOLDER_GRID}>
        {shown.map((startup, index) => (
          <FollowedFolder
            key={startup.id}
            startup={startup}
            index={index}
            following={!unfollowed.has(startup.id)}
            onChange={onChange}
          />
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  );
}

function FollowedFolder({
  startup,
  index,
  following,
  onChange,
}: {
  startup: FolderStartup;
  index: number;
  following: boolean;
  onChange: (id: string, following: boolean, message?: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const errorId = useId();
  const name = startup.name.trim() || "Untitled startup";

  const toggle = () => {
    // aria-disabled rather than disabled while saving, so focus stays on the button.
    if (pending) return;
    const next = !following;
    setError(null);
    onChange(startup.id, next);
    startTransition(async () => {
      const result = await setFollowing(startup.id, next);
      if (result.ok) {
        onChange(startup.id, next, next ? `Following ${name} again.` : `Unfollowed ${name}.`);
      } else {
        onChange(startup.id, !next);
        setError(result.error);
      }
    });
  };

  return (
    <li className="flex flex-col">
      {/*
        The folder as a link of our own rather than StartupFolder's: the
        catalogue's link keeps the scroll position (for its overlay), which
        would open the full-page dossier part way down.
      */}
      <Link
        href={startupHref(startup.slug)}
        className={cn(
          folderStyles.live,
          "flex flex-1 flex-col rounded-[3px] transition-opacity duration-120 ease-out",
          !following && "opacity-55",
          FOCUS,
          "focus-visible:outline-offset-4",
        )}
      >
        <StartupFolder startup={startup} href={null} index={index} priority={index < 3} className="flex-1" />
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={toggle}
          aria-disabled={pending || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(buttonClass({ variant: "secondary", size: "xs" }), "aria-disabled:border-solid aria-disabled:border-ink aria-disabled:text-ink aria-disabled:opacity-60")}
        >
          {following ? "Unfollow" : "Follow again"}
          <span className="sr-only"> {name}</span>
        </button>
        {!following && !error && <span className={META}>Unfollowed</span>}
      </div>
      <p id={errorId} aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </li>
  );
}
