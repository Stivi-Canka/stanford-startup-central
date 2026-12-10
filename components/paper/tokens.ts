// The Print's shared class strings (DESIGN.md). Colours, shadows and faces are
// Tailwind tokens (tailwind.config.ts): paper, ink, rule, field, gold, danger, ok.

// The outline style is set as an arbitrary property: tailwind-merge 3 (which
// cn() uses) files Tailwind 3's bare `outline` with the width classes and
// drops it, which would leave the browser's own `auto` ring.

/** The focus ring on paper: 2px solid gold ink, 2px off the element. */
export const FOCUS =
  "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-ink";

/** The focus ring on the Scene (the night or golden-hour sky): mosaic gold. */
export const FOCUS_SCENE =
  "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8c062]";

/** Colour and border changes: 120ms, ease-out (DESIGN.md §5). */
export const EASE = "transition-colors duration-120 ease-out";

/** 44px tap targets on touch screens. */
export const TOUCH = "[@media(pointer:coarse)]:min-h-11";

/** A standalone link (not inside a sentence): 44px tall on touch screens. */
export const TOUCH_LINK = "[@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center";

/**
 * The sheet's frame (DESIGN.md §5, lib/sheet.ts): full width on phones, 16px
 * of sky each side on tablets, at most 1120px from 1024px (24px of sky at the
 * least). The header row uses the same frame, so its edges line up with the
 * sheet's content.
 */
export const FRAME = "mx-auto w-full sm:w-[calc(100%-2rem)] lg:w-[min(calc(100%-3rem),70rem)]";

/** The sheet's inner padding (20 / 32 / 48px): the page's content edge. */
export const SHEET_PAD = "px-5 sm:px-8 lg:px-12";

/** A page's content inside the sheet: full width (the sheet already pads it). */
export const PAGE = "w-full";

/** A record label or field label: Plex Mono 12/16 500. */
export const LABEL = "font-mono text-xs font-medium leading-4 text-ink-2";

/** Meta in mono: dates, counts, hints. */
export const META = "font-mono text-xs leading-4 text-ink-3";

/** Text steps (DESIGN.md §3.1). */
export const H1 = "text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-ink sm:text-[36px] sm:leading-10";
export const H2 = "text-2xl font-[650] leading-[30px] tracking-[-0.015em] text-ink";
export const H3 = "text-lg font-semibold leading-6 tracking-[-0.01em] text-ink";
export const LEDE = "text-lg leading-7 text-ink-2";
export const BODY = "text-base leading-[26px] text-ink";

/** The readout: Doto with round dots, the catalogue's "Startups". */
export const READOUT =
  "font-dots [font-variation-settings:'ROND'_100] font-bold leading-none text-ink text-[56px] sm:text-[84px]";

/** Inline links in running text. */
export const LINK =
  "rounded-[2px] text-ink underline decoration-rule-strong decoration-1 underline-offset-[3px] hover:decoration-gold-ink " +
  EASE +
  " " +
  FOCUS;
