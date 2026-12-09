// Shared classes for the catalogue and the dossiers, in the Archive system
// (components/archive/tokens.ts): pressboard surfaces, Plex Mono meta, the
// pale gold focus ring.

import { BTN_DARK, META_DARK } from "@/components/archive/tokens";

/** The marketing focus ring: 2px gold, offset 2px. */
export const CAT_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/** Folder surfaces: the front cover, the back (and its tab), and the dossier paper. */
export const FOLDER_FRONT = "bg-[#1c2438]";
export const FOLDER_BACK = "bg-[#151b2b]";
export const DOSSIER_PAPER = "bg-[#1c2438]";

/** Stone on dark: the one primary action in a view. */
export const CAT_BUTTON_PRIMARY = BTN_DARK.primary;
/** A quiet outlined button. */
export const CAT_BUTTON_SECONDARY = BTN_DARK.secondary;

/** A text link: underlined, gold underline on hover. */
export const CAT_LINK =
  "rounded-sm text-[#efe6d2] underline decoration-[#8a93a8] underline-offset-4 transition-colors hover:text-white hover:decoration-[#e8c062] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/**
 * The folder grid: one column on phones, two from sm, three from lg (the
 * folder's geometry in components/startups/folder.tsx assumes this).
 * Rows leave room for the index tabs.
 */
export const FOLDER_GRID = "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8";

/** Small mono meta text: counts, dates, dossier field labels (DESIGN.md §1.3). */
export const CAT_META = META_DARK;

/**
 * The id of a dossier's name heading. Unique per startup and variant, because
 * Next.js keeps recently visited pages in the DOM (hidden), so a fixed id could
 * appear twice and label the wrong dialog.
 */
export const dossierTitleId = (variant: "page" | "overlay", slug: string) => `dossier-${variant}-${slug}`;
