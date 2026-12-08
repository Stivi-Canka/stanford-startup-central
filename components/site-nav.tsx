import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { NavLinks } from "@/components/nav-links";
import { MobileMenu } from "@/components/nav/mobile-menu";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

/** Sign in / Sign up, or the signed-in user and Log out. Reads cookies, hence the Suspense. */
function Auth({ variant }: { variant?: "inline" | "menu" }) {
  if (!hasEnvVars) return <EnvVarWarning />;
  return (
    <Suspense>
      <AuthButton variant={variant} />
    </Suspense>
  );
}

/**
 * The right side of a header row: the sun/moon button (unless
 * `showSkyToggle` is false), then Sign in / Sign up from `sm` up, or the menu
 * button on phones, whose panel holds the links and the auth controls.
 *
 * The menu panel spans the nearest positioned ancestor, so render this inside
 * a positioned <header> with no positioned elements in between.
 */
export function HeaderActions({ showSkyToggle = true }: { showSkyToggle?: boolean }) {
  return (
    <div className="flex min-w-0 shrink-0 items-center gap-2">
      {showSkyToggle && <SkyModeToggle />}
      <div className="flex min-w-0 items-center max-sm:hidden">
        <Auth />
      </div>
      <MobileMenu className="sm:hidden" auth={<Auth variant="menu" />} />
    </div>
  );
}

/**
 * The header on the sky pages: the site name, Startups / Founders, the
 * sun/moon button (unless `showSkyToggle` is false) and Sign in / Sign up.
 * On phones the links and Sign in / Sign up move into a menu.
 */
export function SiteNav({
  showSkyToggle = true,
  variant = "marketing",
}: {
  showSkyToggle?: boolean;
  /** "marketing": over the scenes (DESIGN.md §1). "app": the graphite dashboards (§2), no sky toggle. */
  variant?: "marketing" | "app";
}) {
  void variant; // Styled per variant by workstream A.
  return (
    <header className="relative z-20">
      <nav aria-label="Main" className="mx-auto max-w-6xl px-5 text-sm sm:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link
            href="/"
            className="shrink-0 rounded-sm font-semibold text-white/90 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
          >
            <span className="lg:hidden">Startup Central</span>
            <span className="hidden lg:inline">Stanford Startup Central</span>
          </Link>
          <NavLinks className="max-sm:hidden" />
          <HeaderActions showSkyToggle={showSkyToggle} />
        </div>
      </nav>
    </header>
  );
}
