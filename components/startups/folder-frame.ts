// The geometry of a closed folder, shared by StartupFolder and its skeleton so
// loading never shifts the grid: a 28px tab row, the back panel showing as a
// 5px strip above the front, and a front with a fixed aspect ratio per
// breakpoint (one column on phones, two from sm, three from lg).

import { FOLDER_BACK, FOLDER_FRONT } from "@/components/catalogue/styles";

/** The row the index tab sits in. The tab is 4px taller and tucks behind the back panel's top. */
export const FOLDER_TAB_ROW = "relative z-[1] flex h-7 px-2";

/** The index tab: rounded top corners, square bottom, part of the back panel. */
export const FOLDER_TAB = `${FOLDER_BACK} flex h-8 min-w-0 max-w-[72%] items-start rounded-t-md px-3 pt-[7px] shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]`;

/** The back panel behind the front (only its top strip shows). */
export const FOLDER_BACK_PANEL = `${FOLDER_BACK} absolute inset-x-0 bottom-0 top-7 rounded-md shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]`;

/** A sheet inside, peeking 3px above the front. */
export const FOLDER_SHEET_EDGE = "absolute inset-x-3 top-[30px] h-2 rounded-t-sm bg-[#20232c] shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]";

/**
 * The front cover: fixed aspect ratio, 1px top highlight instead of a shadow.
 * Below 360px it starts at 4/3, because 3/2 is shorter than the content (48px
 * emblem, three lines of one-liner and the stage line need 204px with padding)
 * and the folder would grow past its skeleton.
 */
export const FOLDER_FRONT_PANEL = `${FOLDER_FRONT} relative z-10 mt-[5px] flex aspect-[4/3] flex-col rounded-md p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] min-[360px]:aspect-[3/2] sm:aspect-[4/3] md:aspect-[3/2] lg:aspect-[4/3]`;

/**
 * Where the tab sits along the top, as a share of the free space, by grid
 * position. Five offsets don't line up with two or three columns, so neighbouring
 * rows differ and the grid reads like a drawer of files rather than a table.
 */
const TAB_OFFSETS = [0, 0.44, 0.18, 0.72, 0.32];

export function tabOffset(index: number): number {
  const n = TAB_OFFSETS.length;
  return TAB_OFFSETS[((Math.trunc(index) % n) + n) % n];
}

/** The emblem's side on a folder front, in px (reserved even while loading). */
export const FOLDER_EMBLEM_SIZE = 48;
