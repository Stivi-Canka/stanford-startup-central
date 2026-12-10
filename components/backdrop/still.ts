// The backdrop's 2D still, for when WebGL is missing, fails or is lost
// (DESIGN.md §4): the same muted sky and the same gutter palms in the same
// dots, drawn in plain JavaScript on a 2D canvas. The palms exist as GLSL
// (PALM_GLSL in components/skyline/shaders.ts), so this is a faithful port of
// its palm(), and of the bits of SHARED_GLSL it needs, kept line for line so
// the two can be compared; the sky and the dot pass follow ./shaders.ts.
//
// Fast enough to redraw on resize: the sky is sampled once per dot (it's a
// smooth gradient) and four times only near the palms and the sun; each dot
// is stamped from a cached mask for its radius, touching only its own pixels.

import { cappedDpr } from "@/components/skyline/still";
import { palmBox, type PlacedPalm, type Vec4 } from "./layout";
import {
  G_DARK, G_LOW, G_MID, G_RIM, G_SUN, G_TOP, GAIN, GLOW, N_LOW, N_TOP, PALM, PALM_RIM, paperAt, STAR,
  type Mute, type V3,
} from "./palette";

/** What the still shows: the same inputs as one WebGL frame (renderer.ts BackdropFrame), plus its size. */
export type StillFrame = {
  w: number;
  h: number;
  day: number;
  time: number;
  palms: PlacedPalm[];
  lights: Vec4;
  sun: [number, number, number];
  mute: Mute;
};

const TAU = 6.2831853;
const PI = 3.1415927;
const f32 = Math.fround;
const fract = (x: number) => x - Math.floor(x);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const fill = (d: number, aa: number) => clamp(0.5 - d / aa, 0, 1);
// GLSL's mod and sign.
const mod = (x: number, y: number) => x - y * Math.floor(x / y);
const sign = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);

/** SHARED_GLSL's hash12, in float32 as on the GPU, so the stars fall on the same dots. */
export function hash12(x: number, y: number): number {
  const K = f32(0.1031), C = f32(33.33);
  let a = f32(fract(f32(f32(x) * K)));
  let b = f32(fract(f32(f32(y) * K)));
  let c = a;
  const d = f32(f32(f32(a * f32(b + C)) + f32(b * f32(c + C))) + f32(c * f32(a + C)));
  a = f32(a + d);
  b = f32(b + d);
  c = f32(c + d);
  return fract(f32(f32(a + b) * c));
}

/** A palm with everything that doesn't depend on the sample worked out once (PALM_GLSL's palm(), first half). */
type PalmPrep = {
  bx: number; by: number; U: number; alpha: number;   // placement: base (CSS px), CSS px per unit
  ix: number; iy: number; size: number;               // identity (palm units)
  L: number; amp: number; tip: number; lean: number; aa: number;
  crownX: number; crownY: number; reach: number;
  moonX: number; moonY: number; sunX: number; sunY: number;
  lens: Float64Array; ths: Float64Array; droops: Float64Array;
  box: Vec4;
};

const FRONDS = 18;

