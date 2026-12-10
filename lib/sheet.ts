// The sheet's geometry (DESIGN.md §5): every page except the homepage lays its
// content on one centred paper sheet over the sky. The numbers here are the
// single source for code that needs them (the backdrop places its palms in the
// side gutters); the same values are written as Tailwind classes in
// components/paper/sheet.tsx and components/nav/styles.ts. Keep them in step.

/** The sheet's widest, CSS px. */
export const SHEET_MAX = 1120;

/** Breakpoints, CSS px (Tailwind's sm and lg). */
export const BP_TABLET = 640;
export const BP_DESKTOP = 1024;

/** The sky kept on each side of the sheet at the least: none on phones (the sheet fills the width), 16px on tablets, 24px from 1024px. */
export function sheetMargin(w: number): number {
  return w < BP_TABLET ? 0 : w < BP_DESKTOP ? 16 : 24;
}

/** The sheet's width in a window w CSS px wide. */
export function sheetWidth(w: number): number {
  return w < BP_TABLET ? w : Math.min(w - 2 * sheetMargin(w), SHEET_MAX);
}

/** The sky on each side of the sheet (the side gutter), CSS px. */
export function sideGutter(w: number): number {
  return Math.max(0, (w - sheetWidth(w)) / 2);
}

/** The header row's height, and the sky kept between it and the sheet's top edge, CSS px. */
export const HEADER_HEIGHT = 64;
export const SHEET_TOP_GAP = 8;
