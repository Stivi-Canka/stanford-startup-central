import Link from "next/link";
import { APP_BUTTON, AppSection } from "@/components/app/ui";

// Loading and error states for the founder pages (DESIGN.md §2.6: static
// blocks, no shimmer; §2.5: an empty or error state is a framed section with
// one sentence and one action).

/** A static stand-in for a form or list while it loads. */
export function FounderSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="mt-10">
      <div aria-hidden="true" className="grid gap-8">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="rounded-sm border border-app-line p-5">
            <div className="h-3 w-24 rounded-sm bg-app-raised" />
            <div className="mt-5 h-10 w-full rounded-sm bg-app-surface" />
            <div className="mt-4 h-10 w-2/3 rounded-sm bg-app-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A query failed: say so, and offer to load the page again. */
export function LoadError({ what, retryHref }: { what: string; retryHref: string }) {
  return (
    <AppSection as="div" title="Couldn't load" className="mt-10" bodyClassName="grid justify-items-start gap-4 pt-6">
      <p role="alert" className="text-sm text-app-muted">
        Couldn&apos;t load {what}. Check your connection, then try again.
      </p>
      {/* A full page load, so the data is fetched afresh. */}
      <a href={retryHref} className={APP_BUTTON.secondary}>
        Try again
      </a>
    </AppSection>
  );
}

/** Something the founder asked for isn't there (e.g. a deleted update). */
export function Missing({ message, href, action }: { message: string; href: string; action: string }) {
  return (
    <AppSection as="div" title="Not found" className="mt-10" bodyClassName="grid justify-items-start gap-4 pt-6">
      <p className="text-sm text-app-muted">{message}</p>
      <Link href={href} className={APP_BUTTON.secondary}>
        {action}
      </Link>
    </AppSection>
  );
}
