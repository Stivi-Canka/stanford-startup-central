import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { buildBoard, FIGURE_FONT, type Board } from "./dot-board";
import styles from "./landing.module.css";

const cache = new Map<string, Board>();

function figureBoard(text: string, withOff: boolean): Board {
  const key = `${text}|${withOff}`;
  let board = cache.get(key);
  if (!board) {
    // Smaller boards travel less and sweep faster than the $5T+ readout.
    board = buildBoard(text, FIGURE_FONT, 7, { spread: [5, 4], colDelay: 14, jitter: 80, withOff });
    cache.set(key, board);
  }
  return board;
}

/**
 * A figure drawn on a 5x7 dot-matrix board (plaque years, "20__", the Founders
 * Club numbers). When `animate` is true, its dots use the same fly-in-and-settle
 * technique as the $5T+ readout when an ancestor transitions from
 * `data-state="waiting"` to `data-state="lit"`. Compact plaque years leave
 * `animate` false so the SVG stays static at rest (SSR, reduced motion, no-JS,
 * settled) while LandingReveal overlays a short-lived DPR-scaled canvas
 * particle assembly on reveal, avoiding per-circle SVG animation storms.
 * Decorative: give the figure's text to assistive tech next to it.
 */
export function DotFigure({
  text,
  grid = false,
  cursor = false,
  animate = false,
  className,
}: {
  text: string;
  /** Show the board's unlit dots too. */
  grid?: boolean;
  /** A two-dot-wide cursor after the text (it blinks inside `BlinkWhenVisible`). */
  cursor?: boolean;
  /** Animate individual dots flying in on scroll reveal (use for focal boards only). */
  animate?: boolean;
  className?: string;
}) {
  const board = figureBoard(text, grid);
  const cols = cursor ? board.cols + 3 : board.cols;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${cols} ${board.rows}`}
      className={cn("block overflow-visible", className)}
    >
      {board.dots.map((dot) =>
        dot.lit ? (
          <circle
            key={`${dot.col}-${dot.row}`}
            cx={dot.col + 0.5}
            cy={dot.row + 0.5}
            r={0.42}
            style={
              animate
                ? ({ "--dx": `${dot.dx}px`, "--dy": `${dot.dy}px`, "--d": `${dot.delay}ms` } as CSSProperties)
                : undefined
            }
            className={cn(styles.figDot, animate && styles.figDotAnim, dot.accent && styles.figAccent)}
          />
        ) : (
          <circle
            key={`${dot.col}-${dot.row}`}
            cx={dot.col + 0.5}
            cy={dot.row + 0.5}
            r={0.16}
            className={cn(styles.figOff, animate && styles.figOffAnim)}
          />
        ),
      )}
      {cursor && (
        <g className={cn(styles.cursorDots, animate && styles.figOffAnim)}>
          {Array.from({ length: board.rows * 2 }, (_, i) => (
            <circle key={i} cx={board.cols + 1.5 + (i % 2)} cy={Math.floor(i / 2) + 0.5} r={0.42} />
          ))}
        </g>
      )}
    </svg>
  );
}
