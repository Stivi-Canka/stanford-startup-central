import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { getOwnStartupId, getViewer, type Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { NavLink, SignInLink } from "./nav-link";
import { HEADER_BUTTON, HEADER_LINK, MENU_CAPTION, MENU_ITEM, MENU_ROW, type NavVariant } from "./styles";

// The signed-in parts of the header and the phone menu. They read the session
// (getViewer), so each sits in <Suspense>. On marketing pages the fallback is
// the signed-out version: the static shell shows Sign in, and a signed-in
// visitor's items stream in. The dashboards (variant "app") are only for
// signed-in visitors (the proxy sends everyone else to sign in), so there the
// fallback is a quiet placeholder that holds the space instead.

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
  const fallback =
    variant === "app" ? (
      <li aria-hidden="true" className="h-8 w-44 rounded-sm bg-app-surface" />
    ) : (
      <HeaderSignedOut variant={variant} />
    );
  return (
    <Suspense fallback={fallback}>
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
  const fallback =
    variant === "app" ? (
      <li aria-hidden="true" className="h-14 rounded-sm bg-app-surface" />
    ) : (
      <MenuSignedOut variant={variant} />
    );
  return (
    <Suspense fallback={fallback}>
      <MenuSignedIn variant={variant} />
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
