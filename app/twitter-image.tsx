import { OG_IMAGE_ALT, OG_IMAGE_SIZE } from "@/lib/seo";
import OpenGraphImage from "./opengraph-image";

// The same picture as the Open Graph image (app/opengraph-image.tsx), served as
// twitter:image for the summary_large_image card set in the root layout.

export const alt = OG_IMAGE_ALT;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function TwitterImage() {
  return OpenGraphImage();
}
