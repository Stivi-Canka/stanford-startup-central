import { PLEX_MONO } from "@/app/preview/_shared/fonts";
import { cn } from "@/lib/utils";

// TEMPORARY (design-pass preview, direction B: archive). The tokens: navy
// pressboard folders, a paper sheet inside, stone label strips and a gold
// Raising stamp, on the night ink. Contrast (WCAG AA) is noted per pair.

export const B = {
  ink: "#04060b",
  cover: "#1c2438",
  back: "#151b2b",
  inside: "#182033",
  stone: "#efe6d2", // 12.4:1 on cover
  body: "#c9c3b6", // 8.8:1 on cover
  meta: "#9aa1b2", // 5.97:1 on cover
  field: "#6b7590", // 3.36:1 on cover, 4.4:1 on ink
  paper: "#e6dcc6",
  paperShade: "#d6cab0",
  paperInk: "#1a1c22", // 12.5:1 on paper
  paperMuted: "#4b4a46", // 6.5:1 on paper
  gold: "#e8c062", // 8.9:1 on cover
  ochre: "#7a4a10", // 5.5:1 on paper
  danger: "#f0958a",
  dangerPaper: "#8c2f1c",
} as const;

export const MONO = PLEX_MONO;

/** Focus on dark surfaces: 2px pale gold, offset 2px. */
export const FOCUS_DARK =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]";
/** Focus on paper: 2px ink, offset 2px. */
export const FOCUS_PAPER =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a1c22]";

/** Pressboard: a faint speckle of fibres, the halftone language at a 3px pitch. */
export const PRESSBOARD: React.CSSProperties = {
  backgroundImage: "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.035) 0.6px, transparent 1px)",
  backgroundSize: "3px 3px",
};

/** Paper: ruled lines every 28px, very faint, like a records sheet. */
export const RULED: React.CSSProperties = {
  backgroundImage: "linear-gradient(to bottom, transparent 27px, rgb(26 28 34 / 0.09) 27px, rgb(26 28 34 / 0.09) 28px)",
  backgroundSize: "100% 28px",
};

const TOUCH = "[@media(pointer:coarse)]:h-11";
const BTN =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[3px] px-4 text-sm font-medium transition-colors duration-150 disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

/** Buttons on dark (pressboard and the page). */
export const BTN_DARK = {
  primary: cn(BTN, TOUCH, "bg-[#efe6d2] text-[#1a1c22] hover:bg-white", FOCUS_DARK),
  secondary: cn(BTN, TOUCH, "border border-[#6b7590] text-[#efe6d2] hover:border-[#9aa1b2] hover:bg-white/[0.04]", FOCUS_DARK),
  text: cn(
    BTN,
    TOUCH,
    "px-1 text-[#efe6d2] underline decoration-[#6b7590] underline-offset-4 hover:decoration-[#e8c062]",
    FOCUS_DARK,
  ),
  danger: cn(BTN, TOUCH, "border border-[#f0958a]/70 text-[#f0958a] hover:bg-[#f0958a]/10", FOCUS_DARK),
} as const;

/** Buttons on the paper sheet. */
export const BTN_PAPER = {
  primary: cn(BTN, TOUCH, "bg-[#1a1c22] text-[#e6dcc6] hover:bg-[#2b2e37]", FOCUS_PAPER),
  secondary: cn(BTN, TOUCH, "border border-[#1a1c22]/60 text-[#1a1c22] hover:border-[#1a1c22] hover:bg-[#1a1c22]/[0.05]", FOCUS_PAPER),
  text: cn(
    BTN,
    TOUCH,
    "px-1 text-[#1a1c22] underline decoration-[#1a1c22]/40 underline-offset-4 hover:decoration-[#1a1c22]",
    FOCUS_PAPER,
  ),
  danger: cn(BTN, TOUCH, "border border-[#8c2f1c]/70 text-[#8c2f1c] hover:bg-[#8c2f1c]/[0.07]", FOCUS_PAPER),
} as const;

/** Small inline text actions (Edit, Delete) on paper: 32px, 44px on touch. */
export const PAPER_SMALL_ACTION = cn(
  "inline-flex h-8 items-center rounded-[2px] px-1 text-[13px] underline underline-offset-4 [@media(pointer:coarse)]:h-11",
  MONO,
  FOCUS_PAPER,
);

/** Field labels, hints and errors. */
export const LABEL_DARK = "text-sm font-medium text-[#efe6d2]";
export const LABEL_PAPER = "text-sm font-medium text-[#1a1c22]";
export const HINT_DARK = cn(MONO, "text-xs text-[#9aa1b2]");
export const HINT_PAPER = cn(MONO, "text-xs text-[#4b4a46]");

/** Inputs on pressboard: a darker well with a 3:1 border. */
export const INPUT_DARK = cn(
  "h-10 w-full rounded-[3px] border border-[#6b7590] bg-[#0e1322] px-3 text-sm text-[#efe6d2] placeholder:text-[#9aa1b2]",
  "transition-colors hover:border-[#9aa1b2] aria-[invalid=true]:border-[#f0958a]",
  TOUCH,
  FOCUS_DARK,
);
/** Inputs on paper: typed on a line. */
export const INPUT_PAPER = cn(
  "h-10 w-full rounded-none border-0 border-b border-[#4b4a46] bg-transparent px-0.5 text-[15px] text-[#1a1c22] placeholder:text-[#4b4a46]",
  "transition-colors hover:border-[#1a1c22] aria-[invalid=true]:border-[#8c2f1c]",
  TOUCH,
  FOCUS_PAPER,
);
export const TEXTAREA_PAPER = cn(
  "min-h-36 w-full resize-y rounded-[2px] border border-[#4b4a46] bg-[#ece4d2] px-3 py-2.5 text-[15px] leading-7 text-[#1a1c22] placeholder:text-[#4b4a46]",
  "transition-colors hover:border-[#1a1c22] aria-[invalid=true]:border-[#8c2f1c]",
  FOCUS_PAPER,
);

/** A native select with the chevron drawn in, on dark. */
export const SELECT_DARK = cn(
  "h-10 appearance-none rounded-[3px] border border-[#6b7590] bg-[#0e1322] bg-no-repeat pl-3 pr-9 text-sm text-[#efe6d2]",
  "transition-colors hover:border-[#9aa1b2]",
  TOUCH,
  FOCUS_DARK,
);

/** The chevron for selects, as a background image (stone on dark). */
export const CHEVRON_STONE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none' stroke='%23c9c3b6' stroke-width='1.5'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5'/%3E%3C/svg%3E\")",
  backgroundPosition: "right 0.75rem center",
};

/**
 * The tab offsets along a folder's top, by grid position (as in the live
 * catalogue): five offsets that don't line up with two or three columns.
 */
const TAB_OFFSETS = [0, 0.44, 0.18, 0.72, 0.32];
export const tabOffset = (index: number) => TAB_OFFSETS[((index % 5) + 5) % 5];

/** A small, deterministic tilt for the sheet inside a folder, in degrees (±0.3 to 0.7). */
const TILTS = [-0.5, 0.35, -0.3, 0.65, -0.7, 0.45];
export const sheetTilt = (index: number) => TILTS[((index % TILTS.length) + TILTS.length) % TILTS.length];
