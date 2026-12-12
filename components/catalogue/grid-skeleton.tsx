import { FOLDER_GRID } from "@/components/catalogue/grid";
import { StartupFolderSkeleton } from "@/components/paper/folder";
import { Skeleton } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";

/**
 * The results while they load: the results line and `count` closed folders in
 * the real grid's geometry, so nothing shifts when they arrive. Static paper
 * bars (no shimmer).
 */
export function CatalogueGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading startups</span>
      <div aria-hidden="true">
        <div className="flex min-h-10 items-center border-b border-rule pb-2">
          <Skeleton className="h-2.5 w-24" />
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
