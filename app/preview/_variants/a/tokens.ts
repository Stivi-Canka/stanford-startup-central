import { DOTO } from "@/app/preview/_shared/fonts";
import { cn } from "@/lib/utils";

// TEMPORARY (design-pass preview). Direction A, Observatory: the tokens.
//
// Contrast (WCAG): on the console #0a0e1a, stone #efe6d2 15.5:1, body #c9c3b6
// 11:1, meta #9aa1b2 7.4:1, gold #e8c062 11.1:1; field border #6b7590 4.2:1
// (3:1 needed). On the page #04060b, meta 7.8:1, field border 4.4:1.

export const A = {
  page: "#04060b",
  console: "#0a0e1a",
  well: "#070a12",
  raised: "#111829",
  line: "#1e2640",
  lineStrong: "#2a3350",
  stone: "#efe6d2",
  body: "#c9c3b6",
  meta: "#9aa1b2",
  slate: "#8a93a6",
  sand: "#d9c3a0",
  gold: "#e8c062",
  field: "#6b7590",
  danger: "#f0958a",
} as const;

export const A_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]";

/** Readouts: Doto with round dots. 18px and up only. */
export const A_READOUT = cn(DOTO, "font-bold tabular-nums leading-none");

/** Small mono labels and meta. */
export const A_LABEL = "font-mono text-xs text-[#9aa1b2]";

/** The console: a dark instrument panel with 1px lines. Radius 4px on panels, 3px on controls. */
export const A_PANEL = "rounded-[4px] border border-[#1e2640] bg-[#0a0e1a]";

const TOUCH = "[@media(pointer:coarse)]:h-11";

const BUTTON =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[3px] px-4 text-sm font-medium transition-colors duration-[120ms] aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export const A_BUTTON = {
  /** Gold: the one main action in a view. */
  primary: cn(BUTTON, TOUCH, "bg-[#e8c062] text-[#16130b] hover:bg-[#f0cd7a]", A_FOCUS),
  secondary: cn(BUTTON, TOUCH, "border border-[#6b7590] text-[#efe6d2] hover:border-[#9aa1b2] hover:bg-[#111829]", A_FOCUS),
  ghost: cn(BUTTON, TOUCH, "px-3 text-[#c9c3b6] hover:bg-[#111829] hover:text-[#efe6d2]", A_FOCUS),
  danger: cn(BUTTON, TOUCH, "border border-[#f0958a]/70 text-[#f0958a] hover:bg-[#f0958a]/10", A_FOCUS),
} as const;

/** Text inputs: a dark well with a 1px field border. Add aria-invalid for the error border. */
export const A_INPUT = cn(
  "w-full rounded-[3px] border border-[#6b7590] bg-[#070a12] px-3 text-sm text-[#efe6d2] placeholder:text-[#9aa1b2]",
  "transition-colors duration-[120ms] hover:border-[#9aa1b2] aria-[invalid=true]:border-[#f0958a]",
  A_FOCUS,
);
export const A_INPUT_LINE = cn(A_INPUT, "h-10", TOUCH);

export const A_FIELD_LABEL = "text-sm font-medium text-[#efe6d2]";
export const A_HINT = "font-mono text-xs text-[#9aa1b2]";
export const A_ERROR = "text-sm text-[#f0958a]";

export const A_LINK = cn(
  "rounded-sm text-[#efe6d2] underline decoration-[#6b7590] underline-offset-4 transition-colors hover:decoration-[#e8c062]",
  A_FOCUS,
);
