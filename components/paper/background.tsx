"use client";

import { useEffect, useRef, ViewTransition } from "react";
import { layoutFor } from "@/components/skyline/renderer";

// The print (DESIGN.md §4): the homepage's skyline printed once in light grey
// ink across the first screen of every Print page. It scrolls away with the
// page, so nothing you read further down sits on it.
//
// public/print/skyline.png was rendered once from the hero's own field shader
// (components/skyline/shaders.ts, night, no sky details, the About sign off)
// with one texel per 1/320 of a scene unit: R is the ink density (a dot's
// radius over half the pitch, the hero's "lit stone gets more ink" language
// with an empty sky), G is the mosaic's coverage (its tesserae vary in size).
// It covers x -1.6..1.6 (from the church's centre line) and y -0.10..0.47 (up
// from its foot). Here each dot of a 6px grid takes the mean ink area under
// its footprint. On wide screens the print is framed exactly like the hero
// (the same layoutFor scale and origin, in a box the hero's size), so the
// homepage's skyline can turn into it in place (DESIGN.md §10); tall screens
// crop around the church. It fades out going up. A 2D canvas, drawn on load and again when the size
// changes. No animation, no WebGL; without JavaScript it's plain paper.

const SRC = "/print/skyline.png";
const TPU = 320;
const WINDOW = { x0: -1.6, x1: 1.6, y1: 0.47 };
/** CSS px between dot centres (rounded to whole device pixels). */
const PITCH = 6;
/** The site's ink, very light. */
const INK = "rgba(28, 27, 25, 0.075)";
/** Fade by height in the first screen (0 = top): nothing above FADE_TOP, full from FADE_FULL; the paving under the church's foot fades out by the bottom. */
const FADE_TOP = 0.2;
const FADE_FULL = 0.56;
/** Dots smaller than this share of the grid are dropped, as the hero does. */
const MIN_DOT = 0.16;
const MAX_DPR = 3;

type Master = { w: number; h: number; area: Float32Array; mosaic: Float32Array };

let masterPromise: Promise<Master> | null = null;

