// Site-wide layout geometry and grid primitives (DESIGN.md §5).
// Single source of truth shared between TypeScript (Backdrop horizon & palms)
// and Tailwind class strings (header, masthead, paper content container, 12-col grid).
// Keep MASTHEAD_HEIGHT in sync with the `--mh` custom property in app/globals.css.

/** Responsive breakpoints in CSS px (Tailwind `sm` and `lg`). */
export const BP_TABLET = 640;
export const BP_DESKTOP = 1024;

/** Top header bar height in CSS px (h-16). */
export const HEADER_HEIGHT = 64;

/**
 * Masthead band height (includes the 64px header) in CSS px.
 * Mirrors `--mh` in app/globals.css: 176px phone, 240px tablet (>=640), 280px desktop (>=1024).
 */
export const MASTHEAD_HEIGHT = {
  phone: 176,
  tablet: 240,
  desktop: 280,
} as const;

/** Masthead band height in CSS px for a viewport of `width` CSS px. */
export function mastheadHeight(width: number): number {
  if (width < BP_TABLET) return MASTHEAD_HEIGHT.phone;
  if (width < BP_DESKTOP) return MASTHEAD_HEIGHT.tablet;
  return MASTHEAD_HEIGHT.desktop;
}

/** Max inner content width in CSS px (12-column desktop grid). */
export const CONTENT_MAX_WIDTH = 1200;

/** Horizontal container padding: 20px phone, 32px tablet, 48px desktop. */
export const CONTAINER_PAD = "px-5 sm:px-8 lg:px-12";

/**
 * Centered page container: up to 1200px inner content width plus 20 / 32 / 48px
 * horizontal padding (1200 + 2 * 48 = 1296px outer max-width on desktop).
 * Shared by the header, masthead text, paper page content, and footer so left
 * and right content edges align pixel-for-pixel everywhere.
 */
export const CONTAINER = "mx-auto w-full max-w-[1296px] px-5 sm:px-8 lg:px-12";

/** Header row aligned to the 1200px content grid (64px tall). */
export const HEADER_ROW = "mx-auto flex h-16 w-full max-w-[1296px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12";

/** 4 / 8 / 12-column responsive layout grid with 16 / 24 / 32px gutters. */
export const GRID_12 = "grid grid-cols-4 gap-4 sm:grid-cols-8 sm:gap-6 lg:grid-cols-12 lg:gap-8";

/** Vertical section rhythm: 32px phone, 40px tablet, 48px desktop. */
export const SECTION_RHYTHM = "space-y-8 sm:space-y-10 lg:space-y-12";
