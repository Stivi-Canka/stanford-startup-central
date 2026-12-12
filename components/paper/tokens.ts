// The Print's shared class strings (DESIGN.md). Colours, radii, shadows and
// faces are Tailwind tokens (tailwind.config.ts): paper, ink, rule, field,
// gold, danger, ok; rounded-paper (2px) and rounded-control (6px).

export { CONTAINER, CONTAINER_PAD, GRID_12, SECTION_RHYTHM } from "@/lib/layout";

// The outline style is set as an arbitrary property: tailwind-merge 3 (which
// cn() uses) files Tailwind 3's bare `outline` with the width classes and
// drops it, which would leave the browser's own `auto` ring.

/** The focus ring on paper: 2px solid gold ink, 2px off the element. */
export const FOCUS =
  "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-ink";

/** Focus ring on a label/container wrapping a visually-hidden interactive input. */
export const FOCUS_WITHIN =
  "has-[:focus-visible]:[outline-style:solid] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-ink";

/** The focus ring on the Scene (the night or golden-hour sky): mosaic gold. */
export const FOCUS_SCENE =
  "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8c062]";

/** Colour and border changes: 120ms, ease-out (DESIGN.md §5). */
export const EASE = "transition-colors duration-120 ease-out";

/** 44px tap targets on touch screens. */
export const TOUCH = "[@media(pointer:coarse)]:min-h-11";

/** A standalone link (not inside a sentence): 44px tall on touch screens. */
export const TOUCH_LINK = "[@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center";

/** A record label or field label: Plex Mono 12/16 500 (sentence case). */
export const LABEL = "font-mono text-xs font-medium leading-4 text-ink-2";

/** Meta in mono: dates, counts, hints (12/16, sentence case, >= 4.8:1 on paper). */
export const META = "font-mono text-xs leading-4 text-ink-3";

/** Text steps (DESIGN.md §4): Schibsted Grotesk. */
export const H1 = "text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-ink sm:text-[36px] sm:leading-10";
export const CARD_TITLE = "text-[26px] font-bold leading-8 tracking-[-0.02em] text-ink sm:text-[30px] sm:leading-[34px]";
export const H2 = "text-[22px] font-[650] leading-7 tracking-[-0.015em] text-ink sm:text-2xl sm:leading-[30px]";
export const H3 = "text-lg font-semibold leading-6 tracking-[-0.01em] text-ink";
export const LEDE = "text-lg leading-7 text-ink-2";
export const BODY = "text-base leading-[26px] text-ink";
export const UI = "text-[15px] leading-[22px] text-ink";
export const SMALL = "text-sm leading-5 text-ink";

/** Base Doto dot-matrix face: use ONLY for page titles and big numbers. */
export const DOTO = "font-dots [font-variation-settings:'ROND'_100] font-bold";

/** Masthead page title in light dots over the muted sky (36 / 52 / 64px). */
export const MASTHEAD_TITLE = `${DOTO} leading-[0.95] text-[36px] text-paper-board sm:text-[52px] lg:text-[64px]`;

/** Big-number readout on paper (e.g. profile completeness %, KPI counters). */
export const BIG_NUMBER = `${DOTO} tabular-nums leading-none text-[32px] text-ink sm:text-[40px]`;

/** Board-stock paper card (2px radius, hairline rule-strong border, no shadow). */
export const CARD = "rounded-paper border border-rule-strong bg-paper-board text-ink";

/** Compact board-stock card floating on the sky backdrop (auth, onboarding). */
export const CARD_SHEET = "rounded-paper bg-paper-board text-ink shadow-card [color-scheme:light]";

/** Inline links in running text. */
export const LINK =
  "rounded-paper text-ink underline decoration-rule-strong decoration-1 underline-offset-[3px] hover:decoration-gold-ink active:decoration-ink " +
  EASE +
  " " +
  FOCUS;
