import {
  SkeletonButton,
  SkeletonChoices,
  SkeletonField,
  SkeletonFrame,
  SkeletonInput,
  SkeletonLine,
} from "@/components/dashboard/skeleton";
import { cn } from "@/lib/utils";

// Static loading states for the founder pages (DESIGN.md §2.6: no shimmer),
// one per page layout and drawn with the same geometry as what replaces it:
// the frames, fields, option boxes and buttons of the real forms and lists.

/** The role="status" wrapper; `className` lays out the blocks like the page. */
function Loading({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label={label}>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </div>
  );
}

// Option box widths (px) of the stage, sector and raising choices, so they wrap the same way.
const STAGE_WIDTHS = [86, 114, 88, 122, 128];
const SECTOR_WIDTHS = [72, 108, 102, 106, 120, 124, 120, 122, 122, 94];
const RAISING_WIDTHS = [84, 76, 128];

/** A form's closing row: the status line and its buttons, after a 1px rule. */
function SaveBar({ buttons, className }: { buttons: string[]; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4 border-t border-app-line pt-6 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="min-h-5" />
      <div className="flex flex-wrap items-center gap-3">
        {buttons.map((width, i) => (
          <SkeletonButton key={i} width={width} />
        ))}
      </div>
    </div>
  );
}

/** /dashboard/startup/updates: the "Posted" frame with update rows. */
export function UpdatesListSkeleton() {
  return (
    <Loading label="Loading your updates" className="mt-10 grid gap-6">
      <SkeletonFrame>
        <div className="-my-4 divide-y divide-app-line">
          {[0, 1].map((i) => (
            <div key={i} className="grid gap-2 py-5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4">
              <SkeletonLine width="w-20" line="h-4" className="mt-0.5" />
              <div className="min-w-0">
                <SkeletonLine width={i ? "w-40" : "w-56"} line="h-6" />
                <div className="mt-1">
                  <SkeletonLine width="w-full" line="h-6" soft />
                  <SkeletonLine width={i ? "w-1/2" : "w-2/3"} line="h-6" soft />
                </div>
                <div className="mt-3 flex items-start gap-2">
                  <SkeletonButton width="w-14" className="h-9" />
                  <SkeletonButton width="w-16" className="h-9" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </SkeletonFrame>
    </Loading>
  );
}

/** Posting an update, or editing one (with its "Posted" line and the delete step). */
export function UpdateFormSkeleton({ mode }: { mode: "new" | "edit" }) {
  return (
    <Loading label={mode === "new" ? "Loading" : "Loading the update"} className={cn("mt-10 grid", mode === "new" ? "gap-6" : "gap-10")}>
      {mode === "edit" && <SkeletonLine width="w-48" line="h-4" />}
      <div className="grid max-w-2xl gap-6">
        <SkeletonField label="w-10" counter />
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-3">
            <SkeletonLine width="w-14" />
            <SkeletonLine width="w-20" line="h-4" soft />
          </div>
          <SkeletonInput className="h-64" />
          <SkeletonLine width="w-80" line="h-4" soft />
        </div>
        <SaveBar buttons={["w-20", "w-32"]} />
      </div>
      {mode === "edit" && (
        <div className="grid max-w-2xl gap-4">
          <SkeletonLine width="w-full" line="h-4" soft />
          <SkeletonButton width="w-20" className="h-9" />
        </div>
      )}
    </Loading>
  );
}

/** One founder row of the founders list: two fields and "Remove". */
function FounderRowBlock() {
  return (
    <div className="grid gap-3 bg-app-surface p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start sm:p-4">
      <SkeletonField label="w-12" />
      <SkeletonField label="w-48" />
      <SkeletonButton width="w-24 sm:w-10" className="sm:mt-7" />
    </div>
  );
}

/** /dashboard/startup/edit: the form's three frames and save bar, the preview beside them, then Delete startup. */
export function StartupFormSkeleton() {
  return (
    <Loading label="Loading your startup" className="mt-10 grid gap-14">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <SkeletonFrame className="lg:col-start-2 lg:row-start-1" bodyClassName="grid gap-4 pt-6">
          {/* The folder: its tab, then the front panel at the folder's aspect ratios. */}
          <div className="mx-auto w-full max-w-[300px]">
            <div className="flex h-7 px-2">
              <div className="h-7 w-32 rounded-t-md bg-app-surface" />
            </div>
            <div className="mt-[5px] aspect-[4/3] rounded-md bg-app-surface min-[360px]:aspect-[3/2] sm:aspect-[4/3] md:aspect-[3/2] lg:aspect-[4/3]" />
          </div>
          <div>
            <SkeletonLine width="w-full" soft />
            <SkeletonLine width="w-2/3" soft />
          </div>
        </SkeletonFrame>

        <div className="grid min-w-0 gap-8 lg:col-start-1 lg:row-start-1">
          <SkeletonFrame bodyClassName="grid gap-6 pt-7">
            <SkeletonField label="w-12" />
            <SkeletonField label="w-20" counter hint="w-96" />
            <div className="max-w-md">
              <SkeletonField label="w-24" hint="w-64" />
            </div>
          </SkeletonFrame>
          <SkeletonFrame bodyClassName="grid gap-7 pt-7">
            <SkeletonChoices widths={STAGE_WIDTHS} />
            <SkeletonChoices widths={SECTOR_WIDTHS} hint />
            <SkeletonChoices widths={RAISING_WIDTHS} hint />
          </SkeletonFrame>
          <SkeletonFrame bodyClassName="grid gap-7 pt-7">
            <div className="grid gap-6 sm:grid-cols-3">
              <SkeletonField label="w-24" />
              <SkeletonField label="w-28" hint="w-24" />
              <SkeletonField label="w-24" hint="w-28" />
            </div>
            <div>
              <SkeletonLine width="w-32" className="mb-1" />
              <div className="grid gap-3">
                <SkeletonLine width="w-64" line="h-4" soft className="-mt-1" />
                <div className="overflow-hidden rounded-sm border border-app-line">
                  <FounderRowBlock />
                </div>
                <SkeletonButton width="w-36" />
              </div>
            </div>
          </SkeletonFrame>
          <SaveBar buttons={["w-32"]} className="gap-3 py-4" />
        </div>
      </div>

      <div className="lg:mr-[calc(300px+2rem)]">
        <SkeletonFrame bodyClassName="grid max-w-xl gap-5 pt-7">
          <div>
            <SkeletonLine width="w-full" soft />
            <SkeletonLine width="w-1/2" soft />
          </div>
          <SkeletonField label="w-56" className="max-w-md" />
          <SkeletonButton width="w-32" />
        </SkeletonFrame>
      </div>
    </Loading>
  );
}

/** /dashboard/startup/new: the steps, the first step's frame and its Next button. */
export function CreateFlowSkeleton() {
  return (
    <Loading label="Loading" className="mt-10 grid gap-8">
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <SkeletonLine width="w-40" line="h-4" />
        <SkeletonLine width="w-36" line="h-4" />
        <SkeletonLine width="w-16" line="h-4" />
      </div>
      <SkeletonFrame bodyClassName="grid gap-6 pt-7">
        <SkeletonField label="w-12" />
        <SkeletonField label="w-20" counter hint="w-96" />
      </SkeletonFrame>
      <SaveBar buttons={["w-16"]} />
    </Loading>
  );
}

/** /dashboard/startup/logo: the current logo beside the upload form. */
export function LogoSkeleton() {
  return (
    <Loading label="Loading your logo" className="mt-10 grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] md:items-start">
      <SkeletonFrame bodyClassName="grid justify-items-start gap-4 pt-6">
        <div className="size-24 rounded-md bg-app-surface" />
        <SkeletonLine width="w-40" line="h-4" />
      </SkeletonFrame>
      <SkeletonFrame bodyClassName="grid gap-6 pt-7">
        <div className="grid gap-5">
          <div className="grid gap-2">
            <SkeletonLine width="w-28" />
            <div className="flex h-10 items-center gap-3">
              <SkeletonInput className="w-32" />
              <SkeletonLine width="w-28" soft />
            </div>
            <SkeletonLine width="w-72" line="h-4" soft />
          </div>
          <SkeletonButton width="w-32" />
        </div>
        <div className="min-h-5" />
      </SkeletonFrame>
    </Loading>
  );
}

/** /dashboard/startup/visibility: the frame with the two stacked choices and Save visibility. */
export function VisibilitySkeleton() {
  return (
    <Loading label="Loading your startup's visibility" className="mt-10">
      <SkeletonFrame bodyClassName="pt-7">
        <div className="grid max-w-2xl gap-6">
          <SkeletonChoices stack={[90, 90]} />
          <div className="flex flex-col gap-3 border-t border-app-line pt-6 sm:flex-row sm:items-center">
            <SkeletonButton width="w-36" />
          </div>
        </div>
      </SkeletonFrame>
    </Loading>
  );
}
