import { Doto, IBM_Plex_Mono, Newsreader } from "next/font/google";

// TEMPORARY (design-pass preview). The candidate faces for the three
// directions, loaded only by /preview. Geist Sans and Geist Mono come from the
// root layout.
//
// - Doto: a dot-matrix face; ROND 100 makes every element a round dot, the
//   site's halftone. Weight changes the dot size. Readouts at 18px and up.
// - IBM Plex Mono: typed records for the archive.
// - Newsreader: an optical-size serif for the editorial direction.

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

export const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

export const PREVIEW_FONT_VARS = `${doto.variable} ${plexMono.variable} ${newsreader.variable}`;

/** Doto with round dots. Add a weight class (font-semibold etc.) to size the dots. */
export const DOTO = "[font-family:var(--font-doto)] [font-variation-settings:'ROND'_100]";
export const PLEX_MONO = "[font-family:var(--font-plex-mono)]";
export const NEWSREADER = "[font-family:var(--font-newsreader)]";
