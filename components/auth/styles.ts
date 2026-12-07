// Shared classes for the auth forms on the dark sky cards.

/** The site's gold focus ring. */
export const AUTH_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/** Brighter borders than the shadcn default, so fields stand out on the dark card. */
export const AUTH_FIELD =
  "h-10 border-white/30 bg-white/[0.03] text-white placeholder:text-zinc-400 focus-visible:ring-amber-200/80";

/** A small underlined link inside a card. */
export const AUTH_LINK =
  "rounded-sm text-sm text-zinc-200 underline decoration-white/40 underline-offset-4 hover:text-white hover:decoration-amber-200 " +
  AUTH_FOCUS;

/** An error line that's announced when it appears; stays in place (visually hidden) when empty. */
export const authErrorClass = (error: string | null) => (error ? "text-sm text-red-300" : "sr-only");