function preparePalm(p: PlacedPalm, t: number, cell: number, lights: Vec4): PalmPrep {
  const [bx, by, U, alpha] = p.at;
  const [ix, iy, size, ph] = p.id;
  const L = 0.3 * size;
  // Tip travel, peak to peak: about 4 dots on big palms, 3 on small ones; no gusts.
  const amp = (0.5 * mix(3, 4, smoothstep(40, 160, L * U)) * cell) / U;
  const w = TAU / (4 + 2 * fract(ph * 7.31));
  const osc = (Math.sin(t * w + ph) + 0.2 * Math.sin(t * w * 2.03 + ph * 2.3)) / 1.2;
  const tip = amp * osc;
  const lean = 0.3 * tip;
  const crownX = ix + sign(ix) * 0.06 * size + lean, crownY = iy + 0.95 * size;
  const local = (x: number, y: number) => [ix + (x - bx) / U, iy + (by - y) / U];
  const norm = (x: number, y: number) => {
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  const [mx, my] = local(lights[0], lights[1]);
  const [sx, sy] = local(lights[2], lights[3]);
  const [moonX, moonY] = norm(mx - crownX, my - crownY);
  const [sunX, sunY] = norm(sx - crownX, sy - crownY);
  const lens = new Float64Array(FRONDS), ths = new Float64Array(FRONDS), droops = new Float64Array(FRONDS);
  const seed = f32(f32(f32(ix) * 13) + f32(size));
  for (let k = 0; k < FRONDS; k++) {
    const h = hash12(k, seed);
    lens[k] = L * (0.72 + 0.32 * h);
    const th = (k / 18) * TAU + h * 0.3 + 0.012 * Math.sin(t * 1.8 + k * 1.3 + ph);
    ths[k] = th;
    droops[k] = sign(Math.cos(th)) * (0.55 + 0.4 * Math.sin(th)) * 1.15;
  }
  return {
    bx, by, U, alpha, ix, iy, size, L, amp, tip, lean, aa: (0.5 * cell) / U,
    crownX, crownY, reach: L * 1.15 + 2 * amp,
    moonX, moonY, sunX, sunY, lens, ths, droops,
    box: palmBox(p, cell),
  };
}

// Scratch colours, to keep the inner loop free of allocations.
const bark: V3 = [0, 0, 0];
const frond: V3 = [0, 0, 0];

/** PALM_GLSL's palm(), second half: one sample at CSS (x, y), mixed into col by the palm's alpha. */
function shadePalm(P: PalmPrep, x: number, y: number, day: number, col: V3) {
  const px = P.ix + (x - P.bx) / P.U, py = P.iy + (P.by - y) / P.U;
  const baseX = P.ix, baseY = P.iy;
  if (py < baseY || py > P.crownY + P.L + P.amp ||
      px < Math.min(baseX, P.crownX) - P.reach || px > Math.max(baseX, P.crownX) + P.reach) return;
  const r0c = col[0], g0c = col[1], b0c = col[2];

  const ty = clamp((py - baseY) / (P.crownY - baseY), 0, 1);
  const cx = mix(baseX, P.crownX, ty * ty);
  const tw = mix(0.03, 0.02, ty) * P.size;
  const trunk = Math.max(Math.abs(px - cx) - tw, py - P.crownY);
  const barkCover = fill(trunk, P.aa);
  if (barkCover > 0) {
    const side = clamp(((px - cx) / tw) * sign(P.moonX), -1, 1);
    const sideSun = clamp(((px - cx) / tw) * sign(P.sunX), -1, 1);
    const rings = 0.85 + 0.15 * Math.sin((py * 230) / P.size);
    const kn = smoothstep(0.45, 0.95, side) * 0.8;
    const kg = smoothstep(0.7, 0.98, sideSun);
    for (let i = 0; i < 3; i++) {
      const n = mix(PALM[i], PALM_RIM[i] * 0.7, kn) * rings;
      const g = mix(G_DARK[i] * 0.5, G_RIM[i] * 0.5, kg);
      bark[i] = mix(n, g, day);
      col[i] = mix(col[i], bark[i], barkCover);
    }
  }

  let dx = px - P.crownX;
  const dy = py - P.crownY;
  const r0 = Math.hypot(dx, dy);
  if (r0 <= P.L * 1.1 + 2 * P.amp) {
    // The fronds carry the rest of the sway, bending more toward their tips.
    dx -= (P.tip - P.lean) * Math.pow(Math.min(r0 / P.L, 1), 1.5);
    const r = Math.hypot(dx, dy);
    const phi = Math.atan2(dy, dx);
    let best = 1e5, edgeT = 0, nx = 0, ny = 0;
    for (let k = 0; k < FRONDS; k++) {
      const len = P.lens[k];
      const u = r / len;
      if (u > 1) continue;
      const a = P.ths[k] - P.droops[k] * u * u;
      const dA = mod(phi - a + PI, TAU) - PI;
      // A frond at most 0.069 len wide either side can't beat the nearest so
      // far: skip its width (the same result as the shader's full loop, faster).
      if (Math.abs(dA) * r - 0.069 * len >= best) continue;
      let halfW = len * (0.065 * Math.sin(PI * Math.pow(u, 0.7)) + 0.004);
      halfW *= 0.7 + 0.3 * Math.abs(Math.sin(u * 64 + k));
      const dist = Math.abs(dA) * r - halfW;
      if (dist < best) {
        best = dist;
        edgeT = (Math.abs(dA) * r) / Math.max(halfW, 1e-4);
        const s = sign(dA);
        nx = -Math.sin(a) * s;
        ny = Math.cos(a) * s;
      }
    }
    const cover = fill(best, P.aa);
    if (cover > 0) {
      const rim = smoothstep(0.35, 1, edgeT) * Math.max(0, nx * P.moonX + ny * P.moonY);
      const rimSun = 0.9 * smoothstep(0.62, 1, edgeT) * Math.max(0, nx * P.sunX + ny * P.sunY);
      for (let i = 0; i < 3; i++) {
        frond[i] = mix(mix(PALM[i], PALM_RIM[i], rim), mix(G_DARK[i] * 0.45, G_RIM[i], rimSun), day);
        col[i] = mix(col[i], frond[i], cover);
      }
    }
  }
  if (P.alpha < 1) {
    col[0] = mix(r0c, col[0], P.alpha);
    col[1] = mix(g0c, col[1], P.alpha);
    col[2] = mix(b0c, col[2], P.alpha);
  }
}

/** The sky at CSS (x, y): ./shaders.ts sky(). */
function skyAt(x: number, y: number, F: StillFrame, star: V3, aa: number, col: V3) {
  const { w, h, day, mute } = F;
  if (day < 1) {
    const k = smoothstep(0, 1, y / h);
    for (let i = 0; i < 3; i++) col[i] = mix(N_TOP[i], N_LOW[i], k) + star[i];
  } else {
    col[0] = col[1] = col[2] = 0;
  }
  if (day > 0) {
    const t = 1 - y / h;
    const k1 = smoothstep(0, 0.28, t), k2 = smoothstep(0.3, 1, t);
    const [sx, sy, R] = F.sun;
    const toward = Math.exp((-Math.abs(x - sx) / w) * 2.4) * (1 - smoothstep(0, 0.35, t)) * mute.glow;
    const d = Math.hypot(x - sx, y - sy), beyond = Math.max(d - R, 0);
    const glow = mute.glow * (0.6 * Math.exp(-beyond / (R * 1.3)) + 0.2 * Math.exp(-beyond / (R * 6)));
    const disc = fill(d - R, aa);
    const warm: V3 = [1.2, 1.02, 0.78], add: V3 = [0.12, 0.05, 0];
    for (let i = 0; i < 3; i++) {
      let c = mix(G_LOW[i] * 0.85, G_MID[i], k1);
      c = mix(c, G_TOP[i], k2);
      c = mix(c, c * warm[i] + add[i], toward);
      c += GLOW[i] * glow;
      c = mix(c, G_SUN[i], disc);
      col[i] = mix(col[i], c, day);
    }
  }
}

// Dot masks by radius (cell fractions, quantized finely), per dot spacing.
type Stamp = { a: Float32Array; i0: number; i1: number; j0: number; j1: number };
const stamps = new Map<number, Map<number, Stamp>>();
const RADIUS_STEPS = 1024;

function stampFor(cellPx: number, key: number): Stamp {
  let byCell = stamps.get(cellPx);
  if (!byCell) {
    byCell = new Map();
    stamps.set(cellPx, byCell);
  }
  let stamp = byCell.get(key);
  if (stamp) return stamp;
  const r = key / RADIUS_STEPS;
  const aa = 0.75 / cellPx;
  const presence = smoothstep(0.07, 0.11, r);
  const a = new Float32Array(cellPx * cellPx);
  let i0 = cellPx, i1 = 0, j0 = cellPx, j1 = 0;
  for (let j = 0; j < cellPx; j++) {
    const ly = (j + 0.5) / cellPx - 0.5;
    for (let i = 0; i < cellPx; i++) {
      const lx = (i + 0.5) / cellPx - 0.5;
      const v = (1 - smoothstep(r - aa, r + aa, Math.sqrt(lx * lx + ly * ly))) * presence;
      a[j * cellPx + i] = v;
      if (v > 0) {
        i0 = Math.min(i0, i);
        i1 = Math.max(i1, i + 1);
        j0 = Math.min(j0, j);
        j1 = Math.max(j1, j + 1);
      }
    }
  }
  stamp = { a, i0, i1, j0, j1 };
  byCell.set(key, stamp);
  return stamp;
}

/**
 * Draws the still into an RGBA buffer W x H device px (dpr device px per CSS
 * px): the muted sky and palms as halftone dots. Pure, so it can be timed and
 * compared outside the browser.
 */
export function renderStillPixels(out: Uint8ClampedArray, W: number, H: number, dpr: number, F: StillFrame) {
  const cellPx = Math.max(2, Math.round((F.w < 640 ? 4 : 5) * dpr));
  const cell = cellPx / dpr;
  const cols = Math.ceil(W / cellPx), rows = Math.ceil(H / cellPx);
  const { mute, day } = F;
  const bg = paperAt(mute, day).map((v) => v * 255) as V3;
  // The paper everywhere first.
  new Uint32Array(out.buffer, out.byteOffset, W * H).fill(
    (255 << 24) | (Math.round(bg[2]) << 16) | (Math.round(bg[1]) << 8) | Math.round(bg[0]),
  );
  const t = F.time;
  const palms = F.palms.map((p) => preparePalm(p, t, cell, F.lights));
  const aa = 0.5 * cell;
  // Four samples per dot (as the shader) only where edges are: the sun's disc
  // (by day) and the palms. Elsewhere, and under the palms, the sky is a
  // smooth gradient, so one sample at the dot's centre stands for the four.
  const [sunX, sunY, sunR] = F.sun;
  const sunBox: Vec4 = day > 0 ? [sunX - sunR - 2 * cell, sunY - sunR - 2 * cell, sunX + sunR + 2 * cell, sunY + sunR + 2 * cell] : [1, 1, -1, -1];
  const touches = (b: Vec4, x0: number, y0: number, x1: number, y1: number) => x1 >= b[0] && x0 <= b[2] && y1 >= b[1] && y0 <= b[3];
  const star: V3 = [0, 0, 0];
  const col: V3 = [0, 0, 0];
  const sky: V3 = [0, 0, 0];
  const sum: V3 = [0, 0, 0];
  const S7 = f32(7.7), S3 = f32(3.1);
  for (let row = 0; row < rows; row++) {
    const y0 = row * cell, y1 = y0 + cell;
    for (let c = 0; c < cols; c++) {
      const x0 = c * cell, x1 = x0 + cell;
      // The homepage's stars, held still.
      star[0] = star[1] = star[2] = 0;
      if (day < 1 && hash12(c, row) > 0.9945) {
        const s2 = hash12(f32(c + S7), f32(row + S7)), s3 = hash12(f32(c + S3), f32(row + S3));
        const k = (0.3 + 0.6 * s2) * (0.75 + 0.25 * Math.sin(s3 * TAU));
        star[0] = STAR[0] * k;
        star[1] = STAR[1] * k;
        star[2] = STAR[2] * k;
      }
      const nearSun = touches(sunBox, x0, y0, x1, y1);
      let nearPalm = false;
      for (const P of palms) {
        if (touches(P.box, x0, y0, x1, y1)) {
          nearPalm = true;
          break;
        }
      }
      if (nearSun || nearPalm) {
        if (!nearSun) skyAt(x0 + 0.5 * cell, y0 + 0.5 * cell, F, star, aa, sky);
        sum[0] = sum[1] = sum[2] = 0;
        for (let j = 0; j < 2; j++) {
          for (let i = 0; i < 2; i++) {
            const x = x0 + (i + 0.5) * 0.5 * cell, y = y0 + (j + 0.5) * 0.5 * cell;
            if (nearSun) skyAt(x, y, F, star, aa, col);
            else {
              col[0] = sky[0];
              col[1] = sky[1];
              col[2] = sky[2];
            }
            for (const P of palms) {
              if (x < P.box[0] || x > P.box[2] || y < P.box[1] || y > P.box[3]) continue;
              shadePalm(P, x, y, day, col);
            }
            sum[0] += col[0];
            sum[1] += col[1];
            sum[2] += col[2];
          }
        }
        col[0] = sum[0] / 4;
        col[1] = sum[1] / 4;
        col[2] = sum[2] / 4;
      } else {
        skyAt(x0 + 0.5 * cell, y0 + 0.5 * cell, F, star, aa, col);
      }
      // The field texture holds 8 bits a channel.
      let r = Math.round(clamp(col[0], 0, 1) * 255) / 255;
      let g = Math.round(clamp(col[1], 0, 1) * 255) / 255;
      let b = Math.round(clamp(col[2], 0, 1) * 255) / 255;
      // The muted dot pass (shaders.ts BACKDROP_DRAW_FRAG).
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * mute.sat;
      g = lum + (g - lum) * mute.sat;
      b = lum + (b - lum) * mute.sat;
      const tone = (lum + mute.lift) / (1 + mute.knee * lum);
      const radius = 0.5 * Math.sqrt(clamp(tone * GAIN, 0, 1));
      if (radius < 0.07) continue;
      const stamp = stampFor(cellPx, Math.round(radius * RADIUS_STEPS));
      if (stamp.i1 <= stamp.i0) continue;
      const m = Math.max(r, g, b, 0.0001);
      const k = (mix(mute.inkLo, mute.inkHi, Math.sqrt(m)) / m) * 255;
      const ir = r * k, ig = g * k, ib = b * k;
      const px0 = c * cellPx, py0 = row * cellPx;
      const jEnd = Math.min(stamp.j1, H - py0), iEnd = Math.min(stamp.i1, W - px0);
      for (let j = stamp.j0; j < jEnd; j++) {
        let o = ((py0 + j) * W + px0 + stamp.i0) * 4;
        const rowA = j * cellPx;
        for (let i = stamp.i0; i < iEnd; i++, o += 4) {
          const a = stamp.a[rowA + i];
          if (a <= 0) continue;
          out[o] = bg[0] + (ir - bg[0]) * a;
          out[o + 1] = bg[1] + (ig - bg[1]) * a;
          out[o + 2] = bg[2] + (ib - bg[2]) * a;
        }
      }
    }
  }
}

/**
 * Draws stills on a 2D canvas, each the frame's size in CSS px. draw() returns
 * false if it can't. The pixel buffer (4 bytes a device pixel) is kept while
 * the size holds, until release().
 */
export function createStillPainter(canvas: HTMLCanvasElement) {
  let image: ImageData | null = null;
  return {
    draw(frame: StillFrame): boolean {
      const { w, h } = frame;
      if (!w || !h) return false;
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas.getContext("2d");
      } catch {
        return false;
      }
      if (!ctx) return false;
      const dpr = cappedDpr(w, h, Math.min(window.devicePixelRatio || 1, 2));
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      if (!image || image.width !== W || image.height !== H) image = ctx.createImageData(W, H);
      renderStillPixels(image.data, W, H, dpr, frame);
      ctx.putImageData(image, 0, 0);
      return true;
    },
    release() {
      image = null;
    },
  };
}
