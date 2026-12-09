import { Newsreader } from "next/font/google";
import { doto, plexMono } from "@/lib/fonts";

export { doto, plexMono };

// TEMPORARY (design-pass preview). The candidate faces for the three
// directions, loaded only by /preview. Geist Sans and Geist Mono come from the
// root layout.
//
// - Doto: a dot-matrix face; ROND 100 makes every element a round dot, the
//   site's halftone. Weight changes the dot size. Readouts at 18px and up.
// - IBM Plex Mono: typed records for the archive.
// - Newsreader: an optical-size serif for the editorial direction.

export const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

export const PREVIEW_FONT_VARS = `${doto.variable} ${plexMono.variable} ${newsreader.variable}`;

export { DOTO, PLEX_MONO } from "@/lib/fonts";
export const NEWSREADER = "[font-family:var(--font-newsreader)]";
