import { LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { getOwnStartupId, getViewer, type Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { NavLink, SignInLink } from "./nav-link";
import { HEADER_BUTTON, HEADER_LINK, MENU_CAPTION, MENU_ITEM, MENU_ROW } from "./styles";

// The signed-in parts of the header and the phone menu. They read the session
// (getViewer), so each sits in <Suspense>. The header's fallback is an
// invisible placeholder (HeaderPending), so neither version flashes while the
// session streams in. The phone menu is paper.

/** What the header shows for a signed-in visitor: their display name, else their email. */
function nameOf(viewer: Viewer) {
  return viewer.displayName?.trim() || viewer.email || "Your account";
}

function HeaderSignedOut() {
  return (
    <li>
      <SignInLink className={HEADER_BUTTON} />
    </li>
  );
}

/**
 * While the session streams in: an invisible Sign in button that holds the
 * row's width. Showing the signed-out header here would flash "Sign in" to
 * signed-in visitors on every client navigation (each page shell re-renders
 * the header from its static shell).
 */
function HeaderPending() {
  return (
    <li aria-hidden="true" className="invisible">
      <SignInLink className={HEADER_BUTTON} />
    </li>
  );
}

async function HeaderSignedIn() {
  const viewer = await getViewer();
  if (!viewer) return <HeaderSignedOut />;
  return (
    <>
      <li>
        <NavLink
          href="/dashboard"
          section="dashboard"
          className={HEADER_LINK.base}
          currentClassName={HEADER_LINK.current}
        >
          Dashboard
        </NavLink>
      </li>
      <li>
        <AccountMenu name={nameOf(viewer)} email={viewer.email} />
      </li>
    </>
  );
}

/** The header row's account items (<li>s): Sign in, or Dashboard and the account menu. */
export function HeaderAccount() {
  return (
    <Suspense fallback={<HeaderPending />}>
      <HeaderSignedIn />
    </Suspense>
  );
}

function MenuSignedOut() {
  return (
    <li>
      <SignInLink className={MENU_ITEM.base} />
    </li>
  );
}

async function MenuSignedIn() {
  const viewer = await getViewer();
  if (!viewer) return <MenuSignedOut />;
  const row = MENU_ROW;
  return (
    <>
      <li>
        <NavLink href="/dashboard" section="dashboard" className={MENU_ITEM.base} currentClassName={MENU_ITEM.current}>
          Dashboard
        </NavLink>
      </li>
      <li className="mt-4">
        <p className={MENU_CAPTION}>Signed in as {nameOf(viewer)}</p>
        <ul className="mt-1">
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
};

async function AddStartupResolved({ className, icon }: AddStartupProps) {
  const viewer = await getViewer();
  // Investors don't list startups, and their dashboard has nowhere to add one.
  if (viewer?.role === "investor") return null;
  const owns = viewer?.role === "founder" && (await getOwnStartupId(viewer.id)) !== null;
  return (
    <Link href={viewer ? "/dashboard" : ADD_HREF_SIGNED_OUT} className={className}>
      {owns ? null : icon}
      {owns ? "Manage your startup" : "Add your startup"}
    </Link>
  );
}

/**
 * "Add your startup": to the dashboard when signed in (where founders list
 * and edit theirs), else to sign-up as a founder. Founders who already have a
 * startup see "Manage your startup"; investors see nothing. The sign-up link
 * is the fallback while the session is read. Used by the hero, the About
 * panel and the catalogue, each with its own className.
 */
export function AddStartupLink({ className, icon }: AddStartupProps) {
  return (
    <Suspense
      fallback={
        <Link href={ADD_HREF_SIGNED_OUT} className={cn(className)}>
          {icon}
          Add your startup
        </Link>
      }
    >
      <AddStartupResolved className={className} icon={icon} />
    </Suspense>
  );
}
