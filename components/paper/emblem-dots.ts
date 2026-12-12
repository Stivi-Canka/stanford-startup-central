// The emblem's dots (DESIGN.md §6.11): an 11 x 11 mirror-symmetric halftone
// drawn deterministically from a startup's id, so every startup gets its own
// mark and it never changes. Two campus shapes (an arch, a ring like the Dish,
// a diamond, courses of stone, a soft centre) blended with seeded weights;
// quantised dot sizes like a printed halftone; the strongest dots are accents
// (gold). Shared by the mark (components/paper/mark.tsx).

const GRID = 11;          // dots per side (odd, so there's a centre column)
const CELL = 10;          // SVG units per dot

/** FNV-1a: a 32-bit hash of a string. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded random generator, returning 0..1. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Dot = { x: number; y: number; r: number; accent: boolean };

/** The emblem's dots for an id, in a 110-unit square. */
export function emblemDots(id: string): { dots: Dot[] } {
  const rand = random(hash(id));
  rand(); // (once the palette; kept so every emblem stays the same)
  // Two shapes blended with seeded weights, echoing the campus: an arch, a
  // ring (the Dish), a diamond, and horizontal courses of stone.
  const shapes = [
    (x: number, y: number) => 1 - Math.min(1, Math.abs(Math.hypot(x, Math.max(0, y + 0.1)) - 0.62) * 3.2) * (y < -0.1 ? 0.3 : 1), // arch
    (x: number, y: number) => 1 - Math.min(1, Math.abs(Math.hypot(x, y) - 0.55) * 3), // ring
    (x: number, y: number) => 1 - Math.min(1, Math.abs(Math.abs(x) + Math.abs(y) - 0.7) * 3), // diamond
    (_x: number, y: number) => 0.5 + 0.5 * Math.cos(y * Math.PI * 2.5), // courses
    (x: number, y: number) => 1 - Math.min(1, Math.hypot(x, y) * 1.25), // a soft centre
  ];
  const first = Math.floor(rand() * shapes.length);
  const second = (first + 1 + Math.floor(rand() * (shapes.length - 1))) % shapes.length;
  const mix = 0.35 + rand() * 0.3;
  const jitter = 0.25 + rand() * 0.25;
  const accentAbove = 0.62 + rand() * 0.18;

  const half = Math.ceil(GRID / 2);
  const noise: number[][] = Array.from({ length: GRID }, () => Array.from({ length: half }, () => rand()));
  const dots: Dot[] = [];
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < half; col++) {
      // -1..1, centred, y up
      const x = (col - (GRID - 1) / 2) / ((GRID - 1) / 2);
      const y = ((GRID - 1) / 2 - row) / ((GRID - 1) / 2);
      const field = shapes[first](x, y) * (1 - mix) + shapes[second](x, y) * mix;
      const edge = 1 - Math.max(0, Math.hypot(x, y) - 0.95) * 2.5;  // fade toward the corners
      const v = Math.max(0, Math.min(1, (field + (noise[row][col] - 0.5) * jitter) * edge));
      // Quantised sizes, like a printed halftone.
      const level = v < 0.18 ? 0 : v < 0.38 ? 1 : v < 0.58 ? 2 : v < 0.78 ? 3 : 4;
      if (level === 0) continue;
      const r = [0, 1.4, 2.3, 3.2, 4.1][level];
      const accent = v >= accentAbove;
      const cx = col * CELL + CELL / 2;
      const cy = row * CELL + CELL / 2;
      dots.push({ x: cx, y: cy, r, accent });
      const mirror = (GRID - 1 - col) * CELL + CELL / 2;
      if (mirror !== cx) dots.push({ x: mirror, y: cy, r, accent });
    }
  }
  return { dots };
}
