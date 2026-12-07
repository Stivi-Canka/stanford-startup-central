// The static fallback frame, for browsers with no WebGL at all (for example
// Chrome with graphics acceleration off, which no longer falls back to
// software WebGL).
//
// The full scenes only exist as WebGL shaders, so this draws a simpler still
// in plain JavaScript on a 2D canvas, in the same halftone dots: the sky (deep
// navy with stars and the moon at night; deep blue to warm amber with the low
// sun in golden hour) and, for the hero, the foothills and the dark ground
// below them. It follows the shaders' colours and the hero's layout, so it reads
// as the same scene without the buildings and palms.

import type { SkyView } from "@/lib/sky-time";

/** Largest backing store we ask for, about 4K (8.3 MP): within Chrome's and Safari's limits at any devicePixelRatio. */
export const MAX_CANVAS_PIXELS = 3840 * 2160;
/** Phones and tablets get much less (2.6 MP): the dots look the same, and the GPU has far less to do. */
export const MAX_TOUCH_PIXELS = 1600 * 1600;
export const MAX_CANVAS_SIDE = 8192;

/** Touch-first devices (phones, tablets) get lighter rendering. */
export const isTouchDevice = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/**
 * The device pixel ratio to render at: at most 2, and lower if needed so the
 * canvas stays well within browser and GPU limits (Android phones are often
 * 2.5x to 3.5x).
 */
export function cappedDpr(cssW: number, cssH: number, dpr: number, maxSide = MAX_CANVAS_SIDE) {
  const w = Math.max(1, cssW), h = Math.max(1, cssH);
  const maxPixels = isTouchDevice() ? MAX_TOUCH_PIXELS : MAX_CANVAS_PIXELS;
  return Math.max(0.25, Math.min(dpr, 2, maxSide / w, maxSide / h, Math.sqrt(maxPixels / (w * h))));
}

export const NIGHT_PAPER: [number, number, number] = [4, 6, 11];   // #04060b
export const DAY_PAPER: [number, number, number] = [5, 6, 12];     // #05060c
const GAIN = 1.7;

type V3 = [number, number, number];
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const scale3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const fill = (d: number, aa: number) => Math.min(1, Math.max(0, 0.5 - d / aa));
const fract = (x: number) => x - Math.floor(x);
/** The shaders' hash12, for star positions. */
function hash12(x: number, y: number) {
  let a = fract(x * 0.1031), b = fract(y * 0.1031), c = fract(x * 0.1031);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
}

// The shaders' colours.
const G_TOP: V3 = [0.03, 0.06, 0.19];
const G_MID: V3 = [0.19, 0.16, 0.3];
const G_LOW: V3 = [0.62, 0.36, 0.15];
const G_SUN: V3 = [1.0, 0.88, 0.62];
const GLOW: V3 = [1.0, 0.66, 0.32];
const STAR: V3 = [0.8, 0.84, 0.95];
const MOON: V3 = [0.98, 0.95, 0.86];

/** What to draw, in CSS px from the top left. */
export type StillScene = {
  view: SkyView;
  /** Golden hour's sun: x, y, radius. */
  sun: V3;
  /** The night's moon (the hero only): x, y, radius. */
  moon?: V3;
  /** The hero's ground: the foot of the church (y), CSS px per scene unit, the foothills' height and the Dish's x in scene units. */
  ground?: { y: number; scale: number; hills: number; dishX: number };
};

function skyAt(x: number, y: number, w: number, h: number, s: StillScene, aa: number, star: V3): V3 {
  const g = s.ground;
  // 0 low down .. 1 at the top. The hero's follows its shader (scene units from the foot of the church).
  const tv = g
    ? Math.min(1, Math.max(0, ((g.y - y) / g.scale - 0.1) / Math.max(g.y / g.scale - 0.1, 0.1)))
    : Math.min(1, Math.max(0, 1 - y / h));
  if (s.view === "night") {
    let col: V3 = g
      ? mix3([0.07, 0.09, 0.17], [0.02, 0.03, 0.07], smoothstep(0, 1, (g.y - y) / g.scale))
      : mix3([0.02, 0.03, 0.07], [0.06, 0.078, 0.15], smoothstep(0, 1, y / h));
    col = add3(col, star);
    if (s.moon) {
      const [mx, my, R] = s.moon;
      const d = Math.hypot(x - mx, y - my), beyond = Math.max(d - R, 0);
      col = add3(col, [0.72, 0.74, 0.74], 0.2 * Math.exp(-beyond / (R * 0.9)) + 0.1 * Math.exp(-beyond / (R * 3.5)));
      col = mix3(col, scale3(MOON, 0.92 * (1 - 0.12 * Math.min(1, d / R) ** 4)), fill(d - R, aa));
    }
    return col;
  }
  let day = g ? mix3(G_LOW, G_MID, smoothstep(0, 0.5, tv)) : mix3(scale3(G_LOW, 0.85), G_MID, smoothstep(0, 0.28, tv));
  day = mix3(day, G_TOP, smoothstep(g ? 0.35 : 0.3, 1, tv));
  const [sx, sy, R] = s.sun;
  const toward = Math.exp((-Math.abs(x - sx) / w) * 2.4) * (1 - smoothstep(0, g ? 0.6 : 0.35, tv));
  day = mix3(day, [day[0] * 1.2 + 0.12, day[1] * 1.02 + 0.05, day[2] * 0.78], toward);
  const d = Math.hypot(x - sx, y - sy), beyond = Math.max(d - R, 0);
  day = add3(day, GLOW, 0.6 * Math.exp(-beyond / (R * 1.3)) + 0.2 * Math.exp(-beyond / (R * 6)));
  return mix3(day, G_SUN, fill(d - R, aa));
}

