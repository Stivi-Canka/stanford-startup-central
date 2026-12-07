import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { NavLinks } from "@/components/nav-links";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

/** The sun/moon button and Sign in / Sign up (or the signed-in user and Log out). */
export function HeaderActions() {
  return (
    <div className="flex min-w-0 shrink-0 items-center gap-2">
      <SkyModeToggle />
      {!hasEnvVars ? (
        <EnvVarWarning />
      ) : (
        <Suspense>
          <AuthButton />
        </Suspense>
      )}
    </div>
  );
}

/**
 * The header on the sky pages: the site name, Startups / Founders / Investors,
 * the sun/moon button and Sign in / Sign up. On phones the links get a row of
 * their own below, so everything fits.
 */
export function SiteNav() {
  return (
    <header className="relative z-20">
      <nav aria-label="Main" className="mx-auto max-w-6xl px-5 text-sm sm:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link href="/" className="shrink-0 font-semibold text-white/90 hover:text-white">
            <span className="lg:hidden">Startup Central</span>
            <span className="hidden lg:inline">Stanford Startup Central</span>
          </Link>
          <NavLinks className="max-sm:hidden" />
          <HeaderActions />
        </div>
        <NavLinks className="-mx-2.5 -mt-2 pb-2 sm:hidden" />
      </nav>
    </header>
  );
}
