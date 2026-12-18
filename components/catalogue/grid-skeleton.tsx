import { FOLDER_GRID } from "@/components/catalogue/grid";
import { StartupFolderSkeleton } from "@/components/paper/folder";
import { Skeleton } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";

/**
 * The results while they load: the results bar (sort aligned right) and `count`
 * closed folders in the real grid's geometry, so nothing shifts when they arrive.
 */
export function CatalogueGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading startups</span>
      <div aria-hidden="true">
        {/* The same box as the real bar, whose Sort button is 40px (44px on touch). */}
        <div className="flex min-h-10 items-center justify-end border-b border-rule pb-2">
          <span className="flex h-10 items-center [@media(pointer:coarse)]:h-11">
            <Skeleton className="h-3.5 w-32" />
          </span>
        </div>
        <ul className={cn(FOLDER_GRID, "mt-6")}>
          {Array.from({ length: count }, (_, i) => (
            <li key={i}>
              <StartupFolderSkeleton index={i} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
