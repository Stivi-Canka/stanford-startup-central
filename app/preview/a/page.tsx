import type { Metadata } from "next";
import { VariantA } from "@/app/preview/_variants/a/variant-a";

// TEMPORARY (design-pass preview): direction A, Observatory.

export const metadata: Metadata = { title: "A. Observatory (preview)" };

export default function PreviewA() {
  return <VariantA />;
}
