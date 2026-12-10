"use client";

import { useEffect } from "react";
import { getSkyView, subscribeSkyView } from "@/lib/sky-time";

/**
 * Keeps html[data-sky] (the paper's day or night tint) in step with the sun/moon
 * switch and with sunrise and sunset. The first value is set before paint by
 * PAPER_TINT_SCRIPT (lib/paper-tint.ts). Renders nothing.
 */
export function PaperTint() {
  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.sky = getSkyView();
    };
    apply();
    // From now on, pages mount through client navigations (components/home/arrival.tsx).
    window.__sfcBooted = true;
    return subscribeSkyView(apply);
  }, []);
  return null;
}