function sceneAt(x: number, y: number, w: number, h: number, s: StillScene, aa: number, star: V3): V3 {
  const g = s.ground;
  if (!g) return skyAt(x, y, w, h, s, aa, star);
  if (y >= g.y) {
    // The ground: a dark strip that fades into the paper.
    const depth = (y - g.y) / g.scale;
    return s.view === "night" ? scale3([0.09, 0.08, 0.085], Math.exp(-depth * 14)) : scale3([0.07, 0.05, 0.065], Math.exp(-depth * 6));
  }
  // The foothills, gently rolling, a little higher at the Dish (as in the hero's ridge()).
  const u = (x - w / 2) / g.scale;
  const ridge = g.hills + 0.022 * Math.sin(u * 2.6 + 0.9) + 0.012 * Math.sin(u * 6.3 + 2.1) + 0.05 * Math.exp(-(((u - g.dishX) * 3) ** 2));
  const dh = (g.y - y) / g.scale - ridge;   // scene units above the ridge
  const sky = skyAt(x, y, w, h, s, aa, star);
  const crest = smoothstep(-0.008, 0, dh);
  const hill: V3 = s.view === "night"
    ? add3([0.018, 0.024, 0.046], [0.1, 0.11, 0.14], crest)
    : add3(mix3([0.04, 0.035, 0.08], [0.15, 0.09, 0.11], smoothstep(-0.08, 0, dh)), [1.0, 0.62, 0.28], 0.3 * crest * Math.exp((-Math.abs(x - s.sun[0]) / g.scale) * 5));
  return mix3(sky, hill, fill(dh * g.scale, aa));
}

/**
 * Draws the still as halftone dots on a 2D canvas of cssW x cssH CSS px, with
 * the same dot pass as the shaders (DRAW_FRAG). Returns false if it can't.
 */
export function drawStill(canvas: HTMLCanvasElement, scene: StillScene, cssW: number, cssH: number) {
  if (!cssW || !cssH) return false;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    return false;
  }
  if (!ctx) return false;
  const dpr = cappedDpr(cssW, cssH, window.devicePixelRatio || 1);
  const W = Math.max(1, Math.round(cssW * dpr)), H = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  // Dots 5 CSS px apart, 4 on phones, in whole device pixels, as in the live scenes.
  const cellPx = Math.max(2, Math.round((cssW < 640 ? 4 : 5) * dpr));
  const cell = cellPx / dpr;
  const cols = Math.ceil(W / cellPx), rows = Math.ceil(H / cellPx);
  const bg = scene.view === "day" ? DAY_PAPER : NIGHT_PAPER;
  const image = ctx.createImageData(W, H);
  const out = image.data;
  for (let i = 0; i < W * H; i++) {
    out[i * 4] = bg[0];
    out[i * 4 + 1] = bg[1];
    out[i * 4 + 2] = bg[2];
    out[i * 4 + 3] = 255;
  }
  const aa = 0.5 * cell;
  const aaPx = 0.75 / cellPx;
  const g = scene.ground;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // Stars: one dot each, fewer near the moon and low down.
      let star: V3 = [0, 0, 0];
      if (scene.view === "night" && hash12(col, row) > 0.9945) {
        const s2 = hash12(col + 7.7, row + 7.7), s3 = hash12(col + 3.1, row + 3.1);
        const cx = (col + 0.5) * cell, cy = (row + 0.5) * cell;
        const low = g ? smoothstep(0.3, 0.5, (g.y - cy) / g.scale) : 1;
        const near = scene.moon ? smoothstep(scene.moon[2] * 2.5, scene.moon[2] * 7, Math.hypot(cx - scene.moon[0], cy - scene.moon[1])) : 1;
        star = scale3(STAR, (0.3 + 0.6 * s2) * (0.75 + 0.25 * Math.sin(s3 * 6.2831853)) * low * near);
      }
      // Four samples per dot, so edges stay smooth.
      let r = 0, gr = 0, b = 0;
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const c = sceneAt((col + 0.25 + 0.5 * i) * cell, (row + 0.25 + 0.5 * j) * cell, cssW, cssH, scene, aa, star);
          r += c[0];
          gr += c[1];
          b += c[2];
        }
      }
      r = Math.min(1, Math.max(0, r / 4));
      gr = Math.min(1, Math.max(0, gr / 4));
      b = Math.min(1, Math.max(0, b / 4));
      // The dot pass: a dot's area follows its brightness, its ink keeps the hue.
      const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
      const radius = 0.5 * Math.sqrt(Math.min(1, lum * GAIN));
      const presence = smoothstep(0.07, 0.11, radius);
      if (presence <= 0) continue;
      const m = Math.max(r, gr, b, 0.0001);
      const k = ((0.45 + 0.55 * Math.sqrt(m)) / m) * 255;
      const ink = [r * k, gr * k, b * k];
      const x0 = col * cellPx, y0 = row * cellPx;
      for (let py = y0; py < Math.min(H, y0 + cellPx); py++) {
        const ly = (py + 0.5 - y0) / cellPx - 0.5;
        for (let px = x0; px < Math.min(W, x0 + cellPx); px++) {
          const lx = (px + 0.5 - x0) / cellPx - 0.5;
          const a = (1 - smoothstep(radius - aaPx, radius + aaPx, Math.sqrt(lx * lx + ly * ly))) * presence;
          if (a <= 0) continue;
          const o = (py * W + px) * 4;
          out[o] = bg[0] + (ink[0] - bg[0]) * a;
          out[o + 1] = bg[1] + (ink[1] - bg[1]) * a;
          out[o + 2] = bg[2] + (ink[2] - bg[2]) * a;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  return true;
}
