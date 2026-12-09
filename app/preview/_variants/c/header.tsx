"use client";

import { ChevronDown, Menu } from "lucide-react";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { cn } from "@/lib/utils";
import { C_FOCUS, C_PAGE, SERIF } from "./styles";

// TEMPORARY (design-pass preview). Direction C's header: the site name set as
// a wordmark in Newsreader, the links and buttons in Geist Sans, the current
// section underlined in gold. `signedIn` is the dashboard's row (no sun/moon,
// as on the real dashboards). Below sm, the real site's menu button.

const LINK =
  "inline-flex h-8 items-center whitespace-nowrap rounded-[2px] px-2.5 font-sans text-sm text-[#cfc8ba] underline-offset-[7px] transition-colors duration-150 hover:text-[#efe6d2] [@media(pointer:coarse)]:h-11";
const CURRENT = "text-[#efe6d2] underline decoration-[#e8c062] decoration-2";
const BORDERED =
  "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[#efe6d2]/30 px-3 font-sans text-sm text-[#efe6d2] transition-colors duration-150 hover:border-[#efe6d2]/60 [@media(pointer:coarse)]:h-11 [&_svg]:size-3.5";
const TOGGLE = "border-0 bg-transparent text-[#cfc8ba] shadow-none hover:bg-[#efe6d2]/[0.06] hover:text-[#efe6d2]";

export function HeaderC({ signedIn = false }: { signedIn?: boolean }) {
  const stop = (event: React.MouseEvent) => event.preventDefault();
  return (
    <header className="relative z-20">
      <nav aria-label={signedIn ? "Dashboard header (preview)" : "Main (preview)"} className={cn(C_PAGE, "flex h-16 items-center justify-between gap-4")}>
        <a
          href="#"
          onClick={stop}
          className={cn(SERIF, "shrink-0 rounded-[2px] text-[19px] leading-none text-[#efe6d2] transition-colors hover:text-white", C_FOCUS)}
        >
          Stanford Startup Central
        </a>

        <ul className="flex items-center gap-1.5 max-sm:hidden">
          {!signedIn && (
            <li className="mr-1">
              <SkyModeToggle className={TOGGLE} />
            </li>
          )}
          <li>
            <a href="#" onClick={stop} aria-current={signedIn ? undefined : "page"} className={cn(LINK, !signedIn && CURRENT, C_FOCUS)}>
              Browse startups
            </a>
          </li>
          {signedIn ? (
            <>
              <li>
                <a href="#" onClick={stop} aria-current="page" className={cn(LINK, CURRENT, C_FOCUS)}>
                  Dashboard
                </a>
              </li>
              <li className="ml-1">
                <button type="button" aria-haspopup="menu" className={cn(BORDERED, C_FOCUS)}>
                  Maya
                  <ChevronDown aria-hidden="true" strokeWidth={1.5} />
                  <span className="sr-only"> (account menu)</span>
                </button>
              </li>
            </>
          ) : (
            <li className="ml-1">
              <a href="#" onClick={stop} className={cn(BORDERED, C_FOCUS)}>
                Sign in
              </a>
            </li>
          )}
        </ul>

        <div className="flex items-center gap-1 sm:hidden">
          {!signedIn && <SkyModeToggle className={TOGGLE} />}
          <button
            type="button"
            aria-label="Menu"
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-[#efe6d2] hover:bg-[#efe6d2]/[0.06] [&_svg]:size-5",
              C_FOCUS,
            )}
          >
            <Menu aria-hidden="true" strokeWidth={1.5} />
          </button>
        </div>
      </nav>
    </header>
  );
}
