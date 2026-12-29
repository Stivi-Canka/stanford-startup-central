import { Doto } from "next/font/google";

/**
 * The dot-matrix display face (`ROND 100`), used ONLY for the homepage hero
 * wordmark (DESIGN.md §4). Next.js preloads a font on the pages whose files
 * import it, so only components/home may import this one. (The landing estimate
 * readout is an SVG dot-matrix, not Doto.)
 */
export const doto = Doto({
  subsets: ["latin"],
  variable: "--font-doto",
  axes: ["ROND"],
  display: "swap",
});
