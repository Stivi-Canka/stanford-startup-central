import type { Metadata } from "next";
import { VariantB } from "@/app/preview/_variants/b/variant-b";

// TEMPORARY (design-pass preview): direction B, the archive.

export const metadata: Metadata = { title: "B. Archive | Design preview" };

export default function PreviewB() {
  return <VariantB />;
}
