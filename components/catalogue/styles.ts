// Shared classes for the catalogue and the dossiers (DESIGN.md §1, Marketing).
// Colours are the folder palette from DESIGN.md §1.5; the focus ring is the
// site's gold outline (§3.2).

/** The marketing focus ring: 2px gold, offset 2px. */
export const CAT_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/** Folder surfaces: the front cover, the back (and its tab), and the dossier paper. */
export const FOLDER_FRONT = "bg-[#0f1116]";
export const FOLDER_BACK = "bg-[#151821]";
export const DOSSIER_PAPER = "bg-[#0c0e13]";

const BUTTON =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0 [@media(pointer:coarse)]:h-11";

/** White on dark: the one primary action in a view. */
export const CAT_BUTTON_PRIMARY = `${BUTTON} bg-white text-[#04060b] hover:bg-white/90 ${CAT_FOCUS}`;
/** A quiet outlined button. */
export const CAT_BUTTON_SECONDARY = `${BUTTON} border border-white/20 bg-white/[0.03] text-zinc-100 hover:border-white/35 hover:bg-white/[0.07] hover:text-white ${CAT_FOCUS}`;

/** A text link: underlined, gold underline on hover. */
export const CAT_LINK =
  "rounded-sm text-zinc-100 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/**
 * The folder grid: one column on phones, two from sm, three from lg (the
 * folder's aspect ratios in components/startups/folder-frame.ts assume this).
 * Rows leave room for the index tabs.
 */
export const FOLDER_GRID = "grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6";

/** Small mono meta text: counts, dates, dossier field labels (DESIGN.md §1.3). */
export const CAT_META = "font-mono text-xs text-zinc-400";

/**
 * The id of a dossier's name heading. Unique per startup and variant, because
 * Next.js keeps recently visited pages in the DOM (hidden), so a fixed id could
 * appear twice and label the wrong dialog.
 */
export const dossierTitleId = (variant: "page" | "overlay", slug: string) => `dossier-${variant}-${slug}`;
