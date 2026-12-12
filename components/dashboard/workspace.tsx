import { ProfileCard, type ProfileCardLink, type ProfileCardMeta } from "@/components/paper/profile-card";
import { Tabs, type Tab } from "@/components/paper/tabs";
import { GRID_12 } from "@/lib/layout";
import type { Viewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// Shared 12-column dashboard shell (DESIGN.md §5.1):
// - 8-column main workspace (`lg:col-span-8`): tabs (Founder: Startup/Updates;
//   Investor & M2 Student: Following/Feed) above the active panel.
// - 4-column sticky aside (`lg:col-span-4`): <ProfileCard> (+ completeness
//   meter for M2 Student, or live <StartupFolder> preview for Founder).
// Designed so Founder, Investor, and M2 Student dashboards all share one frame.

export function DashboardWorkspace({
  tabs,
  tabsLabel = "Dashboard sections",
  main,
  aside,
  className,
}: {
  tabs?: Tab[];
  tabsLabel?: string;
  main: React.ReactNode;
  aside: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(GRID_12, "items-start gap-y-10 lg:gap-y-0", className)}>
      <div
        className={cn(
          "col-span-4 min-w-0 sm:col-span-8 lg:col-span-8",
          !tabs?.length && "lg:rounded-paper lg:border lg:border-rule-strong lg:bg-paper-board lg:p-5",
        )}
      >
        {tabs && tabs.length > 0 && <Tabs tabs={tabs} label={tabsLabel} className="mb-8" />}
        {main}
      </div>
      <aside
        aria-label="Account summary"
        className="col-span-4 min-w-0 space-y-6 sm:col-span-8 lg:sticky lg:top-6 lg:col-span-4"
      >
        {aside}
      </aside>
    </div>
  );
}

/** Standard profile summary card for any signed-in dashboard aside. */
export function DashboardProfileCard({
  viewer,
  meta,
  meter,
  links,
  actions,
  badge,
  className,
}: {
  viewer: Pick<Viewer, "displayName" | "email" | "role">;
  meta?: readonly ProfileCardMeta[];
  meter?: React.ReactNode;
  links?: readonly ProfileCardLink[];
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  const displayName = viewer.displayName?.trim() || viewer.email || "Account";
  const subtitle = viewer.displayName?.trim() && viewer.email ? viewer.email : undefined;
  const accountType = viewer.role ? roleLabel(viewer.role) : "Account";
  const footerLinks: readonly ProfileCardLink[] = links ?? [{ href: "/dashboard/account", label: "Settings" }];

  return (
    <ProfileCard
      name={displayName}
      accountType={accountType}
      subtitle={subtitle}
      monogramTone="paper"
      badge={badge}
      meta={meta}
      meter={meter}
      links={footerLinks}
      actions={actions}
      className={className}
    />
  );
}
