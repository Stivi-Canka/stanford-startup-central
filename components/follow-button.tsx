"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { setFollowing } from "@/app/actions/follows";
import { buttonClass } from "@/components/paper/button";
import { useToast } from "@/components/paper/toast";
import { cn } from "@/lib/utils";

/** Who is looking, as far as following goes. */
export type FollowViewer = "signed-out" | "investor" | "founder" | "no-role";

export type FollowButtonProps = {
  startupId: string;
  startupName: string;
  viewer: FollowViewer;
  /** Whether the viewer follows it now (investors/students only; false otherwise). */
  initialFollowing: boolean;
  /** Where to come back to after signing in, e.g. "/startups/acme". */
  returnTo: string;
  /** Kept for callers; unified M1 paper styling applies everywhere. */
  variant?: "marketing" | "app";
  className?: string;
};

/**
 * Follow / Following for a startup. Students and investors toggle it in place
 * (optimistic, confirmed via toast, and reverted with a Retry toast if the
 * server refuses). Signed-out visitors get a "Follow" link to sign in and come
 * back. Accounts without a type are sent to the dashboard to pick one. Founders
 * don't follow, so nothing renders.
 */
export function FollowButton({
  startupId,
  startupName,
  viewer,
  initialFollowing,
  returnTo,
  variant = "marketing",
  className,
}: FollowButtonProps) {
  void variant;
  const { toast, dismiss } = useToast();
  // The last toast this button showed: a new answer replaces it, so following
  // then unfollowing never leaves two contradictory toasts stacked.
  const toastRef = useRef<string | null>(null);
  const show = (options: Parameters<typeof toast>[0]) => {
    if (toastRef.current) dismiss(toastRef.current);
    toastRef.current = toast(options);
  };
  const [following, setFollowingState] = useState(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const pendingRef = useRef(false);
  const messageId = useId();

  if (viewer === "founder") return null;

  if (viewer === "signed-out" || viewer === "no-role") {
    const href = viewer === "signed-out" ? `/auth/login?next=${encodeURIComponent(returnTo)}` : "/dashboard";
    return (
      <Link href={href} className={buttonClass({ variant: "primary", size: "sm", className })}>
        <Plus aria-hidden="true" strokeWidth={1.5} />
        Follow
        <span className="sr-only">
          {viewer === "signed-out" ? ` ${startupName}: sign in first` : ` ${startupName}: choose an account type first`}
        </span>
      </Link>
    );
  }

  const runToggle = (next: boolean) => {
    // aria-disabled rather than disabled while saving: a disabled button drops
    // keyboard focus to <body>.
    if (pendingRef.current) return;
    pendingRef.current = true;
    setError(null);
    setFollowingState(next);
    startTransition(async () => {
      try {
        const result = await setFollowing(startupId, next);
        if (!result.ok) {
          setFollowingState(!next);
          setError(result.error);
          show({
            message: result.error,
            tone: "danger",
            action: {
              label: "Retry",
              onClick: () => runToggle(next),
            },
          });
          return;
        }
        show({
          message: next ? `Following ${startupName}` : "Unfollowed",
          tone: "ok",
        });
      } catch {
        setFollowingState(!next);
        const fallbackError = "Couldn't update follow status. Try again.";
        setError(fallbackError);
        show({
          message: fallbackError,
          tone: "danger",
          action: {
            label: "Retry",
            onClick: () => runToggle(next),
          },
        });
      } finally {
        pendingRef.current = false;
      }
    });
  };

  return (
    <span className={cn("inline-flex flex-col items-start gap-1.5", className)}>
      <button
        type="button"
        onClick={() => runToggle(!following)}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        aria-pressed={following}
        aria-describedby={error ? messageId : undefined}
        className={buttonClass({
          variant: following ? "secondary" : "primary",
          size: "sm",
          loading: pending,
        })}
      >
        {following ? (
          <Check aria-hidden="true" strokeWidth={1.5} />
        ) : (
          <Plus aria-hidden="true" strokeWidth={1.5} />
        )}
        {following ? "Following" : "Follow"}
        <span className="sr-only"> {startupName}</span>
      </button>
      <span id={messageId} aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </span>
    </span>
  );
}
