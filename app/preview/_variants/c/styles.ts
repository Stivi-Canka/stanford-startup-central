import { NEWSREADER } from "@/app/preview/_shared/fonts";
import { cn } from "@/lib/utils";

// TEMPORARY (design-pass preview). Direction C, quiet editorial: the tokens
// and shared classes. Type does the work: Newsreader for what people read,
// Geist Mono for labels and numbers, Geist Sans only for controls and the nav.
// Space separates; rows of dots are the only ornament. Gold marks the one
// primary action, the current filter, and startups that are raising.

export const C_COLORS = {
  paper: "#070a14",
  stone: "#efe6d2", // headings, 15.9:1 on paper
  body: "#cfc8ba", // prose, about 11:1
  meta: "#9aa1b2", // labels and numbers, 7.6:1
  gold: "#e8c062", // the accent, 11.4:1
  slate: "#8a93a6",
  field: "#6b7590", // field underlines, 4.3:1
  ink: "#0b0d14", // text on gold
  danger: "#f0958a",
} as const;

export const SERIF = NEWSREADER;

/** 2px pale gold outline, offset 2px. */
export const C_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]";

/** The same ring drawn on a wrapper whose (visually hidden) control has keyboard focus. */
export const C_FOCUS_WITHIN =
  "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#fde68a]";

/** 44px on touch screens. */
export const TOUCH = "[@media(pointer:coarse)]:h-11";

/** The page gutters and measure, as on the real marketing pages. */
export const C_PAGE = "mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-14";

/**
 * The editorial grid from lg: a margin column (emblems, dates) and the text
 * column. Below lg, one column.
 */
export const C_GRID = "lg:grid lg:grid-cols-[10.5rem_minmax(0,1fr)] lg:gap-x-10";

const BUTTON = cn(
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[2px] px-5 font-sans text-[15px] font-medium transition-colors duration-150",
  "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  TOUCH,
  C_FOCUS,
);

export const C_BUTTON = {
  /** Gold: the one primary action in a view. */
  primary: cn(BUTTON, "bg-[#e8c062] text-[#0b0d14] hover:bg-[#f0cf7f]"),
  /** A thin stone outline. */
  secondary: cn(BUTTON, "border border-[#efe6d2]/45 text-[#efe6d2] hover:border-[#efe6d2]/80 hover:bg-[#efe6d2]/[0.04]"),
  /** Underlined text, gold underline on hover. */
  text: cn(
    "inline-flex h-10 items-center gap-1.5 rounded-[2px] font-sans text-[15px] text-[#efe6d2] underline decoration-[#6b7590] underline-offset-[6px] transition-colors duration-150 hover:decoration-[#e8c062] [&_svg]:size-4 [&_svg]:shrink-0",
    TOUCH,
    C_FOCUS,
  ),
  danger: cn(BUTTON, "border border-[#f0958a]/60 text-[#f0958a] hover:border-[#f0958a] hover:bg-[#f0958a]/[0.06]"),
} as const;

/** Labels above fields and in definition lists: Geist Mono 12, sentence case. */
export const C_LABEL = "font-mono text-xs text-[#9aa1b2]";

/** An underline-only text field. Add aria-invalid for the error underline. */
export const C_INPUT = cn(
  "block h-10 w-full border-0 border-b border-[#6b7590] bg-transparent px-0 font-sans text-[15px] text-[#efe6d2] placeholder:text-[#9aa1b2]",
  "transition-colors duration-150 hover:border-[#9aa1b2] focus:border-[#e8c062] focus:outline-none",
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fde68a]",
  "aria-[invalid=true]:border-[#f0958a]",
  TOUCH,
);

/** A textarea: a quiet box, since an underline alone doesn't show where a long text goes. */
export const C_TEXTAREA = cn(
  "block min-h-40 w-full resize-y rounded-[2px] border border-[#6b7590] bg-transparent px-3 py-2.5 font-sans text-[15px] leading-relaxed text-[#efe6d2] placeholder:text-[#9aa1b2]",
  "transition-colors duration-150 hover:border-[#9aa1b2] focus:border-[#e8c062] focus:outline-none",
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]",
  "aria-[invalid=true]:border-[#f0958a]",
);

export const C_HINT = "font-mono text-xs leading-relaxed text-[#9aa1b2]";
export const C_ERROR = "font-sans text-sm text-[#f0958a]";

/** A text link in prose. */
export const C_LINK =
  "rounded-[2px] text-[#efe6d2] underline decoration-[#6b7590] underline-offset-[5px] transition-colors duration-150 hover:decoration-[#e8c062] " +
  C_FOCUS;

/** Scrolls to an element, instantly when the visitor prefers reduced motion. */
export function scrollToId(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}
