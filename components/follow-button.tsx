"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { setFollowing } from "@/app/actions/follows";
import { buttonClass } from "@/components/paper/button";
import { cn } from "@/lib/utils";

/** Who is looking, as far as following goes. */
export type FollowViewer = "signed-out" | "investor" | "founder" | "no-role";

export type FollowButtonProps = {
  startupId: string;
  startupName: string;
  viewer: FollowViewer;
  /** Whether the viewer follows it now (investors only; false otherwise). */
  initialFollowing: boolean;
  /** Where to come back to after signing in, e.g. "/startups/acme". */
  returnTo: string;
  /** "marketing" on the dossier (DESIGN.md §1), "app" in the dashboards (§2). */
  variant?: "marketing" | "app";
  className?: string;
};

// Paper buttons (DESIGN.md §6.2, §6.10): Follow is the primary action (ink
// fill); Following is secondary with a check. The same in the dossier and the
// dashboards (`variant` is kept for callers and no longer changes the look).
const STYLE = {
  off: buttonClass({ size: "sm" }),
  on: buttonClass({ variant: "secondary", size: "sm" }),
  note: "font-mono text-xs leading-4 text-ink-3",
  error: "text-sm leading-5 text-danger",
};

/**
 * Follow / Following for a startup. Investors toggle it in place (optimistic,
 * reverted with a message if the server refuses). Signed-out visitors get a
 * "Follow" link to sign in and come back. Accounts without a type are sent to
 * the dashboard to pick one. Founders don't follow, so nothing renders.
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
  const s = STYLE;
  const [following, setFollowingState] = useState(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const messageId = useId();

  if (viewer === "founder") return null;

  if (viewer === "signed-out" || viewer === "no-role") {
    const href = viewer === "signed-out" ? `/auth/login?next=${encodeURIComponent(returnTo)}` : "/dashboard";
    return (
      <Link href={href} className={cn(s.off, className)}>
        <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
        Follow
        <span className="sr-only">
          {viewer === "signed-out" ? ` ${startupName}: sign in first` : ` ${startupName}: choose an account type first`}
        </span>
      </Link>
    );
  }

  const toggle = () => {
    // aria-disabled rather than disabled while saving: a disabled button drops
    // keyboard focus to <body>.
    if (pending) return;
    const next = !following;
    setError(null);
    setFollowingState(next);
    startTransition(async () => {
      const result = await setFollowing(startupId, next);
      if (!result.ok) {
        setFollowingState(!next);
        setError(result.error);
      }
    });
  };

  return (
    <span className={cn("inline-flex flex-col items-start gap-1.5", className)}>
      <button
        type="button"
        onClick={toggle}
        aria-disabled={pending || undefined}
        aria-pressed={following}
        aria-describedby={error ? messageId : undefined}
        className={following ? s.on : s.off}
      >
        {following ? (
          <Check aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
        ) : (
          <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
        )}
        {following ? "Following" : "Follow"}
        <span className="sr-only"> {startupName}</span>
      </button>
      <span id={messageId} aria-live="polite" className={error ? s.error : "sr-only"}>
        {error}
      </span>
    </span>
  );
}
