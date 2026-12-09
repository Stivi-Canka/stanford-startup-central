// Print-field spike: captures the hero's field pass for the print framings,
// builds ink-density maps, and renders light print previews.
//
//   node print-field.mjs                          # every capture, density map and preview
//   ONLY=night-desktop-p6 node print-field.mjs    # just these capture keys
//
// Needs the user's `next dev` on localhost:3000 (the /preview/print-field route).
// Playwright isn't a project dependency: point PLAYWRIGHT at an install's index.mjs.
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
import { capture, layers, savePNG, save, GAIN, clamp01, smoothstep } from './print-lib.mjs';

const OUT = process.env.FIELD_OUT ?? 'print-out';
export const TALLEST = 0.44; // scene units: Hoover's lantern, the scene's highest point (renderer.ts)

// ------------------------------------------------------------------ framing
// The print's composition per viewport. The church's centre line is the
// viewport's centre and its foot sits footY down the viewport.
export const FRAMES = {
  // Desktop: scaled so the tallest point (Hoover's lantern) sits tallY down.
  desktop: { W: 1440, H: 900, footY: 0.955, tallY: 0.52 },
  // Phone: a crop of the same composition around the church; halfW is the
  // visible half-width in scene units (the facade is 0.4 wide).
  phone: { W: 390, H: 844, footY: 0.955, halfW: 0.24 },
};
export const FADE = { top: 0.45, full: 0.72 };

export function frameScale(f) {
  return f.halfW ? f.W / 2 / f.halfW : ((f.footY - f.tallY) * f.H) / TALLEST;
}

/**
 * The frame to hand layoutFor() so that its own wide layout has half-width
 * halfW: the big framing palms stand at its edges and the arcades run past
 * them. (Wide branch: scale = min(w, 0.7h/0.45, (0.78h - lane)/0.44).)
 */
export function layoutFrame(halfW, w = 1440) {
  const s = w / (2 * halfW);
  const lane = 70 + 16 * (w < 640 ? 4 : 5);
  const h = Math.max((s * 0.45) / 0.7, (0.44 * s + lane) / 0.78);
  return { lw: w, lh: Math.ceil(h * 1000) / 1000 };
}

/**
 * Query parameters for one capture. Default palms 'noedge': the five behind the
 * arcades and the two in front, without the hero's two big framing palms (their
 * crowns land in the fade and they're cut by the frame). `palmHalfW`: where the
 * framing palms would stand with palms 'all' (default: the desktop frame's edges).
 */
export function captureParams(f, P, day, { palmHalfW, palms = 'noedge', t = 0 } = {}) {
  const scale = frameScale(f);
  const deskHalfW = FRAMES.desktop.W / 2 / frameScale(FRAMES.desktop);
  const { lw, lh } = layoutFrame(palmHalfW ?? deskHalfW);
  return {
    cols: Math.ceil(f.W / P),
    rows: Math.ceil(f.H / P),
    cell: P,
    scale: +scale.toFixed(4),
    ox: f.W / 2,
    oy: +(f.footY * f.H).toFixed(3),
    lw,
    lh,
    day,
    t,
    palms,
    passes: 'all',
  };
}

