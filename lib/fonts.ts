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

/** The faces as CSS variables, set on <html> (app/layout.tsx). */
export const PAPER_FONT_VARS = `${grotesk.variable} ${doto.variable} ${plexMono.variable}`;

