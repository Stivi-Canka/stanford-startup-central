import { META_BG } from "@/components/archive/tokens";
import { Announce } from "@/components/catalogue/announcer";
import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { FolderGrid } from "@/components/catalogue/folder-grid";
import { CatalogueError, EmptyCatalogue, NoResults } from "@/components/catalogue/states";
import { CAT_BUTTON_SECONDARY, FOLDER_GRID } from "@/components/catalogue/styles";
import { StartupFolder } from "@/components/startups/folder";
import {
  CATALOGUE_MAX_PAGE,
  CATALOGUE_PAGE_SIZE,
  catalogueHref,
  fetchCatalogue,
  hasActiveFilters,
  parseCatalogueParams,
  type CatalogueSearchParams,
} from "@/lib/catalogue";
import { createPublicClient } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";

const plural = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "startup" : "startups"}`;

/**
 * The folders for the URL's filters, read as anon (no cookies): only listed
 * startups, only the folder columns. "Show more" is a link to the next page
 * (?page=N renders N * 24 folders), so it works without JavaScript.
 */
export async function CatalogueResults({ searchParams }: { searchParams: Promise<CatalogueSearchParams> }) {
  const filters = parseCatalogueParams(await searchParams);
  const supabase = await createPublicClient();
  const result = await fetchCatalogue(supabase, filters);

  if (!result.ok) return <CatalogueError retryHref={catalogueHref(filters)} />;

  const { startups, limit } = result;
  const total = result.total ?? startups.length;
  const filtered = hasActiveFilters(filters);

  if (startups.length === 0) {
    return (
      <div className="pt-3">
        <Announce key={catalogueHref(filters)} message={filtered ? "No startups match." : "No startups are listed yet."} />
        {filtered ? <NoResults clearHref={catalogueHref({ sort: filters.sort })} /> : <EmptyCatalogue />}
      </div>
    );
  }

  const more = total > startups.length;
  const canShowMore = more && filters.page < CATALOGUE_MAX_PAGE;
  const summary = filtered ? `${plural(total)} match` : plural(total);
  const shown = startups.length.toLocaleString("en-US");
  const line = !more
    ? summary
    : filtered
      ? `Showing ${shown} of ${total.toLocaleString("en-US")} matching startups`
      : `Showing ${shown} of ${plural(total)}`;

  return (
    <div>
      <Announce key={catalogueHref(filters)} message={`${line}.`} />
      <p className={cn(META_BG, "flex h-11 items-center")}>{line}</p>
      <FolderGrid href={catalogueHref(filters)} className="mt-3">
        <ul className={FOLDER_GRID}>
          {startups.map((startup, index) => (
            <li key={startup.id}>
              <StartupFolder startup={startup} index={index} priority={index < 3} />
            </li>
          ))}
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
              className={cn(CAT_BUTTON_SECONDARY, "px-6")}
            >
              Show {Math.min(CATALOGUE_PAGE_SIZE, total - startups.length).toLocaleString("en-US")} more
            </FocusIntentLink>
          ) : (
            <p className="max-w-sm text-sm text-zinc-300">
              First {limit.toLocaleString("en-US")} shown. Search for more.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
