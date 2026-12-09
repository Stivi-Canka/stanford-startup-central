import { AddStartup } from "@/components/catalogue/add-startup";
import { DotPatch } from "@/components/catalogue/dot-patch";
import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { CAT_BUTTON_SECONDARY, FOLDER_FRONT } from "@/components/catalogue/styles";
import { cn } from "@/lib/utils";

// The catalogue's empty, no-results and error states: one short line, one
// action and a small patch of halftone, on pressboard.

const PANEL = cn(FOLDER_FRONT, "flex flex-col items-center rounded-[4px] px-6 py-14 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.09)] sm:py-16");

/** No startups are listed at all. */
export function EmptyCatalogue() {
  return (
    <div className={PANEL}>
      <DotPatch />
      <h2 className="mt-6 text-lg font-semibold tracking-tight text-[#f5ecd6]">No startups listed yet</h2>
      <AddStartup className="mt-6" />
    </div>
  );
}

/** Startups exist, but the search and filters match none. */
export function NoResults({ clearHref }: { clearHref: string }) {
  return (
    <div className={PANEL}>
      <DotPatch />
      <h2 className="mt-6 text-lg font-semibold tracking-tight text-[#f5ecd6]">No startups match</h2>
      {/* This panel goes away once the filters are cleared: focus continues from the search field. */}
      <FocusIntentLink href={clearHref} focus="search" className={cn(CAT_BUTTON_SECONDARY, "mt-6")}>
        Clear filters
      </FocusIntentLink>
    </div>
  );
}

/** The catalogue query failed. `retryHref` reloads the same view. */
export function CatalogueError({ retryHref }: { retryHref: string }) {
  return (
    <div role="alert" className={PANEL}>
      <DotPatch className="opacity-60" />
      <h2 className="mt-6 text-lg font-semibold tracking-tight text-[#f5ecd6]">Couldn&apos;t load startups</h2>
      {/* A plain link: a full reload retries the query. */}
      <a href={retryHref} className={cn(CAT_BUTTON_SECONDARY, "mt-6")}>
        Try again
      </a>
    </div>
  );
}
