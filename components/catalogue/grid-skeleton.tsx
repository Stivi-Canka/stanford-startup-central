import { FOLDER_GRID } from "@/components/catalogue/grid";
import { StartupFolderSkeleton } from "@/components/paper/folder";
import { cn } from "@/lib/utils";

/**
 * The results while they load: the results line and `count` closed folders in
 * the real grid's geometry, so nothing shifts when they arrive. No shimmer.
 */
export function CatalogueGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading startups</span>
      <div aria-hidden="true">
        <div className="flex min-h-10 items-center">
          <span className="block h-2.5 w-24 rounded-[1px] bg-rule" />
        </div>
        <ul className={cn(FOLDER_GRID, "mt-4")}>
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
