import Image from "next/image";
import { logoUrl } from "@/lib/logos";
import { cn } from "@/lib/utils";

// A startup's mark: its uploaded logo, or a generated emblem. The emblem is a
// small halftone, a grid of round dots that is mirror-symmetric, drawn
// deterministically from the startup's id in the site's sandstone, gold and
// slate (DESIGN.md §1.5), so every startup gets its own mark in the site's
// visual language and it never changes. Pure SVG: no canvas, no client JS.

const GRID = 11;          // dots per side (odd, so there's a centre column)
const CELL = 10;          // SVG units per dot
const VIEW = GRID * CELL;

const PALETTES = [
  { ground: "#0f1116", main: "#d9c3a0", accent: "#e8c062" }, // sandstone with gold
  { ground: "#0d1018", main: "#8a93a6", accent: "#e8c062" }, // slate with gold
  { ground: "#120f0b", main: "#e8c062", accent: "#efe6d2" }, // gold with stone
  { ground: "#0e1015", main: "#d9c3a0", accent: "#8a93a6" }, // sandstone with slate
  { ground: "#0c0e14", main: "#8a93a6", accent: "#d9c3a0" }, // slate with sandstone
] as const;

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

/** The emblem's dots for an id. Exported for the OG image and tests. */
export function emblemDots(id: string): { dots: Dot[]; palette: (typeof PALETTES)[number] } {
  const rand = random(hash(id));
  const palette = PALETTES[Math.floor(rand() * PALETTES.length)];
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
  return { dots, palette };
}

export type StartupEmblemProps = {
  /** The startup's id: the seed of its generated emblem. */
  id: string;
  /** Used for the logo's alt text. */
  name: string;
  /** Storage path of the uploaded logo (startups.logo_path), if any. */
  logoPath?: string | null;
  /** Side length in CSS px. */
  size?: number;
  /** Load the logo eagerly (above the fold). */
  priority?: boolean;
  className?: string;
};

/**
 * The startup's logo in a square frame (over a blurred copy of itself), or its generated halftone emblem on a
 * dark tile. Square, `size` px. The emblem is decorative (aria-hidden): always
 * show the name next to it. A logo has alt text "<name> logo".
 */
export function StartupEmblem({ id, name, logoPath, size = 48, priority, className }: StartupEmblemProps) {
  const url = logoUrl(logoPath);
  const radius = size >= 96 ? "rounded-lg" : "rounded-md";
  if (url) {
    // A fixed square frame: a soft, blurred, enlarged copy of the logo fills
    // it, and the logo itself sits on top, contained with padding, so any
    // shape or background of logo looks settled.
    return (
      <span
        className={cn("relative inline-block shrink-0 overflow-hidden bg-[#151b2b] ring-1 ring-inset ring-white/10", radius, className)}
        style={{ width: size, height: size }}
      >
        <Image
          src={url}
          alt=""
          aria-hidden="true"
          fill
          sizes={`${size}px`}
          priority={priority}
          className="scale-[1.6] object-cover opacity-70 blur-xl saturate-[1.15]"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-[#0e1322]/25" />
        <Image
          src={url}
          alt={`${name} logo`}
          fill
          sizes={`${size}px`}
          priority={priority}
          className="object-contain p-[16%] drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]"
        />
      </span>
    );
  }

  const { dots, palette } = emblemDots(id);
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-block shrink-0 overflow-hidden ring-1 ring-inset ring-white/10", radius, className)}
      style={{ width: size, height: size, backgroundColor: palette.ground }}
    >
      <svg viewBox={`-6 -6 ${VIEW + 12} ${VIEW + 12}`} width={size} height={size} className="block" focusable="false">
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.accent ? palette.accent : palette.main} opacity={d.accent ? 1 : 0.86} />
        ))}
      </svg>
    </span>
  );
}
