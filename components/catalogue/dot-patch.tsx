import { cn } from "@/lib/utils";

// A small patch of halftone for empty states (DESIGN.md §1.5): round dots on a
// fixed grid, largest at the centre and fading out, gold where they're biggest,
// like the mosaic catching light. Static SVG, decorative.

const PITCH = 8;
const COLS = 13;
const ROWS = 7;

type Dot = { x: number; y: number; r: number; gold: boolean };

function patchDots(): Dot[] {
  const dots: Dot[] = [];
  const cx = (COLS - 1) / 2;
  const cy = (ROWS - 1) / 2;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      // An ellipse, wider than tall, with a soft edge.
      const d = Math.hypot((col - cx) / (cx + 0.5), (row - cy) / (cy + 0.5));
      const v = 1 - d;
      if (v <= 0.06) continue;
      // Quantised sizes, like a printed halftone.
      const level = v < 0.22 ? 1 : v < 0.42 ? 2 : v < 0.62 ? 3 : 4;
      dots.push({
        x: PITCH / 2 + col * PITCH,
        y: PITCH / 2 + row * PITCH,
        r: [0, 0.9, 1.5, 2.1, 2.7][level],
        gold: level === 4,
      });
    }
  }
  return dots;
}

const DOTS = patchDots();

export function DotPatch({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={COLS * PITCH}
      height={ROWS * PITCH}
      viewBox={`0 0 ${COLS * PITCH} ${ROWS * PITCH}`}
      className={cn("block", className)}
    >
      {DOTS.map((d) => (
        <circle key={`${d.x},${d.y}`} cx={d.x} cy={d.y} r={d.r} fill={d.gold ? "#e8c062" : "#d9c3a0"} opacity={d.gold ? 0.95 : 0.6} />
      ))}
    </svg>
  );
}
