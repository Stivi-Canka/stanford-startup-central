"use client";

import { useLayoutEffect } from "react";

// Browser Back and Forward skip view transitions (Next.js handles them through
// popstate, and React doesn't animate those), so the page would just swap. The
// sky never cuts anyway (the backdrop lives in the root layout); this adds the
// foreground's arrival by plain CSS (DESIGN.md §10): coming back to the
// homepage its scene and text rise in, leaving it the sheet rises in.
// html[data-arrive] is set for a moment, and app/globals.css animates
// .home-scene, .home-copy and .sheet-frame while it's there. Not on the first
// page load (the scene fades in on its own), not during a view transition
// (that animates already), not with reduced motion.

declare global {
  interface Window {
    /** Set once the first page has mounted (PaperTint), so later mounts are client navigations. */
    __sfcBooted?: boolean;
  }
}

const ARRIVE_MS = 700;
let clearTimer = 0;

function inViewTransition() {
  try {
    return document.documentElement.matches(":active-view-transition");
  } catch {
    return true; // can't tell: leave it to the view transition, if there is one
  }
}

function arrive(where: "home" | "sheet") {
  if (!window.__sfcBooted || inViewTransition()) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  root.dataset.arrive = where;
  window.clearTimeout(clearTimer);
  clearTimer = window.setTimeout(() => {
    if (root.dataset.arrive === where) delete root.dataset.arrive;
  }, ARRIVE_MS);
}

/** On the homepage: marks the homepage's arrival and departure for history navigations. Renders nothing. */
export function HomeArrival() {
  // A layout effect, so the mark is in place before the new page paints.
  useLayoutEffect(() => {
    arrive("home");
    return () => arrive("sheet");
  }, []);
  return null;
}
