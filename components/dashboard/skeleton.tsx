import { founderTabs, type FounderTab } from "@/components/dashboard/founder/states";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { StartupFolderSkeleton } from "@/components/paper/folder";
import { Skeleton, SkeletonField, SkeletonRow, SkeletonText } from "@/components/paper/skeleton";
import { CARD } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Loading states for the dashboard (DESIGN.md §6.12), in the shape of the page
// that replaces them: the real tab labels, the tab's own body, and an aside as
// tall as the real one, so nothing jumps when the session resolves.

/** One line of text at its line height, as a halftone dot bar of the given width. */
export function SkeletonLine({ width, line = "h-5", className }: { width: string; line?: string; className?: string }) {
  return (
    <div className={cn("flex items-center", line, className)}>
      <Skeleton className={cn("h-3 max-w-full", width)} />
    </div>
  );
}

/** The ProfileCard: header, `rows` label/value rows, an optional completeness meter, footer links. */
export function AsideCardSkeleton({ rows = 2, meter = false, checklist = 0 }: { rows?: number; meter?: boolean; checklist?: number }) {
  return (
    <div aria-hidden="true" className={cn(CARD, "p-5")}>
      <div className="flex items-start gap-3.5">
        <Skeleton radius="paper" tone="strong" className="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <SkeletonLine width="w-16" line="h-4" className="mb-0.5" />
          <div className="flex h-6 items-center">
            <Skeleton tone="strong" className="h-4 w-3/5" />
          </div>
          <SkeletonLine width="w-4/5" className="mt-0.5" />
        </div>
      </div>
      {rows > 0 && (
        <div className="mt-4 border-t border-rule pt-1">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 border-b border-rule py-2.5 last:border-b-0">
              <SkeletonLine width="w-14" />
              <SkeletonLine width="w-28" />
            </div>
          ))}
        </div>
      )}
      {meter && (
        <div className="mt-4 border-t border-rule pt-4">
          <div className="flex h-6 items-center justify-between">
            <Skeleton className="h-3 w-32" />
            <Skeleton tone="strong" className="h-4 w-10" />
          </div>
          <Skeleton className="mt-2 h-1.5 w-full" />
          <SkeletonLine width="w-12" line="h-4" className="mt-2" />
          {checklist > 0 && (
            <div className="mt-3 space-y-2">
              {Array.from({ length: checklist }, (_, i) => (
                <SkeletonLine key={i} width={i % 2 ? "w-36" : "w-44"} />
              ))}
            </div>
          )}
        </div>
      )}
      <div className="mt-5 flex gap-4 border-t border-rule pt-4 [@media(pointer:coarse)]:pt-1">
        <SkeletonLine width="w-16" className="[@media(pointer:coarse)]:h-11" />
        <SkeletonLine width="w-14" className="[@media(pointer:coarse)]:h-11" />
      </div>
    </div>
  );
}

/** A section title over a one-line note. */
function HeadingPlaceholder({ width = "w-28", note = true }: { width?: string; note?: boolean }) {
  return (
    <div>
      <div className="flex h-6 items-center">
        <Skeleton tone="strong" className={cn("h-4", width)} />
      </div>
      {note && <SkeletonLine width="w-60" className="mt-1" />}
    </div>
  );
}

const button = (width: string) => (
  <Skeleton radius="control" tone="strong" className={cn("h-10 [@media(pointer:coarse)]:h-11", width)} />
);

/** The startup editor's sheet: mark, name and one-liner, the description, then the record. */
function StartupBody() {
  return (
    <div className="sm:rounded-paper sm:bg-paper-sheet sm:px-10 sm:py-10 sm:shadow-sheet sm:ring-1 sm:ring-inset sm:ring-rule/60 lg:px-8 xl:px-10">
      <div className="flex items-start gap-4 sm:gap-6">
        <Skeleton radius="paper" tone="strong" className="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <div className="flex h-10 items-center border-b border-rule">
            <Skeleton tone="strong" className="h-6 w-1/2" />
          </div>
          <div className="mt-2 flex h-8 items-center border-b border-rule">
            <Skeleton className="h-3.5 w-4/5" />
          </div>
        </div>
      </div>
      <SkeletonLine width="w-44" className="mt-9" />
      <div className="mt-6 border-t border-rule pt-6">
        <SkeletonField controlClassName="h-32" />
      </div>
      <div className="mt-6 grid gap-x-10 border-t border-rule sm:grid-cols-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <SkeletonRow key={i} variant="record" />
        ))}
      </div>
    </div>
  );
}

function UpdatesBody() {
  return (
    <>
      <div className={cn(CARD, "space-y-4 p-5")}>
        <HeadingPlaceholder note={false} />
        <SkeletonField />
        <SkeletonField controlClassName="h-28" />
        {button("w-28")}
      </div>
      <div className="mt-8 border-t border-rule">
        <SkeletonRow showMedia={false} />
        <SkeletonRow showMedia={false} />
      </div>
    </>
  );
}

