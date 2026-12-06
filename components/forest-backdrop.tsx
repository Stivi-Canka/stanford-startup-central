"use client";

import { useEffect, useRef, useState } from "react";

// How far the forest zooms in, and how much it fades, by the bottom of the page.
const MAX_ZOOM = 0.12;
const MAX_FADE = 0.85;

/**
 * Full-screen "Redwood Forest Light" by ASCII Magic (ascii-magic-art, MIT),
 * drawn in the halftone "dots" look. Purely decorative.
 *
 * The art is bundled from the npm package and loaded only in the browser.
 * Scrolling slowly zooms and fades it. With prefers-reduced-motion, the
 * player holds a single frame and the scroll zoom is off, but the fade stays.
 */
export function ForestBackdrop() {
  const preRef = useRef<HTMLPreElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const pre = preRef.current;
    const stage = stageRef.current;
    if (!pre || !stage) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    let cancelled = false;
    let frame = 0;
    let fitArt = () => {};

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const room = document.documentElement.scrollHeight - window.innerHeight;
        const p = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0;
        const zoom = motion.matches ? 1 : 1 + MAX_ZOOM * p;
        stage.style.transform = `scale(${zoom})`;
        stage.style.opacity = String(1 - MAX_FADE * p);
      });
    };
    const onResize = () => {
      fitArt();
      onScroll();
    };

    (async () => {
      const [{ play }, { CELL_W, cellAspect }, piece] = await Promise.all([
        import("ascii-magic-art/runtime/player.js"),
        import("ascii-magic-art/runtime/canvas.js"),
        import("ascii-magic-art/pieces/redwood-forest-light.js"),
      ]);
      if (cancelled) return;

      // The player sizes its canvas from the <pre>'s font size, so choose the
      // font size that makes the art cover the viewport, like background-size: cover.
      const cellW = CELL_W;
      const cellH = CELL_W * cellAspect(piece.meta);
      fitArt = () => {
        const px = Math.max(
          window.innerWidth / (piece.meta.cols * cellW),
          window.innerHeight / (piece.meta.rows * cellH),
        );
        pre.style.fontSize = `${px}px`;
      };
      fitArt();

      stop = play(pre, piece, { look: { look: "dots" } });
      setReady(true);
    })();

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    motion.addEventListener("change", onScroll);

    return () => {
      cancelled = true;
      stop?.();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      motion.removeEventListener("change", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-black"
    >
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
      >
        {/*
          The player hides the <pre> and draws on a canvas it inserts right
          after it. Center that canvas and let it overflow the viewport (the
          player caps it at max-width: 100% inline, hence the !important).
        */}
        <div
          ref={stageRef}
          className="absolute inset-0 will-change-transform [&>canvas]:absolute [&>canvas]:left-1/2 [&>canvas]:top-1/2 [&>canvas]:!max-w-none [&>canvas]:-translate-x-1/2 [&>canvas]:-translate-y-1/2"
        >
          <pre ref={preRef} className="text-zinc-200" />
        </div>
      </div>
      {/* Scrims: keep the nav and heading readable over the bright forest. */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black via-black/70 to-transparent" />
    </div>
  );
}
