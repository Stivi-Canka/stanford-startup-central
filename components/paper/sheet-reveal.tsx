"use client";

import { useEffect, useLayoutEffect, useState } from "react";

// Going back to the homepage from a Print page (DESIGN.md §10): the sheet of
// paper slides down and reveals the scene again, in 380ms. Browser Back skips
// React's view transitions, so instead of one, the homepage itself starts
// covered by a paper sheet and slides it away. It plays only on a client
// navigation from a Print page (EditionMark records the last edition), never
// on a full page load, and not with reduced motion or without the View
// Transitions API (then the change is instant, as forward).

type Edition = "paper" | "scene";
declare global {
  interface Window {
    __sfcEdition?: Edition;
  }
}

/** Records which edition the visitor is on, so the homepage knows where they came from. Renders nothing. */
export function EditionMark({ edition }: { edition: Edition }) {
  useEffect(() => {
    window.__sfcEdition = edition;
  }, [edition]);
  return null;
}

export function SheetReveal() {
  const [show, setShow] = useState(false);

  // Before the first paint, so the scene never flashes before the sheet.
  useLayoutEffect(() => {
    const fromPaper = window.__sfcEdition === "paper";
    window.__sfcEdition = "scene";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const supported = typeof document.startViewTransition === "function";
    if (fromPaper && !reduced && supported) setShow(true);
  }, []);

  useEffect(() => {
    if (!show) return;
    const timer = window.setTimeout(() => setShow(false), 420);
    return () => window.clearTimeout(timer);
  }, [show]);

  if (!show) return null;
  return <div aria-hidden="true" className="sheet-reveal pointer-events-none fixed inset-0 z-20 bg-paper" />;
}
