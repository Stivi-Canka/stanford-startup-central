import { VerifiedBadge } from "@/components/paper/marks";
import { ProfileCard, type ProfileCardLink, type ProfileCardMeta } from "@/components/paper/profile-card";
import { Tabs, type Tab } from "@/components/paper/tabs";
import type { Viewer } from "@/lib/auth";
import { GRID_12 } from "@/lib/layout";
import { roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// Shared 12-column dashboard shell (DESIGN.md §5.1):
// - 8-column main workspace (`lg:col-span-8`): tabs (Founder: Startup/Updates;
//   Investor & Student: Following/Feed; multi-role Profile: role tabs) above
//   the active panel.
// - 4-column sticky aside (`lg:col-span-4`): <ProfileCard> (+ completeness
//   meter for Student/Investor/Profile, or live <StartupFolder> preview for
//   Founder).
// Designed so Founder, Investor, and Student dashboards all share one frame.

export function DashboardWorkspace({
  tabs,
  tabsLabel = "Dashboard sections",
  tabsNode,
  framedMain,
  main,
  aside,
  asideSticky = true,
  className,
}: {
  tabs?: Tab[];
  tabsLabel?: string;
  /** A ready-made tab row instead of `tabs` (e.g. one that streams in with the session). */
  tabsNode?: React.ReactNode;
  /** Wrap `main` in the board-stock 20px desktop inset card (defaults to true when there are no tabs). */
  framedMain?: boolean;
  main: React.ReactNode;
  aside: React.ReactNode;
  /**
   * Pin the whole aside while the main column scrolls (default). Pass false
   * when the aside can be taller than the viewport: it then stretches to the
   * row's height so one of its own children can stick instead.
   */
  asideSticky?: boolean;
  className?: string;
}) {
  const boxMain = framedMain ?? !(tabs?.length || tabsNode);

  return (
    <div className={cn(GRID_12, "items-start gap-y-10 lg:gap-y-0", className)}>
      <div className="col-span-4 min-w-0 sm:col-span-8 lg:col-span-8">
        {tabsNode ? (
          <div className="mb-8">{tabsNode}</div>
        ) : (
          tabs && tabs.length > 0 && <Tabs tabs={tabs} label={tabsLabel} className="mb-8" />
        )}
        {boxMain ? (
          <div className="lg:rounded-paper lg:border lg:border-rule-strong lg:bg-paper-board lg:p-5">{main}</div>
        ) : (
          main
        )}
      </div>
      <aside
        aria-label="Account summary"
        // A flex gap, not space-y: React's hidden <template> before a streaming
        // fallback would count as a sibling and push the skeleton 24px down.
        className={cn(
          "col-span-4 flex min-w-0 flex-col gap-6 sm:col-span-8 lg:col-span-4",
          asideSticky ? "lg:sticky lg:top-6" : "lg:self-stretch",
        )}
      >
        {aside}
      </aside>
    </div>
  );
}

/** Standard profile summary card for any signed-in dashboard aside. */
export function DashboardProfileCard({
  viewer,
  roleOverride,
  meta,
  meter,
  links,
  actions,
  badge,
  className,
}: {
  viewer: Pick<Viewer, "displayName" | "email" | "role" | "roles" | "stanfordVerified">;
  /** Optional role label override when viewing a non-active held role on `/dashboard/profile?role=...`. */
  roleOverride?: Role | null;
  meta?: readonly ProfileCardMeta[];
  meter?: React.ReactNode;
  links?: readonly ProfileCardLink[];
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  // Never show an email address as a name: without a display name the card is
  // titled by the account type, with the email underneath.
  const activeRole = roleOverride !== undefined ? roleOverride : viewer.role;
  const name = viewer.displayName?.trim() || null;
  const role = activeRole ? roleLabel(activeRole) : null;
  const displayName = name ?? role ?? "Your account";
  const subtitle = viewer.email ?? undefined;
  // Without a name the title already says the account type, so the label above it goes.
  const accountType = name ? (role ?? "Account") : role ? "" : "Account";
  const initials = name ? undefined : (role?.[0] ?? "A");
  const footerLinks: readonly ProfileCardLink[] = links ?? [{ href: "/dashboard/account", label: "Settings" }];

  const combinedBadge =
    viewer.stanfordVerified || badge ? (
      <>
        {viewer.stanfordVerified && <VerifiedBadge compact />}
        {badge}
      </>
    ) : undefined;

  return (
    <ProfileCard
      name={displayName}
      accountType={accountType}
      subtitle={subtitle}
      initials={initials}
      monogramTone="paper"
      badge={combinedBadge}
      meta={meta}
      meter={meter}
      links={footerLinks}
      actions={actions}
      className={className}
    />
  );
}
