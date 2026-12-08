// Shared classes for the auth forms on the dark sky cards (DESIGN.md §1).

/** The site's gold focus ring: 2px, offset 2px. */
export const AUTH_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/** 40px controls, 44px on touch screens. */
const TOUCH_HEIGHT = "h-10 [@media(pointer:coarse)]:h-11";

/**
 * Brighter borders than the shadcn default, so fields stand out on the dark
 * card: white/40 is about 3.5:1 against the field and the card, night or golden
 * hour (WCAG 1.4.11 needs 3:1). Use on the shadcn <Input>; add `aria-invalid`
 * for the error border.
 */
export const AUTH_FIELD =
  `${TOUCH_HEIGHT} border-white/40 bg-white/[0.03] text-base text-white placeholder:text-zinc-400 sm:text-sm ` +
  "focus-visible:ring-0 focus-visible:border-amber-200/70 aria-[invalid=true]:border-red-300/80 " +
  AUTH_FOCUS;

/**
 * The card's main action: white on dark, full width. While its request runs,
 * set `aria-disabled` (not `disabled`, which drops keyboard focus to <body>)
 * and return early from the handler; it then looks and acts like disabled.
 */
export const AUTH_BUTTON = `${TOUCH_HEIGHT} w-full aria-disabled:pointer-events-none aria-disabled:opacity-50 ${AUTH_FOCUS}`;

/** A field's hint line under the input. */
export const AUTH_HINT = "text-xs leading-relaxed text-zinc-400";

/** A small underlined link inside a card. */
export const AUTH_LINK =
  "rounded-sm text-sm text-zinc-200 underline decoration-white/40 underline-offset-4 hover:text-white hover:decoration-amber-200 " +
  AUTH_FOCUS;

/** AUTH_LINK on its own line (not inside a sentence): 44px tall on touch screens. */
export const AUTH_LINK_BLOCK =
  `${AUTH_LINK} [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center`;

/** An error line that's announced when it appears; stays in place (visually hidden) when empty. */
export const authErrorClass = (error: string | null | undefined) => (error ? "text-sm text-red-300" : "sr-only");
