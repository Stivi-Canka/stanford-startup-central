// Shared styling for pages that sit on the hero's sky (auth, /startups, and the
// homepage's sections): one dark, slightly translucent card. The site stays dark
// by day too, since golden hour is a dark scene.

/**
 * A dark, slightly translucent card with soft rounded corners. `sky-avoid`
 * keeps the page sky's flyovers from passing behind it.
 */
export const SKY_CARD =
  "sky-avoid rounded-2xl border border-white/10 bg-[#070a12]/70 text-white shadow-2xl shadow-black/40 backdrop-blur-md";

/** The page wrapper: always dark, so shadcn inputs and buttons match the hero's. */
export const SKY_PAGE = "dark relative isolate min-h-svh bg-[#04060b] text-white [color-scheme:dark]";

/** Mark other content the page sky's flyovers should stay clear of. */
export const SKY_AVOID = "sky-avoid";

/** An underlined text link that turns gold on hover, with a visible focus ring. */
export const SKY_LINK =
  "font-medium text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200";

/** A small uppercase gold label above a section, with a soft dark halo so it stays readable over the golden-hour sky. */
export const SKY_LABEL =
  "text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/80 [text-shadow:0_1px_10px_rgba(4,6,11,0.95),0_0_2px_rgba(4,6,11,0.9)]";
