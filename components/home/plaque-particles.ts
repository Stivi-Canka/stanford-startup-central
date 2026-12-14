import { buildBoard, FIGURE_FONT, hash } from "./dot-board";

/** Padding around the year SVG box (CSS px) so scattered embers and halos never clip. */
const PAD_X = 34;
const PAD_Y = 28;
/** Brief pause after a plaque's stagger begins so the card is visible as sparks sweep in. */
const START_OFFSET_MS = 35;
/** Per-dot flight duration along --ease-out before locking into its matrix slot. */
const TRAVEL_MS = 440;
/** Brief post-arrival cool-down from incandescent gold back to exact resting --plaque-year. */
const COOL_MS = 140;
/** Default --plaque-year gold (#e8c062) when CSS custom property isn't resolved. */
const DEFAULT_YEAR_RGB: readonly [number, number, number] = [232, 192, 98];
/** Deep amber-bronze ember hue at launch. */
const EMBER_START_RGB: readonly [number, number, number] = [222, 118, 48];
/** Incandescent pale gold flash right as a particle locks into place. */
const EMBER_PEAK_RGB: readonly [number, number, number] = [255, 242, 202];

const FLIGHT_STEPS = 16;
const COOL_STEPS = 8;
const TWO_PI = Math.PI * 2;
const LUT_SIZE = 128;

type ParticleDot = {
  col: number;
  row: number;
  dx: number;
  dy: number;
  arcX: number;
  arcY: number;
  delay: number;
};

type YearBoard = {
  cols: number;
  rows: number;
  maxDelay: number;
  dots: ParticleDot[];
};

export type YearMeasurement = {
  host: HTMLElement;
  text: string;
  width: number;
  height: number;
};

type ActiveAssembly = {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  board: YearBoard;
  cellX: number;
  cellY: number;
  baseR: number;
  cssW: number;
  cssH: number;
  startTime: number;
  totalDuration: number;
  palette: readonly string[];
};

/** Precomputed lookup table matching CSS `--ease-out: cubic-bezier(0.2, 0.7, 0.2, 1)`. */
const EASE_OUT_LUT = (() => {
  const lut = new Float32Array(LUT_SIZE + 1);
  const x1 = 0.2;
  const y1 = 0.7;
  const x2 = 0.2;
  const y2 = 1.0;

  const sampleX = (s: number) => ((1 - 3 * x2 + 3 * x1) * s + (3 * x2 - 6 * x1)) * s * s + 3 * x1 * s;
  const sampleDX = (s: number) => (3 * (1 - 3 * x2 + 3 * x1) * s + 2 * (3 * x2 - 6 * x1)) * s + 3 * x1;
  const sampleY = (s: number) => ((1 - 3 * y2 + 3 * y1) * s + (3 * y2 - 6 * y1)) * s * s + 3 * y1 * s;

  for (let i = 0; i <= LUT_SIZE; i++) {
    const t = i / LUT_SIZE;
    let s = t;
    for (let k = 0; k < 8; k++) {
      const err = sampleX(s) - t;
      if (Math.abs(err) < 1e-6) break;
      const d = sampleDX(s);
      if (d < 1e-6) break;
      s = Math.min(1, Math.max(0, s - err / d));
    }
    lut[i] = sampleY(s);
  }
  lut[0] = 0;
  lut[LUT_SIZE] = 1;
  return lut;
})();

function easeOut(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const scaled = t * LUT_SIZE;
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  return EASE_OUT_LUT[idx] + (EASE_OUT_LUT[idx + 1] - EASE_OUT_LUT[idx]) * frac;
}

const boardCache = new Map<string, YearBoard>();

function getYearBoard(text: string): YearBoard {
  let cached = boardCache.get(text);
  if (!cached) {
    const raw = buildBoard(text, FIGURE_FONT, 7, {
      spread: [6, 4.5],
      colDelay: 10,
      jitter: 60,
      withOff: false,
    });
    let maxDelay = 0;
    const dots: ParticleDot[] = raw.dots.map((dot) => {
      if (dot.delay > maxDelay) maxDelay = dot.delay;
      const dist = Math.hypot(dot.dx, dot.dy);
      const curve = dist > 0.01 ? (hash(dot.col + 19, dot.row + 11) * 2 - 1) * Math.min(2.2, dist * 0.35) : 0;
      return {
        col: dot.col,
        row: dot.row,
        dx: dot.dx,
        dy: dot.dy,
        arcX: dist > 0.01 ? (-dot.dy / dist) * curve : 0,
        arcY: dist > 0.01 ? (dot.dx / dist) * curve : 0,
        delay: dot.delay,
      };
    });
    cached = { cols: raw.cols, rows: raw.rows, maxDelay, dots };
    boardCache.set(text, cached);
  }
  return cached;
}

