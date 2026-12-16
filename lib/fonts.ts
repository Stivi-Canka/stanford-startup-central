import { Doto, IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";

// The faces (DESIGN.md §4), set as CSS variables:
// - Schibsted Grotesk: primary face across the entire product — masthead titles,
//   startup and event names, headings, body, controls, and tabular numbers.
// - IBM Plex Mono: small labels and metadata ONLY (<= 13px: dates, counts,
//   field labels, status tags, card type labels). Never headings or sentences.
// - Doto: dot-matrix display face (`ROND 100`), used ONLY for the homepage hero
//   wordmark and the single landing-page $2.7T readout (plain Schibsted on phones).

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
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

/** The faces as CSS variables, set on <html> (app/layout.tsx). */
export const PAPER_FONT_VARS = `${grotesk.variable} ${doto.variable} ${plexMono.variable}`;

