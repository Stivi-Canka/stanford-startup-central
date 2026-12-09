import { Doto, IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";

// The faces (DESIGN.md §3), set as CSS variables:
// - Schibsted Grotesk: text. A sturdy news grotesk for headings, names, body
//   and buttons; weight does the hierarchy.
// - IBM Plex Mono: typed records (labels, numbers, dates, the Raising label).
// - Doto: a dot-matrix face; ROND 100 makes every element a round dot, the
//   site's halftone. The catalogue's "Startups" readout only.

export const grotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

export const doto = Doto({
  subsets: ["latin"],
  variable: "--font-doto",
  axes: ["ROND"],
  display: "swap",
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const ARCHIVE_FONT_VARS = `${doto.variable} ${plexMono.variable}`;

/** The Print's faces as the roles font-sans and font-mono (set on a wrapper until the root switches). */
export const PAPER_FONT_VARS = `${grotesk.variable} ${doto.variable} ${plexMono.variable}`;
export const PAPER_FONT_ROLES = "[--font-sans:var(--font-grotesk)] [--font-mono:var(--font-plex-mono)] font-sans";

/** Doto with round dots. Add a weight class to size the dots. */
export const DOTO = "[font-family:var(--font-doto)] [font-variation-settings:'ROND'_100]";
/** IBM Plex Mono. */
export const PLEX_MONO = "[font-family:var(--font-plex-mono)]";
