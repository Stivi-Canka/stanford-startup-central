import { OG_IMAGE_SIZE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import OpenGraphImage from "./opengraph-image";

// The same picture as the startup's Open Graph image (./opengraph-image.tsx),
// served as twitter:image for the summary_large_image card set in the root layout.

export const alt = `A startup's folder on ${SITE_NAME}: its name, pitch and stage.`;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function TwitterImage({ params }: { params: Promise<{ slug: string }> }) {
  return OpenGraphImage({ params });
}
