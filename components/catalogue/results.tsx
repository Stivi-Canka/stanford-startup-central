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
import { META } from "@/components/paper/tokens";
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

/** The results bar: count & Clear filters on the left (only when filtered or paginated), Sort on the right. */
function ResultsLine({ line, clearHref }: { line: string | null; clearHref: string | null }) {
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 border-b border-rule pb-2">
      {line && <p className={cn(META, "tabular-nums")}>{line}</p>}
      {clearHref && (
        <FocusIntentLink href={clearHref} focus="search" className={buttonClass({ variant: "quiet", size: "xs" })}>
          Clear filters
        </FocusIntentLink>
      )}
      <div className="-mr-2.5 ml-auto">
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
    return (
      <div>
        <Announce key={catalogueHref(filters)} message={filtered ? "No startups match." : "No startups are listed yet."} />
        {clearHref ? <NoResults clearHref={clearHref} /> : <EmptyCatalogue />}
      </div>
    );
  }

  const more = total > startups.length;
  const invite = !filtered && !more && startups.length < SPARSE_BELOW;
  const canShowMore = more && filters.page < CATALOGUE_MAX_PAGE;
  const shown = startups.length.toLocaleString("en-US");

  // Only show a count line above the grid when filters are active or results
  // are paginated; the unfiltered total already lives in the masthead context.
  let line: string | null = null;
  if (filtered) {
    if (more) {
      line = `Showing ${shown} of ${total.toLocaleString("en-US")} matching startups`;
    } else if (stats && stats.startups >= total) {
      line = `Showing ${shown} of ${stats.startups.toLocaleString("en-US")}`;
    } else {
      line = `${total.toLocaleString("en-US")} ${total === 1 ? "match" : "matches"}`;
    }
  } else if (more) {
    line = `Showing ${shown} of ${total.toLocaleString("en-US")}`;
  }

  const announcement = line ? `${line}.` : `${plural(total)}.`;

  return (
    <div>
      {!filtered && <JsonLd data={catalogueJsonLd(page, startups)} />}
      <Announce key={catalogueHref(filters)} message={announcement} />
      <ResultsLine line={line} clearHref={clearHref} />
      <FolderGrid href={catalogueHref(filters)} className="mt-6">
        <ul className={FOLDER_GRID}>
          {startups.map((startup, index) => (
            <li key={startup.id}>
              <StartupFolder startup={startup} index={index} preload={index < 3} />
            </li>
          ))}
          {invite && <InviteFolderSlot />}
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
              Show {Math.min(CATALOGUE_PAGE_SIZE, total - startups.length).toLocaleString("en-US")} more
            </FocusIntentLink>
          ) : (
            <p className={cn(META, "max-w-sm")}>First {limit.toLocaleString("en-US")} shown. Search for more.</p>
          )}
        </div>
      )}
    </div>
  );
}
