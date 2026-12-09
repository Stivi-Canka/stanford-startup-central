import { Doto, IBM_Plex_Mono } from "next/font/google";

// The Archive faces (DESIGN.md), set as CSS variables on <html>:
// - Doto: a dot-matrix face; ROND 100 makes every element a round dot, the
//   site's halftone. Headline readouts only, 40px and up.
// - IBM Plex Mono: typed records (labels, meta, the Raising label).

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

/** Doto with round dots. Add a weight class to size the dots. */
export const DOTO = "[font-family:var(--font-doto)] [font-variation-settings:'ROND'_100]";
/** IBM Plex Mono. */
export const PLEX_MONO = "[font-family:var(--font-plex-mono)]";
