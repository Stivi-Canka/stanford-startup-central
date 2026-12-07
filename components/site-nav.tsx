import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

/** The header on the sky pages: the site name, the sun/moon button and Sign in / Sign up. */
export function SiteNav() {
  return (
    <header className="relative z-20">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 text-sm sm:px-8">
        <Link href="/" className="shrink-0 font-semibold text-white/90 hover:text-white">
          <span className="sm:hidden">Startup Central</span>
          <span className="hidden sm:inline">Stanford Startup Central</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <SkyModeToggle />
          {!hasEnvVars ? (
            <EnvVarWarning />
          ) : (
            <Suspense>
              <AuthButton />
            </Suspense>
          )}
        </div>
      </nav>
    </header>
  );
}
