import type { Metadata } from "next";
import { VariantC } from "@/app/preview/_variants/c/variant-c";

// TEMPORARY (design-pass preview): direction C, quiet editorial.

export const metadata: Metadata = {
  title: "C. Editorial (design preview)",
  robots: { index: false, follow: false },
};

export default function PreviewC() {
  return <VariantC />;
}
