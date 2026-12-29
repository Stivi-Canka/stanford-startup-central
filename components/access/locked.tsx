import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { VerifyOptions } from "@/components/access/verify-options";
import { founderTabs, type FounderTab } from "@/components/dashboard/founder/states";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { Skeleton } from "@/components/paper/skeleton";
import { CARD_TITLE, SMALL } from "@/components/paper/tokens";
import { hasProfileForRole, requireViewer, teamBlock, twoFactorPath, type TeamBlock, type Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";

// What a founder sees instead of a tab until their account may change startup
// data: the one step that's missing, with the way through it. The database
// refuses the same writes (private.can_write_startups).

/** Placeholder while the ways to verify load. */
export function VerifyOptionsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading the ways to verify…</span>
      <Skeleton className="h-3 w-64 max-w-full" />
      <Skeleton radius="control" className="mt-3 h-10 w-40 [@media(pointer:coarse)]:h-11" />
    </div>
  );
}

function BlockPanel({ viewer, block, next }: { viewer: Viewer; block: TeamBlock; next: string }) {
  if (block === "two-factor") {
    return (
      <EmptyState
        title="Set up two-factor"
        message="A code from your phone keeps your startup safe. It takes a minute."
        action={
          <Link href={twoFactorPath(next)} className={buttonClass()}>
            Set up two-factor
          </Link>
        }
      />
    );
  }
  return (
    <div>
      <EmptyState
        title="Verify your Stanford email"
        message={
          viewer.team
            ? "Your startup is saved, and unlisted until you verify."
            : "Founders verify it before they list a startup."
        }
      />
      <div className="mt-6 max-w-lg">
        <Suspense fallback={<VerifyOptionsSkeleton />}>
          <VerifyOptions next={next} />
        </Suspense>
      </div>
    </div>
  );
}

/** A founder tab's page while `block` stands. `next` is the tab's own path. */
export function LockedFounderTab({
  viewer,
  block,
  tab,
  next,
}: {
  viewer: Viewer;
  block: TeamBlock;
  tab: FounderTab;
  next: string;
}) {
  return (
    <DashboardWorkspace
      tabs={founderTabs(tab, { hasStartup: viewer.team !== null })}
      tabsLabel="Dashboard sections"
      main={<BlockPanel viewer={viewer} block={block} next={next} />}
      aside={
        <DashboardProfileCard
          viewer={viewer}
          links={[
            { href: "/dashboard/following", label: "Following" },
            { href: "/startups", label: "Browse startups" },
            { href: "/dashboard/account", label: "Settings" },
          ]}
        />
      }
    />
  );
}

/** The same step on a card (joining a team, claiming a listing), then back to `next`. */
export function CardStep({ title, block, next }: { title: string; block: TeamBlock; next: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className={CARD_TITLE}>{title}</h1>
        <p className={cn(SMALL, "mt-2.5 text-pretty text-ink-2")}>
          {block === "two-factor"
            ? "First, set up two-factor. It takes a minute, and keeps the startup safe."
            : "First, verify your Stanford email."}
        </p>
      </div>
      {block === "two-factor" ? (
        <Link href={twoFactorPath(next)} className={buttonClass({ className: "w-full" })}>
          Set up two-factor
        </Link>
      ) : (
        <Suspense fallback={<VerifyOptionsSkeleton />}>
          <VerifyOptions next={next} />
        </Suspense>
      )}
    </div>
  );
}

/**
 * A founder tab's content once the viewer may use it: founders only, with a
 * profile (an invited editor can add theirs later) and nothing blocking them.
 */
export async function FounderTabGate({
  tab,
  path,
  children,
}: {
  tab: FounderTab;
  path: string;
  children: (viewer: Viewer) => React.ReactNode;
}) {
  const viewer = await requireViewer(path);
  if (viewer.role !== "founder") redirect("/dashboard");
  if (!viewer.team && !(await hasProfileForRole(viewer.id, "founder"))) redirect("/onboarding?role=founder");
  const block = teamBlock(viewer);
  if (block) return <LockedFounderTab viewer={viewer} block={block} tab={tab} next={path} />;
  return children(viewer);
}
