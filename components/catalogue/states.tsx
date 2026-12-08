import { AddStartup } from "@/components/catalogue/add-startup";
import { DotPatch } from "@/components/catalogue/dot-patch";
import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { CAT_BUTTON_SECONDARY, FOLDER_FRONT } from "@/components/catalogue/styles";
import { cn } from "@/lib/utils";

// The catalogue's empty, no-results and error states (DESIGN.md §1.5): one
// line saying what's missing, one action, and a small patch of halftone, on
// the folder's own dark surface.

const PANEL = cn(FOLDER_FRONT, "flex flex-col items-center rounded-md px-6 py-14 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] sm:py-16");

/** No startups are listed at all. */
export function EmptyCatalogue() {
  return (
    <div className={PANEL}>
      <DotPatch />
      <h2 className="mt-6 text-lg font-semibold tracking-tight text-white">No startups are listed yet</h2>
      <p className="mt-2 max-w-sm text-zinc-300">Founders from the Stanford Founders Club community can add theirs in a few minutes.</p>
      <AddStartup className="mt-6" />
    </div>
  );
}

/** Startups exist, but the search and filters match none. */
export function NoResults({ clearHref }: { clearHref: string }) {
  return (
    <div className={PANEL}>
      <DotPatch />
      <h2 className="mt-6 text-lg font-semibold tracking-tight text-white">No startups match</h2>
      <p className="mt-2 max-w-sm text-zinc-300">Try a different search, or fewer filters.</p>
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
      <h2 className="mt-6 text-lg font-semibold tracking-tight text-white">Couldn&apos;t load startups</h2>
      <p className="mt-2 max-w-sm text-zinc-300">The list didn&apos;t load. Try again in a moment.</p>
      {/* A plain link: a full reload retries the query. */}
      <a href={retryHref} className={cn(CAT_BUTTON_SECONDARY, "mt-6")}>
        Try again
      </a>
    </div>
  );
}
