import { buttonClass } from "@/components/paper/button";
import { LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Shared classes for auth cards laid on the muted sky backdrop (DESIGN.md §2.3, §6.2).
// Fields come from components/paper/field.tsx.

/**
 * While a card's request runs, its button sets `aria-disabled` + `aria-busy`
 * (not native `disabled`, which drops keyboard focus to <body>) and the submit
 * handler returns early. Busy stays visually calm (never collapses to a dashed
 * unavailable border) while the label updates in place without width jump.
 */
const BUSY = {
  primary:
    "aria-disabled:cursor-wait aria-disabled:border-transparent aria-disabled:bg-ink aria-disabled:text-paper-board aria-disabled:opacity-75",
  secondary:
    "aria-disabled:cursor-wait aria-disabled:border-solid aria-disabled:border-ink aria-disabled:bg-transparent aria-disabled:text-ink aria-disabled:opacity-75",
} as const;

/** A full-width card button: primary (ink fill) for the main action, secondary otherwise. */
export function authButtonClass(variant: "primary" | "secondary" = "primary", className?: string) {
  return buttonClass({ variant, className: cn("w-full", BUSY[variant], className) });
}

/** An inline link inside a card's copy. */
export const AUTH_LINK = LINK;

/** A link (or link-styled button) on its own line: 44px tall on touch screens. */
export const AUTH_LINK_BLOCK = cn(LINK, TOUCH_LINK, "text-left");

/** A field's hint line or small note: IBM Plex Mono meta. */
export const AUTH_HINT = META;

/** An email address emphasized in card copy. */
// An inline-block moves the address whole to the next line (no break at its
// hyphens), and overflow-wrap splits it only when it's wider than the line.
// Render it with <AuthEmail> (auth-card.tsx), which keeps trailing punctuation on its line.
export const AUTH_EMAIL = "inline-block max-w-full whitespace-normal font-semibold text-ink [overflow-wrap:anywhere]";

/** An error line that announces when shown and collapses cleanly when empty. */
export const authErrorClass = (error: string | null | undefined) => (error ? "text-sm leading-5 text-danger" : "sr-only");

/** A live status line: danger for errors, ok for confirmations, else visually hidden. */
export const authStatusClass = (kind: "error" | "ok" | null | undefined) =>
  kind === "error" ? "text-sm leading-5 text-danger" : kind === "ok" ? "text-sm font-medium leading-5 text-ok" : "sr-only";