// ------------------------------------------------------------------ mappings
// Each mapping gives every dot an ink area a (0..1, summed over the layers
// it covers) and keeps the hero's tessera size factor (alpha: 1 except on the
// mosaic). The density is d = sqrt(a) * size: the dot's radius as a share of
// half the pitch, exactly DRAW_FRAG's r / 0.5 for the brightness mapping
// (area follows tone, as in the hero).
export const MAPS = {
  // The hero's own dot: lit stone gets more ink; the sky gradient leaks in.
  brightness: ({ gain = GAIN } = {}) => (L, i) => clamp01(L.lumF[i] * gain),
  // The hero's dot with the sky taken out (premultiplied, so edges stay smooth).
  'bright-nosky': ({ gain = GAIN } = {}) => (L, i) => clamp01(L.lumS[i] * gain),
  // Flat silhouettes: buildings and palms solid, the Dish strong, hills light, sky empty.
  silhouette: ({ hill = 0.16, pave = 0.3, fall = 0.035 } = {}) => (L, i, y) =>
    clamp01(L.bldg[i] + L.palm[i] + 0.8 * L.dish[i] + hill * L.hill[i] + L.ground[i] * paving(y, pave, fall)),
  // Buildings keep the hero's brightness (openings light; stone, lit glass
  // and mosaic dark), palms and the Dish are flat silhouettes, the foothills a
  // light wash, the paving a short strip, the sky empty.
  hybrid: ({ palm = 0.7, dish = 0.7, hill = 0.12, pave = 0.3, fall = 0.035, gain = GAIN } = {}) => (L, i, y) =>
    clamp01(Math.min(L.lumZ[i] * gain, L.bldg[i]) + palm * L.palm[i] + dish * L.dish[i] + hill * L.hill[i] + L.ground[i] * paving(y, pave, fall)),
};
/** Ink on the paving: `pave` at the foot of the buildings, falling off over `fall` scene units. */
function paving(y, pave, fall) {
  return y >= 0 ? pave : pave * Math.exp(y / fall);
}

/** Per-dot area (a), density without the tessera factor (base = sqrt a) and with it (d). */
export function density(cap, L, fn, { tesserae = true } = {}) {
  const n = cap.cols * cap.rows;
  const d = new Float32Array(n), base = new Float32Array(n);
  const { origin, cell, scale } = cap.setup;
  for (let j = 0; j < cap.rows; j++) {
    const y = (origin[1] - (j + 0.5) * cell) / scale; // scene units above the church's foot
    for (let c = 0; c < cap.cols; c++) {
      const i = j * cap.cols + c;
      base[i] = Math.sqrt(clamp01(fn(L, i, y)));
      d[i] = tesserae ? base[i] * L.size[i] : base[i];
    }
  }
  return Object.assign(d, { base });
}

// ------------------------------------------------------------------ preview
export const PAPER = [0xec, 0xea, 0xe5];
export const INK = [27, 26, 23];
/**
 * The print: one dot per field texel on a square grid of pitch P CSS px from
 * the viewport's top left, radius 0.5 * P * d', drawn at dpr. The vertical
 * fade scales each dot's area (d' = d * sqrt(fade)): 0 at fade.top (share of
 * the height from the top), 1 from fade.full down. Dots with d' < 0.14 vanish
 * (DRAW_FRAG's r < 0.07), fading in to 0.22. Ink at `opacity`, never overlapping.
 */
export function renderPrint(d, cols, rows, { W, H, P, opacity, dpr = 1, fade = FADE }) {
  const w = Math.round(W * dpr), h = Math.round(H * dpr);
  const img = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) img.set(PAPER, i * 3);
  for (let j = 0; j < rows; j++) {
    const cy = (j + 0.5) * P;
    const f = smoothstep(fade.top, fade.full, cy / H);
    if (f <= 0) continue;
    for (let c = 0; c < cols; c++) {
      const dd = d[j * cols + c] * Math.sqrt(f);
      const presence = smoothstep(0.14, 0.22, dd);
      if (presence <= 0) continue;
      const cx = (c + 0.5) * P;
      const R = 0.5 * P * dd * dpr, X = cx * dpr, Y = cy * dpr;
      const a0 = opacity * presence;
      const x0 = Math.max(0, Math.floor(X - R - 1)), x1 = Math.min(w - 1, Math.ceil(X + R + 1));
      const y0 = Math.max(0, Math.floor(Y - R - 1)), y1 = Math.min(h - 1, Math.ceil(Y + R + 1));
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const cov = clamp01(R - Math.hypot(px + 0.5 - X, py + 0.5 - Y) + 0.5);
          if (cov <= 0) continue;
          const a = a0 * cov, o = (py * w + px) * 3;
          img[o] = PAPER[0] + (INK[0] - PAPER[0]) * a;
          img[o + 1] = PAPER[1] + (INK[1] - PAPER[1]) * a;
          img[o + 2] = PAPER[2] + (INK[2] - PAPER[2]) * a;
        }
      }
    }
  }
  return { w, h, img };
}

