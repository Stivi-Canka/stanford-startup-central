"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import styles from "./landing.module.css";

// Dot-matrix glyphs in the campus halftone language (components/skyline/banner.ts).
// Digits are 7 dots tall on rows 1-7 of a 9-row board; the dollar sign's bar
// runs the full 9 rows, above and below the S, so it can't be read as anything else.
const GLYPHS: Record<string, { rows: readonly string[]; accent?: boolean }> = {
  $: {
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
  "2": { rows: [".....", ".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####", "....."] },
  ".": { accent: true, rows: ["..", "..", "..", "..", "..", "..", "##", "##", ".."] },
  "7": { rows: [".....", "#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#...", "....."] },
  T: { rows: [".....", "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "....."] },
};

const ROWS = 9;

type Dot = { col: number; row: number; lit: boolean; accent: boolean; dx: number; dy: number; delay: number };

/** A small deterministic hash in [0, 1), so the server and the browser scatter dots identically. */
function hash(a: number, b: number) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function buildBoard(text: string): { cols: number; dots: Dot[] } {
  const dots: Dot[] = [];
  let x = 0;
  [...text].forEach((char, i) => {
    const glyph = GLYPHS[char];
    if (!glyph) return;
    const width = glyph.rows[0].length;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < width; c++) {
        const col = x + c;
        const lit = glyph.rows[r][c] === "#";
        dots.push({
          col,
          row: r,
          lit,
          accent: lit && Boolean(glyph.accent),
          // Where a lit dot starts before it settles: up to 8 columns and 5 rows away.
          dx: Math.round((hash(col, r) * 2 - 1) * 8 * 10) / 10,
          dy: Math.round((hash(r, col) * 2 - 1) * 5 * 10) / 10,
          // A left-to-right sweep with a little jitter, about a second end to end.
          delay: Math.round(col * 26 + hash(col + 7, r + 3) * 140),
        });
      }
    }
    x += width;
    if (i < text.length - 1) {
      for (let r = 0; r < ROWS; r++) dots.push({ col: x, row: r, lit: false, accent: false, dx: 0, dy: 0, delay: 0 });
      x += 1;
    }
  });
  return { cols: x, dots };
}

const BOARD = buildBoard("$2.7T");

/**
 * The full-screen "$2.7T" readout. Its dots fly in and settle once, the first
 * time a third of it is on screen. It renders settled on the server, so it is
 * complete without JavaScript, under reduced motion, and when the page loads
 * with it already in view; the waiting pose is armed only while it is off screen.
 */
export function DotReadout({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;

    // Set on the element directly: React never re-renders the board for it.
    el.dataset.state = "waiting";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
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
