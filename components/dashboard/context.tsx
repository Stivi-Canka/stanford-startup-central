import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";

// Quiet Plex Mono context line for the Dashboard / Settings masthead:
// "<Display name or email>, <Account type>". Wrapped in <Suspense> so
// getViewer() (session cookie read) never blocks static shell prerendering
// under Next.js 16 cacheComponents.

async function ViewerContextText({ fallback }: { fallback?: string }) {
  const viewer = await getViewer();
  if (!viewer) return fallback ? <span>{fallback}</span> : null;
  const name = viewer.displayName?.trim() || viewer.email;
  const role = viewer.role ? roleLabel(viewer.role) : null;
  const parts = [name, role].filter(Boolean);
  if (parts.length === 0) return fallback ? <span>{fallback}</span> : null;
  return <span>{parts.join(", ")}</span>;
}

/** Masthead context line showing the signed-in user's name and account type. */
export function DashboardContext({ fallback = "Account" }: { fallback?: string }) {
  return (
    <Suspense fallback={<span className="inline-block h-5" aria-hidden="true" />}>
      <ViewerContextText fallback={fallback} />
    </Suspense>
  );
}