// ------------------------------------------------------------------ outputs
export function saveField(dir, cap) {
  const { cols, rows } = cap;
  const n = cols * rows, F = cap.passes.F;
  const rgb = new Uint8Array(n * 3), alpha = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    rgb[i * 3] = F[i * 4];
    rgb[i * 3 + 1] = F[i * 4 + 1];
    rgb[i * 3 + 2] = F[i * 4 + 2];
    alpha[i] = F[i * 4 + 3];
  }
  savePNG(`${dir}/field-rgb.png`, cols, rows, 3, rgb);
  savePNG(`${dir}/field-alpha.png`, cols, rows, 1, alpha);
  save(`${dir}/field.rgba`, Buffer.from(F));
  const L = layers(cap);
  const m = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    // red buildings, green palms, blue foothills, white the Dish, grey the paving
    m[i * 3] = 255 * clamp01(L.bldg[i] + L.dish[i] + 0.5 * L.ground[i]);
    m[i * 3 + 1] = 255 * clamp01(L.palm[i] + L.dish[i] + 0.5 * L.ground[i]);
    m[i * 3 + 2] = 255 * clamp01(L.hill[i] + L.dish[i] + 0.5 * L.ground[i]);
  }
  savePNG(`${dir}/layers.png`, cols, rows, 3, m);
  const { passes, ...meta } = cap;
  save(`${dir}/meta.json`, JSON.stringify({ ...meta, aspect: +(cols / rows).toFixed(4), passBytes: Object.keys(passes) }, null, 2));
  return L;
}

export function saveDensity(path, d, cols, rows, info) {
  const gray = new Uint8Array(cols * rows), bytes = new Uint8Array(cols * rows);
  for (let i = 0; i < d.length; i++) {
    bytes[i] = Math.round(d[i] * 255);
    gray[i] = 255 - bytes[i];
  }
  savePNG(`${path}.png`, cols, rows, 1, gray);
  save(`${path}.u8`, Buffer.from(bytes));
  save(
    `${path}.json`,
    JSON.stringify({ cols, rows, encoding: 'u8, row-major, top row first; 255 = full density (dot radius 0.5 x pitch)', ...info }, null, 2),
  );
}

// ------------------------------------------------------------------ main
export const DEFAULT_MAPPINGS = {
  brightness: MAPS.brightness(),
  'bright-nosky': MAPS['bright-nosky'](),
  silhouette: MAPS.silhouette(),
  hybrid: MAPS.hybrid(),
};

async function main() {
  const only = process.env.ONLY?.split(',');
  const b = await chromium.launch({ headless: true });
  const page = await b.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
  const index = [];
  for (const day of [0, 1]) {
    for (const target of ['desktop', 'phone']) {
      for (const P of [6, 8]) {
        const key = `${day ? 'day' : 'night'}-${target}-p${P}`;
        if (only && !only.includes(key)) continue;
        const f = FRAMES[target];
        const params = captureParams(f, P, day);
        const cap = await capture(page, params);
        if (cap.checks.matteEqualsField.maxDiff !== 0) throw new Error(`${key}: matte shader differs from the field`);
        const L = saveField(`${OUT}/fields/${key}`, cap);
        for (const [mapping, fn] of Object.entries(DEFAULT_MAPPINGS)) {
          const d = density(cap, L, fn);
          saveDensity(`${OUT}/density/${key}-${mapping}`, d, cap.cols, cap.rows, { mapping, key, params });
          for (const opacity of [0.1, 0.16]) {
            const { w, h, img } = renderPrint(d, cap.cols, cap.rows, { W: f.W, H: f.H, P, opacity });
            savePNG(`${OUT}/previews/${key}-${mapping}-o${Math.round(opacity * 100)}.png`, w, h, 3, img);
          }
        }
        index.push({ key, cols: cap.cols, rows: cap.rows, url: cap.url, ms: cap.ms });
        console.log(key, `${cap.cols}x${cap.rows}`, `${cap.ms}ms`);
      }
    }
  }
  save(`${OUT}/index.json`, JSON.stringify({ frames: FRAMES, fade: FADE, captures: index }, null, 2));
  await b.close();
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
