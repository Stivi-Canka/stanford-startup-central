"use client";

import { ChevronDown } from "lucide-react";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { A_FOCUS } from "./tokens";

// TEMPORARY (design-pass preview). Direction A's header: the full site name,
// then the sun/moon switch, Browse startups and Sign in (signed out), or
// Browse startups, Dashboard and the account menu (signed in). Links go
// nowhere in the preview.

const LINK =
  "inline-flex h-8 items-center whitespace-nowrap rounded-[3px] px-2.5 text-sm text-[#c9c3b6] underline-offset-[6px] transition-colors hover:text-[#efe6d2]";
const CURRENT = "text-[#efe6d2] underline decoration-[#e8c062] decoration-2";

export function HeaderA({ signedIn = false, className }: { signedIn?: boolean; className?: string }) {
  return (
    <header className={cn("relative z-20", className)}>
      <nav aria-label="Main (preview)" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8 lg:px-14">
        <a href="#top" className={cn("shrink-0 rounded-sm text-sm font-semibold text-[#efe6d2]", A_FOCUS)}>
          {SITE_NAME}
        </a>
        <ul className="flex items-center gap-1.5 max-sm:hidden">
          {!signedIn && (
            <li className="mr-1">
              <SkyModeToggle />
            </li>
          )}
          <li>
            <a href="#catalogue" aria-current={signedIn ? undefined : "page"} className={cn(LINK, !signedIn && CURRENT, A_FOCUS)}>
              Browse startups
            </a>
          </li>
          {signedIn ? (
            <>
              <li>
                <a href="#dashboard" aria-current="page" className={cn(LINK, CURRENT, A_FOCUS)}>
                  Dashboard
                </a>
              </li>
              <li className="ml-1">
                <button
                  type="button"
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#2a3350] px-2.5 text-sm text-[#efe6d2] hover:border-[#6b7590]",
                    A_FOCUS,
                  )}
                >
                  Maya
                  <ChevronDown aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[#9aa1b2]" />
                </button>
              </li>
            </>
          ) : (
            <li className="ml-1">
              <a
                href="#top"
                className={cn(
                  "inline-flex h-8 items-center rounded-[3px] border border-[#6b7590] px-3 text-sm text-[#efe6d2] hover:border-[#9aa1b2]",
                  A_FOCUS,
                )}
              >
                Sign in
              </a>
            </li>
          )}
        </ul>
        <button
          type="button"
          className={cn("inline-flex h-11 items-center rounded-[3px] border border-[#2a3350] px-3 text-sm text-[#efe6d2] sm:hidden", A_FOCUS)}
        >
          Menu
        </button>
      </nav>
    </header>
  );
}
