import { FollowButton, type FollowViewer } from "@/components/follow-button";
import { canFollow, getViewer, ownsStartup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * FollowButton with the viewer's state filled in on the server. Both students
 * and investors can follow startups; founders don't follow. Reads the session
 * cookie, so render it inside <Suspense> (a plain "Follow" link to sign in
 * makes a good fallback: <FollowButton viewer="signed-out" ... />).
 */
export async function FollowControl({
  startupId,
  startupName,
  returnTo,
  variant,
  className,
}: {
  startupId: string;
  startupName: string;
  returnTo: string;
  variant?: "marketing" | "app";
  className?: string;
}) {
  const viewer = await getViewer();
  let kind: FollowViewer = "signed-out";
  let following = false;
  if (viewer) {
    // A founder who also holds a student or investor role doesn't follow their own startup.
    if (canFollow(viewer) && !(viewer.roles.includes("founder") && (await ownsStartup(viewer.id, startupId)))) {
      // Students and investors share the same interactive Follow control.
      kind = "investor";
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("follows")
        .select("startup_id")
        .eq("follower_id", viewer.id)
        .eq("startup_id", startupId)
        .maybeSingle();
      if (error) console.error("Loading follow state failed:", error.code, error.message);
      following = Boolean(data);
    } else {
      kind = viewer.roles.includes("founder") ? "founder" : "no-role";
    }
  }
  return (
    <FollowButton
      startupId={startupId}
      startupName={startupName}
      viewer={kind}
      initialFollowing={following}
      returnTo={returnTo}
      variant={variant}
      className={className}
    />
  );
}
