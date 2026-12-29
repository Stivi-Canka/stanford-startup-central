"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useCallback, useId, useMemo, useState, useTransition } from "react";
import { setFollowing, type FollowNotes } from "@/app/actions/follows";
import { EmptyState, FOLDER_GRID, FOLDER_ITEM, FOLDER_ROWS } from "@/components/dashboard/investor/states";
import { Button } from "@/components/paper/button";
import { StartupFolder } from "@/components/paper/folder";
import folderStyles from "@/components/paper/folder.module.css";
import { META } from "@/components/paper/tokens";
import { NotesPanel } from "@/components/intro/notes-panel";
import { reach } from "@/lib/reach";
import { startupHref } from "@/lib/startups";
import type { FollowedFolder as FollowedStartup } from "./following-data";
import { cn } from "@/lib/utils";

// The startups an investor follows, as the catalogue's folders, each with a
// quiet "Following" under it that reads "Unfollow" on hover or focus. An
// unfollowed folder stays where it was, faded and marked "Unfollowed", with
// "Follow again" on the same button, so a slip is one click to undo and focus
// never jumps.

export function FollowingList({ startups, notes = false }: { startups: FollowedStartup[]; notes?: boolean }) {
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
      <EmptyState
        title="Nothing followed yet"
        message="Follow a startup to see it here."
        action={{ href: "/startups", label: "Browse startups" }}
      />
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
            notes={notes}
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
  notes,
}: {
  startup: FollowedStartup;
  notes: boolean;
  index: number;
  following: boolean;
  onChange: (id: string, following: boolean, message?: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Unfollowing removes the private notes with the follow: kept here, so
  // "Follow again" puts them back.
  const [dropped, setDropped] = useState<FollowNotes | null>(null);
  const errorId = useId();
  const name = startup.name.trim() || "Untitled startup";

  const toggle = () => {
    // Keep focus on the button while saving rather than removing it from tab order.
    if (pending) return;
    const next = !following;
    setError(null);
    onChange(startup.id, next);
    startTransition(async () => {
      const result = await reach(() => setFollowing(startup.id, next, next ? dropped : null));
      if (result.ok) {
        if (!next) setDropped(result.dropped);
        else if (!result.restored) setError("Couldn't put your notes back. Save them again.");
        const message = next ? `Following ${name} again.` : `Unfollowed ${name}.`;
        onChange(startup.id, next, message);
      } else {
        onChange(startup.id, !next);
        setError(result.error);
      }
    });
  };

  return (
    <li className={FOLDER_ITEM}>
      {/*
        The folder as a link of our own rather than StartupFolder's: the
        catalogue's link keeps the scroll position (for its overlay), which
        would open the full-page dossier part way down. It takes the
        catalogue's hover, hit area (the folder only, not the space beside a
        shorter tab) and gold ring round the folder's body.
      */}
      <Link
        href={startupHref(startup.slug)}
        className={cn(
          folderStyles.live,
          FOLDER_ROWS,
          "pointer-events-none transition-opacity duration-120 ease-out focus-visible:outline-none",
          "[&:focus-visible>*>:last-child]:rounded-paper [&:focus-visible>*>:last-child]:[outline-style:solid] [&:focus-visible>*>:last-child]:outline-2 [&:focus-visible>*>:last-child]:outline-offset-4 [&:focus-visible>*>:last-child]:outline-gold-ink",
          !following && "opacity-55",
        )}
      >
        <StartupFolder
          startup={startup}
          href={null}
          index={index}
          preload={index < 2}
          nameAs="h3"
          className={cn(FOLDER_ROWS, folderStyles.hit)}
        />
      </Link>
      <div>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            variant={following ? "quiet" : "secondary"}
            size="xs"
            onClick={toggle}
            aria-disabled={pending || undefined}
            aria-busy={pending || undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              "group",
              following && "-ml-2.5",
              pending && "cursor-wait aria-disabled:border-solid aria-disabled:border-ink aria-disabled:text-ink aria-disabled:opacity-75",
              pending && following && "aria-disabled:border-transparent",
            )}
          >
            {following ? (
              <>
                {/* Both labels share one cell, so the button keeps its width when they swap. */}
                <span aria-hidden="true" className="inline-grid">
                  <span className="col-start-1 row-start-1 inline-flex items-center gap-1.5 group-hover:invisible group-focus-visible:invisible">
                    <Check strokeWidth={1.5} />
                    Following
                  </span>
                  <span className="invisible col-start-1 row-start-1 text-center group-hover:visible group-focus-visible:visible">
                    Unfollow
                  </span>
                </span>
                {/* The accessible name starts with the visible label ("Following"), so voice control finds it. */}
                <span className="sr-only">Following {name}. Unfollow</span>
              </>
            ) : (
              <>
                Follow again<span className="sr-only"> {name}</span>
              </>
            )}
          </Button>
          {!following && !error && <span className={META}>Unfollowed</span>}
        </div>
        {!following && dropped && !error && (
          <p className="mt-2 text-sm leading-5 text-ink-2">Your private notes went with it. Follow again to keep them.</p>
        )}
        <p id={errorId} aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
          {error}
        </p>
        {notes && following && (
          <NotesPanel
            startupId={startup.id}
            initialNote={dropped ? dropped.note : startup.followNote}
            initialStage={dropped ? dropped.stage : startup.followStage}
            className="mt-3"
          />
        )}
      </div>
    </li>
  );
}
