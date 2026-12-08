import Link from "next/link";
import { APP_BUTTON, AppSection } from "@/components/app/ui";

// Error states for the founder pages (DESIGN.md §2.5: an empty or error state
// is a framed section with one sentence and one action). Their loading states
// are in skeletons.tsx.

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
