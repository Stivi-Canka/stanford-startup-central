import { cn } from "@/lib/utils";
import { FOCUS, FOCUS_SCENE } from "./tokens";

// The header's classes (DESIGN.md §6.1), for the Print (paper) and the Scene
// (the sky). SiteNav (components/site-nav.tsx) and its account pieces use them.

export type HeaderTone = "paper" | "scene";

/** One row inside the page width: 56px on phones, 64px from 640px. */
export const HEADER_ROW = "mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:h-16 sm:px-8 lg:px-12";

export function siteNameClass(tone: HeaderTone) {
  return cn(
    "inline-flex min-h-11 items-center rounded-[2px] text-[17px] font-[650] leading-6 tracking-[-0.01em]",
    tone === "scene" ? cn("text-paper-board", FOCUS_SCENE) : cn("text-ink", FOCUS),
  );
}

/** A header link; the current page's is ink with a 2px gold-ink underline. */
export function navLinkClass(tone: HeaderTone, current = false) {
  const scene = tone === "scene";
  return cn(
    "relative inline-flex h-10 items-center rounded-[2px] px-2.5 text-[15px] font-medium transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11",
    scene ? "text-paper-board/[0.72] hover:text-paper-board" : "text-ink-2 hover:text-ink",
    current &&
      cn(
        "after:absolute after:inset-x-2.5 after:bottom-[3px] after:h-0.5",
        scene ? "text-paper-board after:bg-[#e8c062]" : "text-ink after:bg-gold-ink",
      ),
    scene ? FOCUS_SCENE : FOCUS,
  );
}

/** The 36px account button (opens the account menu). */
export function accountButtonClass(tone: HeaderTone) {
  return cn(
    "inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:h-[18px] [&_svg]:w-[18px]",
    tone === "scene"
      ? cn("border-paper-board/30 text-paper-board hover:border-paper-board/60 data-[state=open]:border-paper-board", FOCUS_SCENE)
      : cn("border-rule-strong text-ink hover:border-ink-2 data-[state=open]:border-ink", FOCUS),
  );
}

/** The 44px menu button on phones. */
export function menuToggleClass(tone: HeaderTone) {
  return cn(
    "inline-flex h-11 w-11 items-center justify-center rounded-md [&_svg]:h-5 [&_svg]:w-5",
    tone === "scene" ? cn("text-paper-board hover:bg-paper-board/10", FOCUS_SCENE) : cn("text-ink hover:bg-ink/[0.05]", FOCUS),
  );
}
