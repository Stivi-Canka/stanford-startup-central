// Shared design tokens and unified 7-step type scale (DESIGN.md §3–§5).
// Colours, radii, shadows, and font families come from tailwind.config.ts:
// paper, ink, rule, field, gold, danger, ok; rounded-paper (2px) and
// rounded-control (6px).

export { CONTAINER, CONTAINER_PAD, GRID_12, SECTION_RHYTHM } from "@/lib/layout";

// The outline style is set as an arbitrary property: tailwind-merge 3 (which
// cn() uses) files Tailwind 3's bare `outline` with the width classes and
// drops it, which would leave the browser's own `auto` ring.

/** Focus ring on paper: 2px solid gold ink, 2px off the element. */
export const FOCUS =
  "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-ink";

/** Focus ring on a container wrapping a visually-hidden interactive input. */
export const FOCUS_WITHIN =
  "has-[:focus-visible]:[outline-style:solid] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-ink";

/** Focus ring on the Scene (night or golden-hour sky): mosaic gold. */
export const FOCUS_SCENE =
  "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8c062]";

/** Colour and border transitions: 120ms, ease-out (DESIGN.md §8). */
export const EASE = "transition-colors duration-120 ease-out";

/** 44px tap targets on coarse pointers. */
export const TOUCH = "[@media(pointer:coarse)]:min-h-11";

/** Standalone link (not inside a sentence): 44px tall on coarse pointers. */
export const TOUCH_LINK =
  "[@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center";

/** Tabular lining figures for numeric columns, counts, percentages, and tables; not for date or prose sentences (DESIGN.md §4.1). */
export const TABULAR = "tabular-nums";

// ---------------------------------------------------------------------------
// Unified 7-step type scale (DESIGN.md §4.1)
//   1. DISPLAY  34/40 -> 44/48 -> 52/56  Schibsted Grotesk 700
//   2. H1       28/34 -> 34/40           Schibsted Grotesk 700
//   3. H2       22/28 -> 24/30           Schibsted Grotesk 650
//   4. H3       18/24                    Schibsted Grotesk 600
//   5. BODY     16/26                    Schibsted Grotesk 400
//   6. SMALL    14/20                    Schibsted Grotesk 400
//   7. LABEL    12/16                    IBM Plex Mono 500 (strictly <= 13px)
// ---------------------------------------------------------------------------

/** Step 1 — Display: large editorial and masthead titles in Schibsted Grotesk. */
export const DISPLAY =
  "font-sans text-[34px] font-bold leading-[40px] tracking-[-0.025em] text-ink sm:text-[44px] sm:leading-[48px] lg:text-[52px] lg:leading-[56px]";

/** Alias for DISPLAY. */
export const TYPE_DISPLAY = DISPLAY;

/** Step 2 — H1: primary record, dossier, event, and card titles on paper. */
export const H1 =
  "font-sans text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-ink sm:text-[34px] sm:leading-[40px]";

/** Step 3 — H2: section headings. */
export const H2 =
  "font-sans text-[22px] font-[650] leading-7 tracking-[-0.015em] text-ink sm:text-2xl sm:leading-[30px]";

/** Step 4 — H3: subsection, card, and folder titles. */
export const H3 = "font-sans text-lg font-semibold leading-6 tracking-[-0.01em] text-ink";

/** Step 5 — Body: primary reading prose. */
export const BODY = "font-sans text-base font-normal leading-[26px] text-ink";

/** Step 6 — Small: supporting prose, compact UI labels, helper sentences, table cells. */
export const SMALL = "font-sans text-sm font-normal leading-5 text-ink";

/** Step 7 — Label: field labels, record keys, card type labels (IBM Plex Mono 12/16, <= 13px). */
export const LABEL = "font-mono text-xs font-medium leading-4 text-ink-2";

// ---------------------------------------------------------------------------
// Dedicated Hero Wordmark (ONLY place Doto is permitted in tokens)
// ---------------------------------------------------------------------------

/** Homepage hero wordmark ("Stanford Startup Central"): Doto 700 ROND 100 ONLY on `/`. */
export const HERO_WORDMARK =
  "font-dots [font-variation-settings:'ROND'_100] text-[40px] font-bold leading-[0.95] text-paper-board sm:text-[56px] lg:text-[64px]";

// ---------------------------------------------------------------------------
// Semantic role tokens mapped strictly onto the 7-step scale (zero Doto, zero mono > 13px)
// ---------------------------------------------------------------------------

/** Masthead page title over the sky: DISPLAY step in light paper-board (Schibsted Grotesk). */
export const MASTHEAD_TITLE = `${DISPLAY} text-paper-board`;

/** Masthead context line below the title: Schibsted Grotesk 15–16px (never mono). */
export const MASTHEAD_CONTEXT =
  "font-sans text-[15px] font-normal leading-[22px] text-paper-board/90 sm:text-base sm:leading-6";

/**
 * Back link rendered inside the masthead context slot (e.g. "All startups", "All events").
 * It takes one context line's height, also with its 44px touch target, so the title
 * sits exactly where it does on the page it leads back to.
 */
export const MASTHEAD_BACK_LINK =
  "inline-flex align-top [@media(pointer:coarse)]:-my-[11px] sm:[@media(pointer:coarse)]:-my-2.5 items-center gap-1.5 rounded-paper font-sans text-[15px] font-medium leading-[22px] text-paper-board/90 hover:text-white sm:text-base sm:leading-6 " +
  EASE +
  " " +
  FOCUS_SCENE +
  " " +
  TOUCH_LINK;

/** Big numeric readout on paper (KPI tiles, completeness %): H1 step + tabular figures (Schibsted Grotesk). */
export const BIG_NUMBER = `${H1} ${TABULAR} leading-none`;

/** Primary card heading (auth, onboarding, Notice): H1 step. */
export const CARD_TITLE = H1;

/** Secondary intro line on paper: BODY step in ink-2. */
export const LEDE = "font-sans text-base font-normal leading-[26px] text-ink-2";

/** Default UI copy: SMALL step. */
export const UI = SMALL;

/** Secondary metadata (dates, counts, hints): LABEL step (IBM Plex Mono 12/16, regular, ink-3). */
export const META = "font-mono text-xs font-normal leading-4 text-ink-3";

/** Compact status label / stamp typography: LABEL step (IBM Plex Mono 12/16, medium, <= 13px). */
export const STAMP = "font-mono text-xs font-medium leading-4";

// ---------------------------------------------------------------------------
// Surface & link primitives
// ---------------------------------------------------------------------------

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
