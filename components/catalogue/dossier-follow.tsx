import { Suspense } from "react";
import { FollowButton } from "@/components/follow-button";
import { FollowControl } from "@/components/follow-control";
import { startupHref } from "@/lib/startups";

/**
 * The Follow control for a dossier: investors toggle it; signed-out visitors
 * get a Follow link to sign in and come back here. It reads the session, so it
 * streams in, with the signed-out link meanwhile. Unlisted startups can't be
 * followed (only their owner sees them), so they get none.
 */
export function DossierFollow({ startup }: { startup: { id: string; slug: string; name: string; listed: boolean } }) {
  if (!startup.listed) return null;
  const returnTo = startupHref(startup.slug);
  return (
    <Suspense
      fallback={
        <FollowButton
          startupId={startup.id}
          startupName={startup.name}
          viewer="signed-out"
          initialFollowing={false}
          returnTo={returnTo}
        />
      }
    >
      <FollowControl startupId={startup.id} startupName={startup.name} returnTo={returnTo} />
    </Suspense>
  );
}
