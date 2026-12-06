// Shared night styling for pages that sit on the night sky (auth, /startups,
// and the homepage's sections): one dark, slightly translucent card.

/** A dark, slightly translucent card with soft rounded corners. */
export const NIGHT_CARD =
  "rounded-2xl border border-white/10 bg-[#070a12]/70 text-white shadow-2xl shadow-black/40 backdrop-blur-md";

/** The page wrapper: always dark, so shadcn inputs and buttons match the hero's. */
export const NIGHT_PAGE = "dark relative isolate min-h-svh bg-[#04060b] text-white [color-scheme:dark]";
