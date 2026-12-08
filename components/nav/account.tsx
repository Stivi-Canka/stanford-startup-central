import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { getViewer, type Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { NavLink, SignInLink } from "./nav-link";
import { HEADER_BUTTON, HEADER_LINK, MENU_CAPTION, MENU_ITEM, MENU_ROW, type NavVariant } from "./styles";

// The signed-in parts of the header and the phone menu. They read the session
// (getViewer), so each sits in <Suspense> with the signed-out version as its
// fallback: the static shell always shows Sign in, and a signed-in visitor's
// items stream in.

/** What the header shows for a signed-in visitor: their display name, else their email. */
function nameOf(viewer: Viewer) {
  return viewer.displayName?.trim() || viewer.email || "Your account";
}

function HeaderSignedOut({ variant }: { variant: NavVariant }) {
  return (
    <li>
      <SignInLink className={HEADER_BUTTON[variant]} />
    </li>
  );
}

async function HeaderSignedIn({ variant }: { variant: NavVariant }) {
  const viewer = await getViewer();
  if (!viewer) return <HeaderSignedOut variant={variant} />;
  return (
    <>
      <li>
        <NavLink href="/dashboard" section="dashboard" className={HEADER_LINK[variant].base} currentClassName={HEADER_LINK[variant].current}>
          Dashboard
        </NavLink>
      </li>
      <li>
        <AccountMenu name={nameOf(viewer)} email={viewer.email} variant={variant} />
      </li>
    </>
  );
}

/** The header row's account items (<li>s): Sign in, or Dashboard and the account menu. */
export function HeaderAccount({ variant }: { variant: NavVariant }) {
  return (
    <Suspense fallback={<HeaderSignedOut variant={variant} />}>
      <HeaderSignedIn variant={variant} />
    </Suspense>
  );
}

function MenuSignedOut({ variant }: { variant: NavVariant }) {
  return (
    <li>
      <SignInLink className={MENU_ITEM[variant].base} />
    </li>
  );
}

async function MenuSignedIn({ variant }: { variant: NavVariant }) {
  const viewer = await getViewer();
  if (!viewer) return <MenuSignedOut variant={variant} />;
  const row = MENU_ROW[variant];
  return (
    <>
      <li>
        <NavLink href="/dashboard" section="dashboard" className={MENU_ITEM[variant].base} currentClassName={MENU_ITEM[variant].current}>
          Dashboard
        </NavLink>
      </li>
      <li className="mt-4">
        <p className={MENU_CAPTION[variant]}>Signed in as {nameOf(viewer)}</p>
        <ul className="mt-1">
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
export function MenuAccount({ variant }: { variant: NavVariant }) {
  return (
    <Suspense fallback={<MenuSignedOut variant={variant} />}>
      <MenuSignedIn variant={variant} />
    </Suspense>
  );
}

const ADD_HREF_SIGNED_OUT = "/auth/sign-up?role=founder";

async function AddStartupResolved({ className }: { className?: string }) {
  const viewer = await getViewer();
  return (
    <Link href={viewer ? "/dashboard" : ADD_HREF_SIGNED_OUT} className={className}>
      Add your startup
    </Link>
  );
}

/**
 * "Add your startup": to the dashboard when signed in (where founders list
 * and edit theirs), else to sign-up as a founder. The sign-up link is the
 * fallback while the session is read.
 */
export function AddStartupLink({ className }: { className?: string }) {
  return (
    <Suspense
      fallback={
        <Link href={ADD_HREF_SIGNED_OUT} className={cn(className)}>
          Add your startup
        </Link>
      }
    >
      <AddStartupResolved className={className} />
    </Suspense>
  );
}
