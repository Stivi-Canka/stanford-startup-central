import {
  FOLDER_BACK_PANEL,
  FOLDER_EMBLEM_SIZE,
  FOLDER_FRONT_PANEL,
  FOLDER_TAB,
  FOLDER_TAB_ROW,
  tabOffset,
} from "@/components/startups/folder-frame";
import { cn } from "@/lib/utils";

/**
 * A closed folder while it loads: the same geometry as StartupFolder (tab row,
 * back strip, fixed-ratio front, reserved emblem), with still placeholder
 * blocks. Decorative; the caller announces loading.
 */
export function StartupFolderSkeleton({ index = 0, className }: { index?: number; className?: string }) {
  const offset = tabOffset(index);
  // Vary the tab's width a little too, like names do.
  const tabWidth = ["42%", "56%", "36%", "48%", "60%"][index % 5];
  return (
    <div aria-hidden="true" className={cn("relative block", className)}>
      <div className={FOLDER_TAB_ROW}>
        <span className="basis-0" style={{ flexGrow: offset }} />
        <span className={cn(FOLDER_TAB, "shrink-0")} style={{ width: tabWidth }}>
          <span className="mt-[3px] block h-2.5 w-3/4 rounded-sm bg-white/[0.07]" />
        </span>
        <span className="basis-0" style={{ flexGrow: 1 - offset }} />
      </div>
      <span className={FOLDER_BACK_PANEL} />
      <div className={FOLDER_FRONT_PANEL}>
        <span className="block rounded-md bg-white/[0.05]" style={{ width: FOLDER_EMBLEM_SIZE, height: FOLDER_EMBLEM_SIZE }} />
        <span className="mt-5 block h-3 w-full rounded-sm bg-white/[0.05]" />
        <span className="mt-3 block h-3 w-4/5 rounded-sm bg-white/[0.05]" />
        <span className="mt-auto block h-2.5 w-1/4 rounded-sm bg-white/[0.05]" />
      </div>
    </div>
  );
}
