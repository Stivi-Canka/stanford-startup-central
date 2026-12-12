import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";

// The catalogue's empty, no-results and error states (DESIGN.md §6.12): one
// compact illustration and one way forward. The add action lives in the toolbar.

/** No startups are listed at all. */
export function EmptyCatalogue() {
  return <EmptyState art="folder" title="No listings yet" message="Check back for the first startup from the community." />;
}

/** Startups exist, but the search and filters match none. */
export function NoResults({ clearHref }: { clearHref: string }) {
  return (
    <EmptyState
      art="folder"
      title="No matching startups"
      message="Try a different name or clear your filters."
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
        message="Couldn't load startups."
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