async function decodePixels(blob: Blob): Promise<{ data: Uint8ClampedArray; w: number; h: number }> {
  let source: CanvasImageSource;
  let w: number;
  let h: number;
  try {
    // Raw bytes: no colour conversion, no premultiplication (the PNG has no alpha or colour chunks).
    const bitmap = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    source = bitmap;
    w = bitmap.width;
    h = bitmap.height;
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    source = img;
    w = img.naturalWidth;
    h = img.naturalHeight;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  ctx.drawImage(source, 0, 0);
  return { data: ctx.getImageData(0, 0, w, h).data, w, h };
}

/** Decode the master once per page load (module state survives client navigations). */
function loadMaster(): Promise<Master> {
  masterPromise ??= fetch(SRC)
    .then((response) => {
      if (!response.ok) throw new Error(`${SRC}: ${response.status}`);
      return response.blob();
    })
    .then(decodePixels)
    .then(({ data, w, h }) => {
      const n = w * h;
      const area = new Float32Array(n);
      const mosaic = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const d = data[i * 4] / 255;
        area[i] = d * d;
        mosaic[i] = data[i * 4 + 1] / 255;
      }
      return { w, h, area, mosaic };
    })
    .catch((error) => {
      masterPromise = null;
      throw error;
    });
  return masterPromise;
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A fixed size per dot for the mosaic's tesserae, 0..1. */
function hash(c: number, j: number) {
  let h = Math.imul(c, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Scene to CSS px for a W x H screen: the church's centre line in the middle,
 * its foot 95.5% down, Hoover's lantern (0.44 units) no higher than 52% down.
 * Narrow screens crop around the church: the facade alone (half-width 0.24)
 * when it fits, else wide enough for all of Hoover (0.43), never in between,
 * which would cut Hoover's shaft.
 */
function view(W: number, H: number) {
  // Wide: the hero's own framing (components/skyline/renderer.ts), the church's foot 78% down.
  if (W / H >= 0.9) {
    const L = layoutFor(W, H);
    return { scale: L.scale, ox: L.origin[0], oy: L.origin[1], foot: L.origin[1] / H };
  }
  const FOOT = 0.955;
  const scaleMax = ((FOOT - 0.52) * H) / 0.44;
  let halfW = W / 2 / scaleMax;
  if (halfW < 0.24) halfW = 0.24;
  else if (halfW > 0.25 && halfW < 0.43) halfW = 0.43;
  halfW = Math.min(halfW, WINDOW.x1);
  return { scale: W / 2 / halfW, ox: W / 2, oy: FOOT * H, foot: FOOT };
}

function draw(canvas: HTMLCanvasElement, M: Master) {
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (!W || !H) return;
  const ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
  const pitch = Math.max(2, Math.round(PITCH * ratio)) / ratio;
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const v = view(W, H);
  const k = TPU / v.scale; // master texels per CSS px
  const cols = Math.ceil(W / pitch);
  const rows = Math.ceil(H / pitch);
  ctx.fillStyle = INK;
  ctx.beginPath();
  for (let j = 0; j < rows; j++) {
    const cy = (j + 0.5) * pitch;
    const t = cy / H;
    const fade = smoothstep(FADE_TOP, FADE_FULL, t) * (1 - smoothstep(v.foot, 1, t));
    if (fade <= 0) continue;
    const v0 = (WINDOW.y1 - (v.oy - j * pitch) / v.scale) * TPU;
    const v1 = v0 + pitch * k;
    if (v1 <= 0 || v0 >= M.h) continue;
    for (let c = 0; c < cols; c++) {
      const u0 = ((c * pitch - v.ox) / v.scale - WINDOW.x0) * TPU;
      const u1 = u0 + pitch * k;
      // The mean ink area (and mosaic coverage) under the dot's square footprint.
      let a = 0;
      let m = 0;
      let weight = 0;
      for (let y = Math.floor(v0); y < Math.ceil(v1); y++) {
        const wy = Math.min(v1, y + 1) - Math.max(v0, y);
        if (wy <= 0) continue;
        for (let x = Math.floor(u0); x < Math.ceil(u1); x++) {
          const wx = Math.min(u1, x + 1) - Math.max(u0, x);
          if (wx <= 0) continue;
          const w = wx * wy;
          weight += w;
          if (x < 0 || x >= M.w || y < 0 || y >= M.h) continue;
          const i = y * M.w + x;
          a += M.area[i] * w;
          m += M.mosaic[i] * w;
        }
      }
      if (!weight || a <= 0) continue;
      a /= weight;
      m /= weight;
      const tessera = 1 + (0.55 + 0.45 * hash(c, j) - 1) * m;
      const d = Math.sqrt(a * fade) * tessera;
      if (d < MIN_DOT) continue;
      const r = 0.5 * pitch * d;
      const cx = (c + 0.5) * pitch;
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

export function PrintBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let master: Master | null = null;
    let drawn = { w: 0, h: 0 };
    let timer: number | undefined;
    let cancelled = false;

    const redraw = () => {
      if (!master) return;
      drawn = { w: canvas.clientWidth, h: canvas.clientHeight };
      draw(canvas, master);
    };

    loadMaster()
      .then((loaded) => {
        if (cancelled) return;
        master = loaded;
        redraw();
      })
      .catch(() => {
        // Plain paper.
      });

    // The height is the large viewport height, so phone toolbars don't trigger redraws.
    const observer = new ResizeObserver(() => {
      if (canvas.clientWidth === drawn.w && canvas.clientHeight === drawn.h) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(redraw, 120);
    });
    observer.observe(canvas);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    // The hero's box (h-svh, at least 560px) and its transition name: the scene prints onto this.
    <ViewTransition name="skyline" share="print-cut" default="none">
      <canvas
        ref={ref}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-svh min-h-[560px] w-full print:hidden"
      />
    </ViewTransition>
  );
}
