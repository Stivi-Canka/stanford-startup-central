import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";

// The catalogue's empty, no-results and error states (DESIGN.md §6.12): one
// compact illustration and one way forward. The add action lives in the toolbar.

/** No startups are listed at all. */
export function EmptyCatalogue({ className }: { className?: string }) {
  return <EmptyState art="folder" title="No startups yet" message="Listed startups will appear here." className={className} />;
}

/** Startups exist, but the search and filters match none. */
export function NoResults({ clearHref, className }: { clearHref: string; className?: string }) {
  return (
    <EmptyState
      art="folder"
      title="No matches"
      message="Try a different search or fewer filters."
      className={className}
      action={
        // This goes away once the filters are cleared: focus continues from the search field.
        <FocusIntentLink href={clearHref} focus="search" className={buttonClass({ variant: "secondary" })}>
          Clear filters
        </FocusIntentLink>
      }
    />
  );
}

/** The catalogue query failed. `retryHref` reloads the same view. */
export function CatalogueError({ retryHref }: { retryHref: string }) {
  return (
    <div role="alert">
      <EmptyState
        art="folder"
        title="Couldn't load startups"
        message="Try again in a moment."
        action={
          // A plain link: a full reload retries the query.
          <a href={retryHref} className={buttonClass({ variant: "secondary" })}>
            Try again
          </a>
        }
      />
    </div>
  );
}
