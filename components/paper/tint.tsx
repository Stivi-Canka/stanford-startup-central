"use client";

import { useEffect } from "react";
import { getSkyView, subscribeSkyView } from "@/lib/sky-time";

/**
 * Keeps html[data-sky] (paper's day or night tint, DESIGN.md §3.1) in sync with
 * the sun/moon toggle and Stanford sunrise/sunset. Initial value is set before
 * first paint by PAPER_TINT_SCRIPT (lib/paper-tint.ts). Renders nothing.
 */
export function PaperTint() {
  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.sky = getSkyView();
    };
    apply();
    return subscribeSkyView(apply);
  }, []);
  return null;
}