function TeamBody() {
  return (
    <div className="space-y-10">
      <div>
        <HeadingPlaceholder />
        <div className="mt-5 flex items-center gap-3 border-y border-rule py-3">
          <Skeleton radius="paper" tone="strong" className="h-9 w-9" />
          <div className="flex-1">
            <SkeletonLine width="w-36" line="h-6" />
            <SkeletonLine width="w-28" line="h-4" className="mt-0.5" />
          </div>
        </div>
      </div>
      <div>
        <HeadingPlaceholder width="w-40" />
        <div className="mt-4">{button("w-40")}</div>
      </div>
    </div>
  );
}

function RolesBody() {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <HeadingPlaceholder width="w-16" />
        </div>
        {button("w-28")}
      </div>
      <SkeletonLine width="w-20" line="h-4" className="mt-5" />
      <div className="mt-3 border-y border-rule py-5">
        <SkeletonLine width="w-48" line="h-6" />
        <SkeletonLine width="w-56" line="h-4" className="mt-1" />
        <SkeletonText lines={2} className="mt-4" />
      </div>
      <div className="mt-12 border-t border-rule pt-10">
        <HeadingPlaceholder width="w-40" />
      </div>
    </>
  );
}

function InboxBody() {
  return (
    <div className="space-y-12">
      {["w-28", "w-32"].map((width, i) => (
        <div key={width} className={cn(i > 0 && "border-t border-rule pt-10")}>
          <HeadingPlaceholder width={width} note={false} />
          <div className="mt-6 space-y-2">
            <SkeletonLine width="w-48" line="h-6" />
            <SkeletonLine width="w-72" />
          </div>
        </div>
      ))}
    </div>
  );
}

const FOUNDER_BODY: Record<FounderTab, () => React.ReactNode> = {
  startup: StartupBody,
  updates: UpdatesBody,
  team: TeamBody,
  roles: RolesBody,
  inbox: InboxBody,
};

/** A founder tab while it loads: the real tabs, that tab's body, and its aside. */
export function FounderSkeleton({ tab }: { tab: FounderTab }) {
  const Body = FOUNDER_BODY[tab];
  const withFolder = tab === "startup" || tab === "updates";
  return (
    <DashboardWorkspace
      tabs={founderTabs(tab)}
      asideSticky={!withFolder}
      main={
        <div role="status">
          <span className="sr-only">Loading your dashboard</span>
          <div aria-hidden="true">
            <Body />
          </div>
        </div>
      }
      aside={
        <>
          <AsideCardSkeleton rows={2} meter={withFolder} checklist={withFolder ? 1 : 0} />
          {withFolder && (
            <div aria-hidden="true">
              <SkeletonLine width="w-20" line="h-4" className="mb-3" />
              <StartupFolderSkeleton className="h-auto w-full" />
            </div>
          )}
        </>
      }
    />
  );
}

/** /dashboard before the session says which account type it is: tabs and a few rows, true of all three. */
export function DashboardSkeleton() {
  return (
    <DashboardWorkspace
      tabsNode={
        <div aria-hidden="true" className="flex h-[41px] items-center gap-6 border-b border-rule [@media(pointer:coarse)]:h-[45px]">
          <Skeleton tone="strong" className="h-3.5 w-20" />
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-3.5 w-24" />
        </div>
      }
      framedMain={false}
      main={
        <div role="status">
          <span className="sr-only">Loading your dashboard</span>
          <div aria-hidden="true">
            <HeadingPlaceholder />
            <SkeletonText lines={3} className="mt-6 max-w-[66ch]" />
          </div>
        </div>
      }
      aside={<AsideCardSkeleton rows={2} />}
    />
  );
}

/** /dashboard/profile: the form's first two sections and the card with its checklist. */
export function ProfileSkeleton() {
  return (
    <DashboardWorkspace
      framedMain
      main={
        <div role="status">
          <span className="sr-only">Loading your profile</span>
          <div aria-hidden="true" className="space-y-8">
            <div className="space-y-5">
              <HeadingPlaceholder width="w-20" />
              <SkeletonField />
              <SkeletonField />
              <SkeletonField />
              <div className="grid gap-5 sm:grid-cols-2">
                <SkeletonField />
                <SkeletonField />
              </div>
            </div>
            <div className="space-y-5 border-t border-rule pt-8">
              <HeadingPlaceholder width="w-16" note={false} />
              <SkeletonField />
              <SkeletonField />
            </div>
          </div>
        </div>
      }
      aside={<AsideCardSkeleton rows={3} meter checklist={6} />}
    />
  );
}
