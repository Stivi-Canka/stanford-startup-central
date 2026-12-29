import { IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";

// The faces (DESIGN.md §4), set as CSS variables:
// - Schibsted Grotesk: primary face across the entire product — masthead titles,
//   startup and event names, headings, body, controls, and tabular numbers.
// - IBM Plex Mono: small labels and metadata ONLY (<= 13px: dates, counts,
//   field labels, status tags, card type labels). Never headings or sentences.
// - Doto, the homepage wordmark's face, is in lib/fonts-home.ts so other pages
//   don't preload it.

export const grotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

/** The faces as CSS variables, set on <html> (app/layout.tsx). */
export const PAPER_FONT_VARS = `${grotesk.variable} ${plexMono.variable}`;

