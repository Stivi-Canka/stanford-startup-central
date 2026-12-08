import { FOLDER_GRID } from "@/components/catalogue/styles";
import { StartupFolderSkeleton } from "@/components/startups/folder-skeleton";
import { cn } from "@/lib/utils";

/**
 * The results while they load: the count line and `count` closed folders, in
 * the same geometry as the real grid, so nothing shifts when it arrives.
 */
export function CatalogueGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading startups</span>
      <div aria-hidden="true">
        <div className="flex h-11 items-center">
          <span className="block h-2.5 w-24 rounded-sm bg-white/[0.06]" />
        </div>
        <ul className={cn(FOLDER_GRID, "mt-3")}>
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
