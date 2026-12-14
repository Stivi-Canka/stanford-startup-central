"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./landing-intro.module.css";

// 5x7 dot-matrix glyphs matching the campus halftone dot language
// (components/skyline/banner.ts), laid out across a 26x7 cell grid for "$2.7T".
const GLYPHS: Record<string, { rows: readonly string[]; accent?: boolean }> = {
  $: {
    accent: true,
    rows: [
      "..#..",
      ".####",
      "#.#..",
      ".###.",
      "..#.#",
      "####.",
      "..#..",
    ],
  },
  "2": {
    rows: [
      ".###.",
      "#...#",
      "....#",
      "..##.",
      ".#...",
      "#....",
      "#####",
    ],
  },
  ".": {
    accent: true,
    rows: [
      "..",
      "..",
      "..",
      "..",
      "..",
      "##",
      "##",
    ],
  },
  "7": {
    rows: [
      "#####",
      "....#",
      "...#.",
      "..#..",
      ".#...",
      ".#...",
      ".#...",
    ],
  },
  T: {
    rows: [
      "#####",
      "..#..",
      "..#..",
      "..#..",
      "..#..",
      "..#..",
      "..#..",
    ],
  },
};

type MatrixDot = {
  col: number;
  row: number;
  lit: boolean;
  accent: boolean;
  delayMs: number;
};

const ROWS = 7;

function buildMatrix(text: string): { cols: number; dots: MatrixDot[] } {
  const dots: MatrixDot[] = [];
  let x = 0;

  for (let i = 0; i < text.length; i++) {
    const glyph = GLYPHS[text[i]];
    if (!glyph) continue;
    const width = glyph.rows[0].length;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < width; c++) {
        const col = x + c;
        const lit = glyph.rows[r][c] === "#";
        dots.push({
          col,
          row: r,
          lit,
          accent: Boolean(glyph.accent),
          delayMs: col * 18 + r * 14,
        });
      }
    }

    x += width;
    if (i < text.length - 1) {
      // Quiet unlit 1-column spacing rail between characters so the matrix reads continuously.
      for (let r = 0; r < ROWS; r++) {
        dots.push({ col: x, row: r, lit: false, accent: false, delayMs: 0 });
      }
      x += 1;
    }
  }

  return { cols: x, dots };
}

const MATRIX = buildMatrix("$2.7T");

/**
 * Compact 26x7 halftone dot-matrix "$2.7T" readout.
 * Illuminates dot-by-dot via IntersectionObserver when scrolled into view;
 * renders immediately lit with zero animation under prefers-reduced-motion.
 */
export function DotReadout({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Start lit for SSR, no-JS, and reduced motion; arm waiting state on mount only when off-screen.
  const [lit, setLit] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      setLit(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96 && rect.bottom >= 0) {
      setLit(true);
      return;
    }

    setLit(false);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLit(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);

    const onMotionChange = () => {
      if (reduced.matches) {
        setLit(true);
        observer.disconnect();
      }
    };
    reduced.addEventListener("change", onMotionChange);

    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-readout-state={lit ? "lit" : "waiting"}
      className={cn("inline-block", className)}
    >
      <span className="sr-only">$2.7T</span>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${MATRIX.cols} ${ROWS}`}
        className="block h-[42px] w-auto sm:h-[46px]"
      >
        {MATRIX.dots.map((dot) =>
          dot.lit ? (
            <circle
              key={`${dot.col}-${dot.row}`}
              cx={dot.col + 0.5}
              cy={dot.row + 0.5}
              r={0.43}
              style={{ transitionDelay: lit ? `${dot.delayMs}ms` : "0ms" }}
              className={cn(
                styles.readoutDot,
                dot.accent ? styles.readoutDotAccent : styles.readoutDotInk,
                lit ? styles.readoutDotLit : styles.readoutDotWaiting,
              )}
            />
          ) : (
            <circle
              key={`${dot.col}-${dot.row}`}
              cx={dot.col + 0.5}
              cy={dot.row + 0.5}
              r={0.21}
              className={styles.readoutDotOff}
            />
          ),
        )}
      </svg>
    </div>
  );
}
