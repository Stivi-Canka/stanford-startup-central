import { Suspense } from "react";
import { Announce } from "@/components/catalogue/announcer";
import { SortMenu } from "@/components/catalogue/controls";
import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { FOLDER_GRID } from "@/components/catalogue/grid";
import { FolderGrid } from "@/components/catalogue/folder-grid";
import { InviteFolderSlot } from "@/components/catalogue/invite-folder-slot";
import { CatalogueError, EmptyCatalogue, NoResults } from "@/components/catalogue/states";
import { buttonClass } from "@/components/paper/button";
import { StartupFolder } from "@/components/paper/folder";
import { META, SMALL } from "@/components/paper/tokens";
import {
  CATALOGUE_MAX_PAGE,
  CATALOGUE_PAGE_SIZE,
  catalogueHref,
  hasActiveFilters,
  parseCatalogueParams,
  type CatalogueSearchParams,
} from "@/lib/catalogue";
import { JsonLd, catalogueJsonLd } from "@/lib/json-ld";
import { getCatalogue, getCatalogueStats } from "@/lib/public-data";
import { cn } from "@/lib/utils";

/** While fewer folders than this are listed (and nothing is filtered), the grid ends with an invite folder. */
const SPARSE_BELOW = 6;

const plural = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "startup" : "startups"}`;
const num = (n: number) => n.toLocaleString("en-US");

/** The count above the grid: the figures, then a noun that phones leave to screen readers so the line stays one row. */
type Count = { figures: string; noun?: string };

/**
 * The results bar: count & Clear filters on the left (only when filtered or
 * paginated), Sort on the right. Always one row of the same height, so turning
 * a filter on or off never moves the folders.
 */
function ResultsLine({ count, clearHref }: { count: Count | null; clearHref: string | null }) {
  return (
    <div className="flex min-h-10 flex-nowrap items-center gap-x-2 border-b border-rule pb-2">
      {count && (
        <p className={cn(META, "min-w-0 truncate tabular-nums")}>
          {count.figures}
          {count.noun && <span className="max-sm:sr-only"> {count.noun}</span>}
        </p>
      )}
      {clearHref && (
        <FocusIntentLink href={clearHref} focus="search" className={buttonClass({ variant: "quiet", size: "xs", className: "shrink-0" })}>
          Clear filters
        </FocusIntentLink>
      )}
      <div className="-mr-2.5 ml-auto shrink-0">
        <Suspense fallback={null}>
          <SortMenu />
        </Suspense>
      </div>
    </div>
  );
}

/**
 * The folders for the URL's filters, read as anon through the shared cache
 * (getCatalogue): only listed startups, only the folder columns. "Show more"
 * is a link to the next page (?page=N renders N * 24 folders), so it works
 * without JavaScript. The unfiltered view also carries the catalogue's JSON-LD
 * and, while sparse, the invite folder.
 */
export async function CatalogueResults({
  searchParams,
  page,
}: {
  searchParams: Promise<CatalogueSearchParams>;
  /** The catalogue's name and description, for its structured data. */
  page: { name: string; description: string };
}) {
  const filters = parseCatalogueParams(await searchParams);
  const filtered = hasActiveFilters(filters);
  const [result, stats] = await Promise.all([
    getCatalogue(filters),
    filtered ? getCatalogueStats() : Promise.resolve(null),
  ]);

  if (!result.ok) return <CatalogueError retryHref={catalogueHref(filters)} />;

  const { startups, limit } = result;
  const total = result.total ?? startups.length;
  const clearHref = filtered ? catalogueHref({ sort: filters.sort }) : null;

  if (startups.length === 0) {
    // The bar stays (Sort included) so the rule under the controls doesn't jump;
    // the empty state's own action clears the filters.
    return (
      <div>
        <Announce key={catalogueHref(filters)} message={filtered ? "No startups match." : "No startups are listed yet."} />
        <ResultsLine count={null} clearHref={null} />
        {clearHref ? <NoResults clearHref={clearHref} className="border-t-0" /> : <EmptyCatalogue className="border-t-0" />}
      </div>
    );
  }

  const more = total > startups.length;
  const invite = !filtered && !more && startups.length < SPARSE_BELOW;
  const canShowMore = more && filters.page < CATALOGUE_MAX_PAGE;
  const shown = num(startups.length);

  // Only show a count line above the grid when filters are active or results
  // are paginated; the unfiltered total already lives in the masthead context.
  let count: Count | null = null;
  if (filtered) {
    if (more) {
      count = { figures: `${shown} of ${num(total)}`, noun: "matches" };
    } else if (stats && stats.startups >= total) {
      count = { figures: `${shown} of ${num(stats.startups)}`, noun: "startups" };
    } else {
      count = { figures: `${num(total)} ${total === 1 ? "match" : "matches"}` };
    }
  } else if (more) {
    count = { figures: `${shown} of ${num(total)}`, noun: "startups" };
  }

  const announcement = count ? `${[count.figures, count.noun].filter(Boolean).join(" ")}.` : `${plural(total)}.`;

  return (
    <div>
      {!filtered && <JsonLd data={catalogueJsonLd(page, startups)} />}
      <Announce key={catalogueHref(filters)} message={announcement} />
      <ResultsLine count={count} clearHref={clearHref} />
      <FolderGrid href={catalogueHref(filters)} className="mt-6">
        <ul className={FOLDER_GRID}>
          {startups.map((startup, index) => (
            <li key={startup.id}>
              <StartupFolder startup={startup} index={index} preload={index < 3} />
            </li>
          ))}
          {invite && <InviteFolderSlot index={startups.length} />}
        </ul>
      </FolderGrid>

      {more && (
        <div className="mt-12 flex justify-center text-center">
          {canShowMore ? (
            // Focus moves to the first new folder, since this link may not survive.
            <FocusIntentLink
              href={catalogueHref({ ...filters, page: filters.page + 1 })}
              focus="folder"
              folderIndex={startups.length}
              className={buttonClass({ variant: "secondary" })}
            >
              Show {num(Math.min(CATALOGUE_PAGE_SIZE, total - startups.length))} more
            </FocusIntentLink>
          ) : (
            <p className={cn(SMALL, "max-w-sm text-ink-2")}>First {num(limit)} shown. Narrow your search.</p>
          )}
        </div>
      )}
    </div>
  );
}
