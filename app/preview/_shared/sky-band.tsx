"use client";

import { LazyPageSky } from "@/components/page-sky/lazy-page-sky";
import { cn } from "@/lib/utils";

// TEMPORARY (design-pass preview). A slim band of the site's sky (the same
// PageSky as the auth pages: night stars and shooting stars, or golden hour's
// warm horizon and the low sun) across the top of a page, behind the header,
// fading into the page's paper. It ties the catalogue to the homepage scene.
// Decorative. Render it first inside a `relative isolate` wrapper.

export function SkyBand({
  height = 300,
  solid = 0.45,
  className,
}: {
  /** CSS px, including the 64px header it sits behind. */
  height?: number;
  /** Share of the band that stays fully visible before the fade starts. */
  solid?: number;
  className?: string;
}) {
  const mask = `linear-gradient(to bottom, #000 0%, #000 ${solid * 100}%, transparent 100%)`;
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-x-0 top-0 -z-10", className)}
      style={{ height, maskImage: mask, WebkitMaskImage: mask }}
    >
      <LazyPageSky className="absolute inset-0 h-full w-full" />
    </div>
  );
}
