import { DOTO, PLEX_MONO } from "@/lib/fonts";
import { cn } from "@/lib/utils";

// The Archive system (DESIGN.md): navy pressboard folders and panels, a paper
// sheet for records, gold for what's live, on the shared dusky dot background
// (components/archive/background.tsx). Used by the catalogue, the dossiers and
// both dashboards. Contrast (WCAG AA) is noted per pair.

export const AR = {
  /** The background's base tones (night, day). Text on them uses onBg*. */
  bgNight: "#313a4b",
  bgDay: "#3a3640",
  onBg: "#f3ecdc", // 9.9:1 on bgNight
  onBgMuted: "#b8bfcc", // 5.4:1 on bgNight, 5.6:1 on bgDay
  cover: "#1c2438",
  back: "#151b2b",
  inside: "#182033",
  well: "#0e1322",
  stone: "#efe6d2", // 12.4:1 on cover
  body: "#c9c3b6", // 8.8:1 on cover
  meta: "#9aa1b2", // 5.97:1 on cover
  line: "#6b7590", // 3.36:1 on cover (control borders)
  paper: "#e6dcc6",
  paperInk: "#1a1c22", // 12.5:1 on paper
  paperMuted: "#4b4a46", // 6.5:1 on paper
  gold: "#e8c062", // 8.9:1 on cover; paperInk on gold 9.6:1
  ochre: "#8a5a14", // stage fill on paper (decorative; the label carries meaning)
  danger: "#f0958a",
  dangerPaper: "#8c2f1c",
} as const;

export const MONO = PLEX_MONO;
/** The dot-matrix readout face, for the one big heading on a page. */
export const READOUT = cn(DOTO, "font-bold leading-none");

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

/** A pressboard panel (the dashboards' cards, the catalogue's states). */
export const PANEL = "rounded-[4px] bg-[#1c2438] shadow-[inset_0_1px_0_rgb(255_255_255/0.09),0_1px_2px_rgb(0_0_0/0.35)]";
/** The paper sheet. */
export const PAPER = "rounded-[2px] bg-[#e6dcc6] text-[#1a1c22] shadow-[0_1px_0_#d6cab0,0_2px_6px_rgb(0_0_0/0.35)]";

const TOUCH = "[@media(pointer:coarse)]:h-11";
const BTN =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[3px] px-4 text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0";

/** Buttons on dark (pressboard and the background). */
export const BTN_DARK = {
  primary: cn(BTN, TOUCH, "bg-[#efe6d2] text-[#1a1c22] hover:bg-white", FOCUS_DARK),
  secondary: cn(BTN, TOUCH, "border border-[#8a93a8] bg-[#151b2b]/40 text-[#efe6d2] hover:border-[#b8bfcc] hover:bg-white/[0.06]", FOCUS_DARK),
  text: cn(BTN, TOUCH, "px-1 text-[#efe6d2] underline decoration-[#8a93a8] underline-offset-4 hover:decoration-[#e8c062]", FOCUS_DARK),
  danger: cn(BTN, TOUCH, "border border-[#f0958a]/70 text-[#f0958a] hover:bg-[#f0958a]/10", FOCUS_DARK),
} as const;

/** Buttons on the paper sheet. */
export const BTN_PAPER = {
  primary: cn(BTN, TOUCH, "bg-[#1a1c22] text-[#e6dcc6] hover:bg-[#2b2e37]", FOCUS_PAPER),
  secondary: cn(BTN, TOUCH, "border border-[#1a1c22]/60 text-[#1a1c22] hover:border-[#1a1c22] hover:bg-[#1a1c22]/[0.05]", FOCUS_PAPER),
  text: cn(BTN, TOUCH, "px-1 text-[#1a1c22] underline decoration-[#1a1c22]/40 underline-offset-4 hover:decoration-[#1a1c22]", FOCUS_PAPER),
  danger: cn(BTN, TOUCH, "border border-[#8c2f1c]/70 text-[#8c2f1c] hover:bg-[#8c2f1c]/[0.07]", FOCUS_PAPER),
} as const;

/** Small mono meta on pressboard, and on paper. */
export const META_DARK = cn(MONO, "text-xs text-[#9aa1b2]");
export const META_PAPER = cn(MONO, "text-xs text-[#4b4a46]");
/** Small mono meta straight on the background. */
export const META_BG = cn(MONO, "text-xs text-[#b8bfcc]");

/** Field labels, hints and inputs on pressboard. */
export const LABEL_DARK = "text-sm font-medium text-[#efe6d2]";
export const HINT_DARK = cn(MONO, "text-xs text-[#9aa1b2]");
export const INPUT_DARK = cn(
  "h-10 w-full rounded-[3px] border border-[#6b7590] bg-[#0e1322] px-3 text-sm text-[#efe6d2] placeholder:text-[#9aa1b2]",
  "transition-colors hover:border-[#9aa1b2] aria-[invalid=true]:border-[#f0958a]",
  TOUCH,
  FOCUS_DARK,
);
export const TEXTAREA_DARK = cn(
  "min-h-36 w-full resize-y rounded-[3px] border border-[#6b7590] bg-[#0e1322] px-3 py-2.5 text-[15px] leading-7 text-[#efe6d2] placeholder:text-[#9aa1b2]",
  "transition-colors hover:border-[#9aa1b2] aria-[invalid=true]:border-[#f0958a]",
  FOCUS_DARK,
);
