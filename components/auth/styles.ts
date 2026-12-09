import { buttonClass } from "@/components/paper/button";
import { LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Shared classes for the auth forms: Print components on a paper card laid on
// the Scene (DESIGN.md §6.17). Fields come from components/paper/field.tsx.

/**
 * While a card's request runs, its button gets `aria-disabled` (not
 * `disabled`, which drops keyboard focus to <body>) and the handler returns
 * early. Busy isn't "off" (DESIGN.md §6.2: the label changes, the width
 * doesn't jump), so it keeps its look, a little faded, instead of the
 * dashed disabled one.
 */
const BUSY = {
  primary:
    "aria-disabled:border-transparent aria-disabled:bg-ink aria-disabled:text-paper-board aria-disabled:opacity-70",
  secondary:
    "aria-disabled:border-solid aria-disabled:border-ink aria-disabled:bg-transparent aria-disabled:text-ink aria-disabled:opacity-70",
} as const;

/** A full-width card button: primary (ink fill) for the card's main action, secondary otherwise. */
export function authButtonClass(variant: "primary" | "secondary" = "primary", className?: string) {
  return buttonClass({ variant, className: cn("w-full", BUSY[variant], className) });
}

/** A link inside a card's text. */
export const AUTH_LINK = LINK;

/** A link (or link-styled button) on its own line: 44px tall on touch screens. */
export const AUTH_LINK_BLOCK = cn(LINK, TOUCH_LINK, "text-left");

/** A field's hint line, or a small note: mono meta. */
export const AUTH_HINT = META;

/** An email address quoted in a card's text. */
export const AUTH_EMAIL = "break-all font-semibold text-ink";

/** An error line that's announced when it appears; stays in place (visually hidden) when empty. */
export const authErrorClass = (error: string | null | undefined) => (error ? "text-sm leading-5 text-danger" : "sr-only");

/** A status line: an error in danger, a confirmation in ink, else visually hidden. */
export const authStatusClass = (kind: "error" | "ok" | null | undefined) =>
  kind === "error" ? "text-sm leading-5 text-danger" : kind === "ok" ? "text-sm leading-5 text-ink" : "sr-only";
