import { AddStartup } from "@/components/catalogue/add-startup";
import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";

// The catalogue's empty, no-results and error states (DESIGN.md §6.15): one
// sentence and one action, printed on an empty folder's paper cover.

/** No startups are listed at all. */
export function EmptyCatalogue() {
  return <EmptyState art="folder" message="No startups listed yet." action={<AddStartup />} />;
}

/** Startups exist, but the search and filters match none. */
export function NoResults({ clearHref }: { clearHref: string }) {
  return (
    <EmptyState
      art="folder"
      message="No startups match."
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
