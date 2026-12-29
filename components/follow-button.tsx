"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { setFollowing, type FollowNotes } from "@/app/actions/follows";
import { buttonClass } from "@/components/paper/button";
import { useToast } from "@/components/paper/toast";
import { reach } from "@/lib/reach";

/** Who is looking, as far as following goes. */
export type FollowViewer = "signed-out" | "member";

export type FollowButtonProps = {
  startupId: string;
  startupName: string;
  viewer: FollowViewer;
  /** Whether the viewer follows it now. */
  initialFollowing: boolean;
  /** Where to come back to after signing in, e.g. "/startups/acme". */
  returnTo: string;
  className?: string;
};

/**
 * Follow / Following for a startup, for any signed-in account: toggled in place
 * (optimistic, confirmed via toast, and reverted with a Retry toast if the
 * server refuses). Signed-out visitors get a "Follow" link to sign in and come
 * back.
 */
export function FollowButton({
  startupId,
  startupName,
  viewer,
  initialFollowing,
  returnTo,
  className,
}: FollowButtonProps) {
  const { toast, dismiss } = useToast();
  // The last toast this button showed: a new answer replaces it, so following
  // then unfollowing never leaves two contradictory toasts stacked.
  const toastRef = useRef<string | null>(null);
  const show = (options: Parameters<typeof toast>[0]) => {
    if (toastRef.current) dismiss(toastRef.current);
    toastRef.current = toast(options);
  };
  const [following, setFollowingState] = useState(initialFollowing);
  const [pending, startTransition] = useTransition();
  const pendingRef = useRef(false);
  // Unfollowing removes an investor's private notes with the follow: kept here,
  // so Undo (or following again) puts them back.
  const dropped = useRef<FollowNotes | null>(null);

  if (viewer === "signed-out") {
    return (
      <Link
        href={`/auth/login?next=${encodeURIComponent(returnTo)}`}
        className={buttonClass({ variant: "primary", size: "sm", className })}
      >
        <Plus aria-hidden="true" strokeWidth={1.5} />
        Follow
        <span className="sr-only"> {startupName}: sign in first</span>
      </Link>
    );
  }

  const runToggle = (next: boolean) => {
    // aria-disabled rather than disabled while saving: a disabled button drops
    // keyboard focus to <body>.
    if (pendingRef.current) return;
    pendingRef.current = true;
    setFollowingState(next);
    startTransition(async () => {
      const result = await reach(() => setFollowing(startupId, next, next ? dropped.current : null));
      pendingRef.current = false;
      if (!result.ok) {
        setFollowingState(!next);
        show({ message: result.error, tone: "danger", action: { label: "Retry", onClick: () => runToggle(next) } });
        return;
      }
      if (!next) {
        dropped.current = result.dropped;
        show(
          result.dropped
            ? {
                message: "Unfollowed. Your private notes went with it",
                tone: "ok",
                action: { label: "Undo", onClick: () => runToggle(true) },
              }
            : { message: "Unfollowed", tone: "ok" },
        );
        return;
      }
      dropped.current = null;
      if (result.restored) show({ message: `Following ${startupName}`, tone: "ok" });
      else show({ message: "Following again, but your notes couldn't be put back", tone: "danger" });
    });
  };

  return (
    <button
      type="button"
      onClick={() => runToggle(!following)}
      aria-disabled={pending || undefined}
      aria-busy={pending || undefined}
      aria-pressed={following}
      className={buttonClass({
        variant: following ? "secondary" : "primary",
        size: "sm",
        loading: pending,
        className,
      })}
    >
      {following ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Plus aria-hidden="true" strokeWidth={1.5} />}
      {following ? "Following" : "Follow"}
      <span className="sr-only"> {startupName}</span>
    </button>
  );
}
