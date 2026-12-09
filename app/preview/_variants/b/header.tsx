"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FOCUS_DARK } from "./tokens";

// TEMPORARY (design-pass preview, direction B). The site header as it would
// look in the archive: the full name, then the sun/moon button, Browse
// startups and Sign in (marketing), or Browse startups, Dashboard and the
// account button (signed in). The links go to the real pages.

const LINK = cn(
  "inline-flex h-8 items-center whitespace-nowrap rounded-[3px] px-2.5 text-sm text-[#c9c3b6] underline-offset-[6px] transition-colors hover:text-[#efe6d2] [@media(pointer:coarse)]:h-11",
  FOCUS_DARK,
);
const CURRENT = "text-[#efe6d2] underline decoration-[#e8c062] decoration-2";
const BUTTON = cn(
  "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[#6b7590] px-3 text-sm text-[#efe6d2] transition-colors hover:border-[#9aa1b2] hover:bg-white/[0.04] [@media(pointer:coarse)]:h-11 [&_svg]:size-4",
  FOCUS_DARK,
);

export function ArchiveHeader({ signedIn = false, className }: { signedIn?: boolean; className?: string }) {
  return (
    <header className={cn("relative z-20", className)}>
      <nav
        aria-label={signedIn ? "Main (signed in)" : "Main"}
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8 lg:px-14"
      >
        <Link
          href="/"
          className={cn(
            "min-w-0 rounded-[2px] text-[15px] font-semibold tracking-tight text-[#efe6d2] [@media(pointer:coarse)]:py-3",
            FOCUS_DARK,
          )}
        >
          {SITE_NAME}
        </Link>
        <ul className="flex shrink-0 items-center gap-1.5">
          {!signedIn && (
            <li className="mr-1 max-sm:hidden">
              <SkyModeToggle className="h-8 w-8 rounded-[3px] border-[#6b7590] bg-transparent text-[#efe6d2] hover:bg-white/[0.04]" />
            </li>
          )}
          <li className="max-sm:hidden">
            <Link href="/startups" aria-current={signedIn ? undefined : "page"} className={cn(LINK, !signedIn && CURRENT)}>
              Browse startups
            </Link>
          </li>
          {signedIn ? (
            <>
              <li className="max-sm:hidden">
                <Link href="/dashboard" aria-current="page" className={cn(LINK, CURRENT)}>
                  Dashboard
                </Link>
              </li>
              <li>
                <button type="button" className={BUTTON}>
                  Maya
                  <ChevronDown aria-hidden="true" strokeWidth={1.75} />
                  <span className="sr-only">, account menu</span>
                </button>
              </li>
            </>
          ) : (
            <li>
              <Link href="/auth/login" className={BUTTON}>
                Sign in
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
