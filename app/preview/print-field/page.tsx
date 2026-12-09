import type { Metadata } from "next";
import { PrintField } from "./print-field";

// TEMPORARY (design-v2 spike): reads back the homepage scene's field pass (one
// texel per halftone dot) so the light pages' print background can be baked
// from the hero's own shapes. Driven by Playwright through the query string.
// Remove with the rest of app/preview.

export const metadata: Metadata = { title: "Print field | Design preview" };

export default function PrintFieldPage() {
  return <PrintField />;
}
