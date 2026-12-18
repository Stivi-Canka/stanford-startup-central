import { buttonClass } from "@/components/paper/button";
import { FOCUS as PAPER_FOCUS, FOCUS_SCENE } from "@/components/paper/tokens";
import { HEADER_ROW } from "@/lib/layout";
import { cn } from "@/lib/utils";

// Header and menu classes (DESIGN.md §6.1). The header sits on the sky on
// every page with a subtle top veil for >= 4.5:1 contrast in day and night.
// Active destinations are marked by colour and weight only (never underlines).
// Icons stay uniform at 16px / stroke 1.5 across all controls.

export type NavVariant = "scene" | "paper";

export const FOCUS: Record<NavVariant, string> = { scene: FOCUS_SCENE, paper: PAPER_FOCUS };

/**
 * One 64px header row aligned to the 1200px content grid (lib/layout.ts).
 * Identical on every page so the header never shifts during transitions and
 * aligns pixel-for-pixel with masthead text and paper content.
 */
export { HEADER_ROW };

/** The site name: one line, never wrapping. */
export const SITE_NAME_CLASS: Record<NavVariant, string> = {
  // Hidden while the skip link (drawn over it) has focus, so no half-covered name peeks out beside it.
  scene: cn(
    "text-paper-board [text-shadow:0_1px_6px_rgb(4_6_11/0.6)] hover:text-white [header:has([data-skip-link]:focus)_&]:invisible",
    FOCUS_SCENE,
  ),
  paper: cn("text-ink", PAPER_FOCUS),
};

/** Text links in the header row; active destination uses full brightness and semibold weight only. */
export const HEADER_LINK = {
  base: cn(
    "relative inline-flex h-10 items-center whitespace-nowrap rounded-control px-2.5 text-sm font-normal leading-5 text-paper-board/88 [text-shadow:0_1px_6px_rgb(4_6_11/0.6)] transition-colors duration-120 ease-out hover:text-white [@media(pointer:coarse)]:h-11",
    FOCUS_SCENE,
  ),
  current: "font-semibold text-white",
};

/** Sign in: small secondary button in the sky's tone. */
export const HEADER_BUTTON = buttonClass({ variant: "secondary", size: "sm", scene: true });

/** 36px square icon buttons (account menu, sun/moon, phone menu), 44px on touch, 16px Lucide stroke 1.5. */
export const ICON_BUTTON: Record<NavVariant, string> = {
  scene: cn(
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-paper-board/50 text-paper-board transition-colors duration-120 ease-out hover:border-paper-board hover:text-white data-[state=open]:border-paper-board data-[state=open]:text-white [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:size-4 [&_svg]:stroke-[1.5]",
    FOCUS_SCENE,
  ),
  paper: cn(
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-rule-strong text-ink transition-colors duration-120 ease-out hover:border-ink-2 data-[state=open]:border-ink [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:size-4 [&_svg]:stroke-[1.5]",
    PAPER_FOCUS,
  ),
};

/**
 * Borderless 36px icon controls on the sky (the bell, the sun/moon button):
 * the account button and the phone menu button keep the only rings, so the
 * row reads as links, two quiet icons and one account control. Same size and
 * focus as ICON_BUTTON.scene; hover and the current page get a faint wash.
 */
export const ICON_BUTTON_QUIET = {
  scene: cn(
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-paper-board transition-colors duration-120 ease-out hover:bg-white/10 hover:text-white [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [&_svg]:size-4 [&_svg]:stroke-[1.5]",
    FOCUS_SCENE,
  ),
  current: "bg-white/10 text-white",
};

/** Phone menu primary items: 56px rows on paper, active state marked by colour and weight only. */
export const MENU_ITEM = {
  base: cn(
    "flex min-h-14 w-full items-center border-b border-rule text-[22px] font-normal leading-7 tracking-[-0.015em] text-ink-2 transition-colors duration-120 ease-out hover:text-ink",
    PAPER_FOCUS,
    "focus-visible:-outline-offset-2",
  ),
  current: "font-semibold text-ink",
};

/** Phone menu secondary rows (Profile, Settings, Sign out, About, sun/moon): 48px, 16px icons at stroke 1.5. */
export const MENU_ROW = {
  base: cn(
    "flex min-h-12 w-full items-center gap-3 text-left text-base font-normal leading-6 text-ink-2 transition-colors duration-120 ease-out hover:text-ink [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.5] [&_svg]:text-ink-3",
    PAPER_FOCUS,
    "focus-visible:-outline-offset-2",
  ),
  current: "font-semibold text-ink [&_svg]:text-ink",
};

/** Caption in the phone menu ("Signed in as …"). */
export const MENU_CAPTION = "truncate font-mono text-xs leading-4 text-ink-3";
