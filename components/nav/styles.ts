import { buttonClass } from "@/components/paper/button";
import { FOCUS as PAPER_FOCUS, FOCUS_SCENE, FRAME, SHEET_PAD } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// The header's classes (DESIGN.md §6.1). The header sits on the sky on every
// page, so it has one tone: light on the sky. The phone menu and the account
// menu are paper; the site name and the icon button also come in a "paper"
// tone for the phone menu's own header row. Plain strings, so server and
// client code share them.

export type NavVariant = "scene" | "paper";

export const FOCUS: Record<NavVariant, string> = { scene: FOCUS_SCENE, paper: PAPER_FOCUS };

/**
 * One 64px row in the sheet's frame, padded like the sheet: the same box on
 * every page (the homepage too), so the header never moves and its edges line
 * up with the sheet's content.
 */
export const HEADER_ROW = cn(FRAME, SHEET_PAD, "flex h-16 items-center justify-between gap-4");

/** The site name: one line, never wrapping. */
export const SITE_NAME_CLASS: Record<NavVariant, string> = {
  scene: cn("text-paper-board hover:text-white", FOCUS_SCENE),
  paper: cn("text-ink", PAPER_FOCUS),
};

/** Text links in the header row (Browse startups, Dashboard); the current page is marked with colour only. */
export const HEADER_LINK = {
  base: cn(
    "relative inline-flex h-10 items-center whitespace-nowrap rounded-[2px] px-2.5 text-[15px] font-medium text-paper-board/[0.62] transition-colors duration-120 ease-out hover:text-paper-board",
    FOCUS_SCENE,
  ),
  current: "text-paper-board",
};

/** Sign in: the small secondary button, in the sky's tone. */
export const HEADER_BUTTON = buttonClass({ variant: "secondary", size: "sm", scene: true });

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

/** The phone menu's main items: 56px rows on paper, the current one marked with colour only. */
export const MENU_ITEM = {
  base: cn(
    "flex min-h-14 w-full items-center border-b border-rule text-[22px] font-semibold leading-7 tracking-[-0.01em] text-ink-3 transition-colors duration-120 ease-out hover:text-ink",
    PAPER_FOCUS,
    "focus-visible:-outline-offset-2",
  ),
  current: "text-ink",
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

/** View transition types: links on the homepage to any other page, and links back to it (DESIGN.md §10). */
export const TO_SHEET = ["to-sheet"];
export const TO_HOME = ["to-home"];
