import { buttonClass } from "@/components/paper/button";
import { FOCUS as PAPER_FOCUS, FOCUS_SCENE } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// The header's classes (DESIGN.md §6.1) in its two tones: "scene" over the
// night or golden-hour sky (the homepage, the auth pages, the 404) and "paper"
// on the Print pages. One layout for both; only the colours change. The phone
// menu and the account menu are paper in both tones (DESIGN.md §10: visitors
// meet the paper on the scene). Plain strings, so server and client code share them.

export type NavVariant = "scene" | "paper";

export const FOCUS: Record<NavVariant, string> = { scene: FOCUS_SCENE, paper: PAPER_FOCUS };

/** One row inside the page width, 64px tall: the same box on every page, so it holds still between them. */
export const HEADER_ROW = "mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12";

/** The site name: one line, never wrapping. */
export const SITE_NAME_CLASS: Record<NavVariant, string> = {
  scene: cn("text-paper-board hover:text-white", FOCUS_SCENE),
  paper: cn("text-ink", PAPER_FOCUS),
};

/** Text links in the header row (Browse startups, Dashboard); the current page's has a 2px gold underline. */
export const HEADER_LINK: Record<NavVariant, { base: string; current: string }> = {
  scene: {
    base: cn(
      "relative inline-flex h-10 items-center whitespace-nowrap rounded-[2px] px-2.5 text-[15px] font-medium text-paper-board/[0.72] transition-colors duration-120 ease-out hover:text-paper-board",
      FOCUS_SCENE,
    ),
    current: "text-paper-board after:absolute after:inset-x-2.5 after:bottom-[3px] after:h-0.5 after:bg-[#e8c062]",
  },
  paper: {
    base: cn(
      "relative inline-flex h-10 items-center whitespace-nowrap rounded-[2px] px-2.5 text-[15px] font-medium text-ink-2 transition-colors duration-120 ease-out hover:text-ink",
      PAPER_FOCUS,
    ),
    current: "text-ink after:absolute after:inset-x-2.5 after:bottom-[3px] after:h-0.5 after:bg-gold-ink",
  },
};

/** Sign in: the small secondary button. */
export const HEADER_BUTTON: Record<NavVariant, string> = {
  scene: buttonClass({ variant: "secondary", size: "sm", scene: true }),
  paper: buttonClass({ variant: "secondary", size: "sm" }),
};

/** The 36px square icon buttons (the account menu, sun/moon, the phone menu), 44px on touch. */
export const ICON_BUTTON: Record<NavVariant, string> = {
  scene: cn(
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-paper-board/30 text-paper-board transition-colors duration-120 ease-out hover:border-paper-board/60 data-[state=open]:border-paper-board [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:h-[18px] [&_svg]:w-[18px]",
    FOCUS_SCENE,
  ),
  paper: cn(
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-rule-strong text-ink transition-colors duration-120 ease-out hover:border-ink-2 data-[state=open]:border-ink [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:h-[18px] [&_svg]:w-[18px]",
    PAPER_FOCUS,
  ),
};

/** The phone menu's main items: 56px rows on paper, the current one underlined in gold ink. */
export const MENU_ITEM = {
  base: cn(
    "flex min-h-14 w-full items-center border-b border-rule text-[22px] font-semibold leading-7 tracking-[-0.01em] text-ink transition-colors duration-120 ease-out hover:text-ink-2",
    PAPER_FOCUS,
    "focus-visible:-outline-offset-2",
  ),
  current: "underline decoration-gold-ink decoration-2 underline-offset-8",
};

/** The phone menu's smaller rows (Settings, Sign out, About, the sun/moon switch): 48px. */
export const MENU_ROW = {
  base: cn(
    "flex min-h-12 w-full items-center gap-3 text-left text-base text-ink-2 transition-colors duration-120 ease-out hover:text-ink [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-ink-3",
    PAPER_FOCUS,
    "focus-visible:-outline-offset-2",
  ),
  current: "text-ink",
};

/** A caption in the phone menu ("Signed in as …"). */
export const MENU_CAPTION = "truncate font-mono text-xs leading-4 text-ink-3";