function parseHexRgb(hex: string): readonly [number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length === 6) {
    const n = parseInt(clean, 16);
    if (!Number.isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return DEFAULT_YEAR_RGB;
}

function lerpRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r} ${g} ${bl})`;
}

const paletteCache = new Map<string, readonly string[]>();

/** Precomputes zero-GC ember color strings: flight (0..15) + lock-in cool-down (16..24). */
function getPalette(targetHex: string): readonly string[] {
  const key = targetHex.trim().toLowerCase() || "#e8c062";
  let palette = paletteCache.get(key);
  if (!palette) {
    const restRgb = parseHexRgb(key);
    const entries: string[] = [];
    for (let i = 0; i < FLIGHT_STEPS; i++) {
      const t = i / (FLIGHT_STEPS - 1);
      // Warm amber ember -> gold -> incandescent pale gold on approach.
      entries.push(
        t < 0.55
          ? lerpRgb(EMBER_START_RGB, restRgb, t / 0.55)
          : lerpRgb(restRgb, EMBER_PEAK_RGB, (t - 0.55) / 0.45),
      );
    }
    for (let i = 0; i <= COOL_STEPS; i++) {
      entries.push(lerpRgb(EMBER_PEAK_RGB, restRgb, i / COOL_STEPS));
    }
    palette = entries;
    paletteCache.set(key, palette);
  }
  return palette;
}

let cachedGlowSprite: HTMLCanvasElement | null = null;

/** Lazily pre-bakes one tiny radial ember halo sprite so drawImage replaces expensive shadowBlur. */
function getGlowSprite(): HTMLCanvasElement | null {
  if (cachedGlowSprite) return cachedGlowSprite;
  const sprite = document.createElement("canvas");
  sprite.width = 32;
  sprite.height = 32;
  const sctx = sprite.getContext("2d");
  if (!sctx) return null;
  const grad = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255, 244, 210, 0.85)");
  grad.addColorStop(0.28, "rgba(244, 192, 96, 0.46)");
  grad.addColorStop(0.62, "rgba(224, 126, 54, 0.14)");
  grad.addColorStop(1, "rgba(224, 126, 54, 0)");
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 32, 32);
  cachedGlowSprite = sprite;
  return sprite;
}

function teardownAssembly(item: ActiveAssembly) {
  delete item.host.dataset.assembling;
  item.canvas.width = 0;
  item.canvas.height = 0;
  item.canvas.remove();
}

/**
 * Shared 60fps Canvas 2D particle assembly driver for the 20 company plaque years.
 * Runs a single `requestAnimationFrame` loop ONLY while at least one plaque year is
 * actively assembling, then stops immediately and hands off cleanly to each plaque's
 * static `<DotFigure>` SVG with zero idle frames and zero SVG per-circle animation.
 */
export function createPlaqueParticleEngine(canvasClassName: string) {
  const active = new Set<ActiveAssembly>();
  let rafId = 0;

  const drawAssembly = (item: ActiveAssembly, now: number, sprite: HTMLCanvasElement | null): boolean => {
    const localNow = now - item.startTime;
    if (localNow >= item.totalDuration) {
      teardownAssembly(item);
      return true;
    }

    const { ctx, board, cellX, cellY, baseR, cssW, cssH, palette } = item;
    if (localNow <= 0) return false;
    ctx.clearRect(0, 0, cssW, cssH);

    const restColor = palette[palette.length - 1];
    const dots = board.dots;

    // Pass 1: warm radial ember halos for dots actively flying or cooling into place.
    if (sprite) {
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        const elapsed = localNow - dot.delay;
        if (elapsed <= 0 || elapsed >= TRAVEL_MS + COOL_MS) continue;

        const targetX = PAD_X + (dot.col + 0.5) * cellX;
        const targetY = PAD_Y + (dot.row + 0.5) * cellY;
        let x = targetX;
        let y = targetY;
        let haloAlpha = 0;
        let haloR = baseR * 3.6;

        if (elapsed < TRAVEL_MS) {
          const u = elapsed / TRAVEL_MS;
          const e = easeOut(u);
          const inv = 1 - e;
          const arc = 4 * e * inv;
          x = targetX + (dot.dx * inv + dot.arcX * arc) * cellX;
          y = targetY + (dot.dy * inv + dot.arcY * arc) * cellY;
          const alpha = u < 0.32 ? u / 0.32 : 1;
          haloAlpha = alpha * (0.26 + 0.5 * e * e);
          haloR = baseR * (2.5 + 1.5 * e);
        } else {
          const s = (elapsed - TRAVEL_MS) / COOL_MS;
          const cool = 1 - s;
          haloAlpha = 0.76 * cool * cool;
          haloR = baseR * (4.0 - 1.2 * s);
        }

        if (haloAlpha > 0.02) {
          ctx.globalAlpha = haloAlpha;
          ctx.drawImage(sprite, x - haloR, y - haloR, haloR * 2, haloR * 2);
        }
      }
    }

    // Pass 2: batch already-settled dots in one path, then draw active flying/cooling dots.
    let hasSettled = false;
    ctx.fillStyle = restColor;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      if (localNow - dot.delay < TRAVEL_MS + COOL_MS) continue;
      const targetX = PAD_X + (dot.col + 0.5) * cellX;
      const targetY = PAD_Y + (dot.row + 0.5) * cellY;
      ctx.moveTo(targetX + baseR, targetY);
      ctx.arc(targetX, targetY, baseR, 0, TWO_PI);
      hasSettled = true;
    }
    if (hasSettled) ctx.fill();

    let lastFill = restColor;
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      const elapsed = localNow - dot.delay;
      if (elapsed <= 0 || elapsed >= TRAVEL_MS + COOL_MS) continue;

      const targetX = PAD_X + (dot.col + 0.5) * cellX;
      const targetY = PAD_Y + (dot.row + 0.5) * cellY;
      let x = targetX;
      let y = targetY;
      let r = baseR;
      let alpha = 1;
      let fill = restColor;

      if (elapsed < TRAVEL_MS) {
        const u = elapsed / TRAVEL_MS;
        const e = easeOut(u);
        const inv = 1 - e;
        const arc = 4 * e * inv;
        x = targetX + (dot.dx * inv + dot.arcX * arc) * cellX;
        y = targetY + (dot.dy * inv + dot.arcY * arc) * cellY;
        alpha = u < 0.32 ? u / 0.32 : 1;
        r = baseR * (0.36 + 0.72 * e);
        const colorIdx = Math.min(FLIGHT_STEPS - 1, Math.floor(e * FLIGHT_STEPS));
        fill = palette[colorIdx];
      } else {
        const s = (elapsed - TRAVEL_MS) / COOL_MS;
        r = baseR * (1.08 - 0.08 * s);
        const colorIdx = FLIGHT_STEPS + Math.min(COOL_STEPS, Math.round(s * COOL_STEPS));
        fill = palette[colorIdx];
      }

      if (fill !== lastFill) {
        ctx.fillStyle = fill;
        lastFill = fill;
      }
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TWO_PI);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    return false;
  };

  const tick = (now: number) => {
    rafId = 0;
    const sprite = getGlowSprite();
    for (const item of active) {
      if (drawAssembly(item, now, sprite)) {
        active.delete(item);
      }
    }
    if (active.size > 0) {
      rafId = requestAnimationFrame(tick);
    }
  };

  return {
    /** Pure DOM read (no writes): measures a plaque's year SVG box before reveal mutations. */
    measure(slot: HTMLElement): YearMeasurement | null {
      const host = slot.querySelector<HTMLElement>("[data-plaque-year]");
      if (!host) return null;
      const text = host.dataset.plaqueYear;
      if (!text) return null;
      const svg = host.querySelector("svg");
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      const board = getYearBoard(text);
      const height = rect.height > 0 ? rect.height : 22;
      const width = rect.width > 0 ? rect.width : (height * board.cols) / board.rows;
      return { host, text, width, height };
    },

    /** Starts canvas particle assembly for a measured plaque year and kicks the shared rAF loop. */
    start(measurement: YearMeasurement, staggerMs: number, colorHex: string) {
      const { host, text, width, height } = measurement;
      if (width <= 0 || height <= 0 || host.dataset.assembling === "true") return;

      const board = getYearBoard(text);
      const cssW = width + PAD_X * 2;
      const cssH = height + PAD_Y * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.className = canvasClassName;
      canvas.style.left = `${-PAD_X}px`;
      canvas.style.top = `${-PAD_Y}px`;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.max(1, Math.ceil(cssW * dpr));
      canvas.height = Math.max(1, Math.ceil(cssH * dpr));

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Exact CSS-pixel scaling avoids subpixel drift from Math.ceil on backing dimensions.
      ctx.setTransform(canvas.width / cssW, 0, 0, canvas.height / cssH, 0, 0);

      host.dataset.assembling = "true";
      host.appendChild(canvas);

      const cellX = width / board.cols;
      const cellY = height / board.rows;
      const baseR = 0.42 * Math.min(cellX, cellY);
      const startTime = performance.now() + staggerMs + START_OFFSET_MS;
      const totalDuration = board.maxDelay + TRAVEL_MS + COOL_MS;

      active.add({
        host,
        canvas,
        ctx,
        board,
        cellX,
        cellY,
        baseR,
        cssW,
        cssH,
        startTime,
        totalDuration,
        palette: getPalette(colorHex),
      });

      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    },

    /** Immediately stops rAF, tears down all active canvases, and restores every static SVG. */
    flushAll() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      for (const item of active) {
        teardownAssembly(item);
      }
      active.clear();
    },
  };
}
