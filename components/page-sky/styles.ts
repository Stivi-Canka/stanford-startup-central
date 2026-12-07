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
