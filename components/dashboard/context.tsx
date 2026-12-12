import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";

// Quiet Plex Mono context line for the Dashboard / Settings masthead:
// "<Display name>, <Account type>", or just the account type when there's no
// display name (an email address is never shown as a name). Wrapped in <Suspense> so
// getViewer() (session cookie read) never blocks static shell prerendering
// under Next.js 16 cacheComponents.

async function ViewerContextText({ fallback }: { fallback?: string }) {
  const viewer = await getViewer();
  if (!viewer) return fallback ? <span>{fallback}</span> : null;
  const name = viewer.displayName?.trim() || null;
  const role = viewer.role ? roleLabel(viewer.role) : null;
  if (!name) return <span>{role || fallback}</span>;
  return (
    <span className="flex min-w-0 items-center">
      <span className="truncate">{name}</span>
      {role && <span className="shrink-0 whitespace-pre">, {role}</span>}
    </span>
  );
}

/** Masthead context line showing the signed-in user's name and account type. */
export function DashboardContext({ fallback = "Account" }: { fallback?: string }) {
  return (
    <Suspense fallback={<span className="inline-block h-5" aria-hidden="true" />}>
      <ViewerContextText fallback={fallback} />
    </Suspense>
  );
}
