"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { setFollowing } from "@/app/actions/follows";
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

const STYLES = {
  marketing: {
    base: "inline-flex h-10 items-center gap-2 rounded-md px-4 [@media(pointer:coarse)]:h-11 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:opacity-60 aria-disabled:opacity-60",
    off: "bg-white text-[#04060b] hover:bg-white/90",
    on: "border border-amber-200/50 bg-amber-200/10 text-amber-50 hover:bg-amber-200/15",
    note: "text-sm text-zinc-400",
    error: "text-sm text-red-300",
  },
  app: {
    base: "inline-flex h-9 items-center gap-2 rounded-sm px-3 [@media(pointer:coarse)]:h-11 font-mono text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-gold disabled:opacity-60 aria-disabled:opacity-60",
    off: "bg-app-gold text-app-gold-ink hover:bg-app-gold/90",
    on: "border border-app-line-strong text-app-text hover:border-app-danger hover:text-app-danger",
    note: "font-mono text-xs text-app-faint",
    error: "text-sm text-app-danger",
  },
} as const;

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
  const s = STYLES[variant];
  const [following, setFollowingState] = useState(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const messageId = useId();

  if (viewer === "founder") return null;

  if (viewer === "signed-out" || viewer === "no-role") {
    const href = viewer === "signed-out" ? `/auth/login?next=${encodeURIComponent(returnTo)}` : "/dashboard";
    return (
      <Link href={href} className={cn(s.base, s.off, className)}>
        <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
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
        className={cn(s.base, following ? s.on : s.off)}
      >
        {following ? (
          <Check aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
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
