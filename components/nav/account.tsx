import { Bell, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { VerifiedBadge } from "@/components/paper/marks";
import { addStartupHref } from "@/lib/access";
import { getOwnStartupId, getViewer, type Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu-lazy";
import { HeldLabel, NavLink, SignInLink } from "./nav-link";
import { countLabel, NotificationBell, NOTIFICATIONS_PATH, unreadNotificationCount } from "./notifications";
import { MobileRoleSwitcher } from "./role-switcher";
import { HEADER_BUTTON, HEADER_LINK, ICON_BUTTON, MENU_CAPTION, MENU_ITEM, MENU_ROW } from "./styles";

// The signed-in parts of the header and the phone menu. They read the session
// (getViewer), so each sits in <Suspense>. The header's fallback is an
// invisible size reference, so neither version flashes while the
// session streams in. The phone menu is paper.

/** What the header shows for a signed-in visitor: their display name, else their email. */
function nameOf(viewer: Viewer) {
  return viewer.displayName?.trim() || viewer.email || "Your account";
}

async function AccountActions() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <>
        <SignInLink className={HEADER_LINK.base} />
        <Link href="/auth/sign-up" className={HEADER_BUTTON}>
          Sign up
        </Link>
      </>
    );
  }
  return (
    <>
      <NavLink
        href="/dashboard"
        section="dashboard"
        className={HEADER_LINK.base}
        currentClassName={HEADER_LINK.current}
      >
        <HeldLabel>Dashboard</HeldLabel>
      </NavLink>
      <NotificationBell />
      <AccountMenu
        name={nameOf(viewer)}
        email={viewer.email}
        activeRole={viewer.role}
        roles={viewer.roles}
        investorPending={viewer.investor.status === "pending"}
        stanfordVerified={viewer.stanfordVerified}
        // Nobody else learns /admin exists.
        isAdmin={viewer.isAdmin}
      />
    </>
  );
}

/** Size the slot with non-interactive copies. Both session outcomes keep Browse still. */
export function HeaderAccount() {
  const row = "col-start-1 row-start-1 flex items-center justify-end gap-1";
  return (
    <li className="grid shrink-0">
      <div className={cn(row, "invisible")} aria-hidden="true">
        <span className={HEADER_LINK.base}>
          <HeldLabel>Dashboard</HeldLabel>
        </span>
        <span className="h-9 w-9 [@media(pointer:coarse)]:w-11" />
        <span className={ICON_BUTTON.scene} />
      </div>
      <div className={row}>
        <Suspense fallback={null}>
          <AccountActions />
        </Suspense>
      </div>
    </li>
  );
}

function MenuSignedOut() {
  return (
    <>
      <li>
        <SignInLink className={MENU_ITEM.base} />
      </li>
      <li>
        <Link href="/auth/sign-up" className={MENU_ITEM.base}>
          Sign up
        </Link>
      </li>
    </>
  );
}

async function MenuSignedIn() {
  const viewer = await getViewer();
  if (!viewer) return <MenuSignedOut />;
  const row = MENU_ROW;
  const unread = await unreadNotificationCount();
  return (
    <>
      <li>
        <NavLink href="/dashboard" section="dashboard" className={MENU_ITEM.base} currentClassName={MENU_ITEM.current}>
          Dashboard
        </NavLink>
      </li>
      <li className="mt-6">
        <MobileRoleSwitcher
          activeRole={viewer.role}
          roles={viewer.roles}
          investorPending={viewer.investor.status === "pending"}
        />
      </li>
      <li className="mt-6">
        <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={MENU_CAPTION}>Signed in as {nameOf(viewer)}</p>
          {viewer.stanfordVerified && <VerifiedBadge compact />}
        </div>
        <ul className="mt-1">
          <li>
            <NavLink href={NOTIFICATIONS_PATH} section="notifications" className={row.base} currentClassName={row.current}>
              <Bell aria-hidden="true" strokeWidth={1.5} />
              Notifications
              {unread > 0 && (
                <span className="ml-auto font-mono text-xs tabular-nums text-ink-2">
                  {countLabel(unread)}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </NavLink>
          </li>
          <li>
            <NavLink href="/dashboard/profile" section="profile" className={row.base} currentClassName={row.current}>
              <UserRound aria-hidden="true" strokeWidth={1.5} />
              Profile
            </NavLink>
          </li>
          <li>
            <NavLink href="/dashboard/account" section="settings" className={row.base} currentClassName={row.current}>
              <Settings aria-hidden="true" strokeWidth={1.5} />
              Settings
            </NavLink>
          </li>
          {viewer.isAdmin && (
            <li>
              <NavLink href="/admin" section="admin" className={row.base} currentClassName={row.current}>
                <ShieldCheck aria-hidden="true" strokeWidth={1.5} />
                Admin
              </NavLink>
            </li>
          )}
          <li>
            {/* A plain form, so signing out works before the page's JavaScript loads. */}
            <form action={signOut}>
              <button type="submit" className={row.base}>
                <LogOut aria-hidden="true" strokeWidth={1.5} />
                Sign out
              </button>
            </form>
          </li>
        </ul>
      </li>
    </>
  );
}

/** The phone menu's account items (<li>s): Sign in, or Dashboard, Settings and Sign out. */
export function MenuAccount() {
  return (
    <Suspense fallback={<MenuSignedOut />}>
      <MenuSignedIn />
    </Suspense>
  );
}

const ADD_HREF_SIGNED_OUT = "/auth/sign-up?role=founder";

type AddStartupProps = {
  className?: string;
  /** Shown before "Add your startup" (not before "Manage your startup"). */
  icon?: React.ReactNode;
  compact?: boolean;
};

function StartupActionText({ owns, compact }: { owns?: boolean; compact?: boolean }) {
  return (
    <span>
      {owns ? "Manage" : "Add"}
      <span className={compact ? "max-sm:sr-only" : undefined}> your startup</span>
    </span>
  );
}

async function AddStartupResolved({ className, icon, compact }: AddStartupProps) {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <Link href={ADD_HREF_SIGNED_OUT} className={className}>
        {icon}
        <StartupActionText owns={false} compact={compact} />
      </Link>
    );
  }
  const holdsFounder = viewer.roles.includes("founder");
  const owns = (await getOwnStartupId(viewer.id)) !== null;
  // Investors who aren't also founders (and don't own a startup) don't list startups.
  if (!holdsFounder && !owns && viewer.role === "investor") return null;
  return (
    <Link href={addStartupHref(viewer.role, holdsFounder || owns)} className={className}>
      {owns ? null : icon}
      <StartupActionText owns={owns} compact={compact} />
    </Link>
  );
}

/**
 * "Add your startup": to wherever a signed-in account can list one
 * (addStartupHref), else to sign-up as a founder. Founders who already have a
 * startup see "Manage your startup"; investors see nothing. The sign-up link
 * is the fallback while the session is read. Used by the hero, the About
 * panel and the catalogue, each with its own className.
 */
export function AddStartupLink({ className, icon, compact }: AddStartupProps) {
  return (
    <Suspense
      fallback={
        <Link href={ADD_HREF_SIGNED_OUT} className={cn(className)}>
          {icon}
          <StartupActionText compact={compact} />
        </Link>
      }
    >
      <AddStartupResolved className={className} icon={icon} compact={compact} />
    </Suspense>
  );
}
