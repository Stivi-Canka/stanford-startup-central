"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { buildBoard, type Font } from "./dot-board";
import styles from "./landing.module.css";

// Dot-matrix glyphs in the campus halftone language (components/skyline/banner.ts).
// Digits and letters are 7 dots tall on rows 1-7 of a 9-row board; the dollar
// sign's bar runs the full 9 rows, above and below the S, so it can't be read
// as anything else. "$" and "+" light in accent gold; "5" and "T" in warm white.
const GLYPHS: Font = {
  $: {
    accent: true,
    rows: [
      "...#...",
      ".#####.",
      "#..#..#",
      "#..#...",
      ".#####.",
      "...#..#",
      "#..#..#",
      ".#####.",
      "...#...",
    ],
  },
  "5": { rows: [".....", "#####", "#....", "####.", "....#", "....#", "#...#", ".###.", "....."] },
  T: { rows: [".....", "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "....."] },
  "+": {
    accent: true,
    rows: [".....", ".....", "..#..", "..#..", "#####", "..#..", "..#..", ".....", "....."],
  },
};

const ROWS = 9;

const BOARD = buildBoard("$5T+", GLYPHS, ROWS);

/**
 * The monumental "$5T+" readout. Its dots fly in and settle once, the first
 * time a third of it is on screen. It renders settled on the server, so it is
 * complete without JavaScript, under reduced motion, and when the page loads
 * with it already in view; the waiting pose is armed only while it is off screen.
 */
export function DotReadout({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Once it has been seen settled, it stays settled (the effect can run again
  // when Next restores this page from a hidden Activity).
  const settled = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || settled.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0 && el.dataset.state !== "waiting") {
      settled.current = true;
      return;
    }

    // Set on the element directly: React never re-renders the board for it.
    el.dataset.state = "waiting";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        settled.current = true;
        el.dataset.state = "lit";
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} data-state="lit" className={cn(styles.readout, className)}>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${BOARD.cols} ${ROWS}`}
        className="block h-auto w-full"
      >
        {BOARD.dots.map((dot) =>
          dot.lit ? (
            <circle
              key={`${dot.col}-${dot.row}`}
              cx={dot.col + 0.5}
              cy={dot.row + 0.5}
              r={0.4}
              style={{ "--dx": `${dot.dx}px`, "--dy": `${dot.dy}px`, "--d": `${dot.delay}ms` } as React.CSSProperties}
              className={cn(styles.readoutDot, dot.accent && styles.readoutAccent)}
            />
          ) : (
            <circle key={`${dot.col}-${dot.row}`} cx={dot.col + 0.5} cy={dot.row + 0.5} r={0.16} className={styles.readoutOff} />
          ),
        )}
      </svg>
    </div>
  );
}
