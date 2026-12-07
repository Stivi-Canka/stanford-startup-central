"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NavLinks } from "@/components/nav-links";
import { cn } from "@/lib/utils";

/**
 * A slim header that stays at the top of the homepage, so the links, Sign in
 * and Sign up are always reachable. Transparent over the hero; once the
 * sections cover the hero it turns dark and translucent and shows the site
 * name. `children` is the right side (HeaderActions): on phones that's the
 * sun/moon and menu buttons, and the menu's panel (links, Sign in / Sign up)
 * opens below this header, which turns solid while it's open.
 */
export function SiteHeader({ children }: { children: React.ReactNode }) {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.85);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-30 border-b transition-colors duration-300",
        solid ? "border-white/10 bg-[#04060b]/80 backdrop-blur-md" : "border-transparent",
        // Solid while the phone menu is open, so it reads as one panel over the hero.
        "has-[[data-mobile-menu-open]]:border-white/10 has-[[data-mobile-menu-open]]:bg-[#04060b]/95 has-[[data-mobile-menu-open]]:backdrop-blur-md",
      )}
    >
      <nav aria-label="Main" className="px-5 text-sm sm:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link
            href="/"
            tabIndex={solid ? undefined : -1}
            aria-hidden={solid ? undefined : true}
            className={cn(
              "shrink-0 rounded-sm font-semibold text-white/90 transition-opacity duration-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200",
              solid ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <span className="lg:hidden">Startup Central</span>
            <span className="hidden lg:inline">Stanford Startup Central</span>
          </Link>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <NavLinks className="max-sm:hidden" />
            {children}
          </div>
        </div>
      </nav>
    </header>
  );
}
