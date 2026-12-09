// Helpers for the print-field spike: PNG encoding (no packages), field capture
// through the temporary /preview/print-field route, and the density mappings.
import zlib from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const BASE = process.env.BASE ?? 'http://localhost:3000/preview/print-field';

// ---------------------------------------------------------------- PNG
// Minimal PNG: IHDR, IDAT, IEND only (no gAMA/iCCP/sRGB), so browsers decode
// the bytes as they are.
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}
/** channels: 1 gray, 3 RGB, 4 RGBA. data: Uint8Array of w*h*channels. */
export function encodePNG(w, h, channels, data) {
  const colorType = { 1: 0, 2: 4, 3: 2, 4: 6 }[channels];
  const stride = w * channels;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
export function save(path, buf) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buf);
}
export const savePNG = (path, w, h, ch, data) => save(path, encodePNG(w, h, ch, data));

// ---------------------------------------------------------------- capture
export async function capture(page, params) {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const url = `${BASE}?${qs}`;
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__printField && window.__printField.state !== 'running', null, { timeout: 120000 });
  const r = await page.evaluate(() => window.__printField);
  if (r.state !== 'ready') throw new Error(`${url}: ${r.error}`);
  const passes = {};
  for (const [k, b64] of Object.entries(r.passes)) passes[k] = new Uint8Array(Buffer.from(b64, 'base64'));
  return { url, ...r, passes };
}

// ---------------------------------------------------------------- field maths
export const GAIN = 1.7;
export const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Per-dot layers from the passes (all 0..1). Needs passes=all. */
export function layers(cap) {
  const { F, S, P, Z, Y, A, B } = cap.passes;
  const k = Number(cap.passInfo.k);
  const n = cap.cols * cap.rows;
  const out = {
    n,
    lumF: new Float32Array(n), // the hero's colour, luma
    size: new Float32Array(n), // alpha: the dot-size factor (mosaic tesserae)
    lumS: new Float32Array(n), // everything but the sky (premultiplied)
    lumZ: new Float32Array(n), // the buildings only (premultiplied)
    lumPalm: new Float32Array(n), // the palms only (premultiplied), F - P
    sky: new Float32Array(n),
    palm: new Float32Array(n),
    hill: new Float32Array(n),
    dish: new Float32Array(n),
    ground: new Float32Array(n),
    bldg: new Float32Array(n),
    mos: new Float32Array(n), // the mosaic's visible coverage (part of bldg)
  };
  const kk = 255 * k;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    out.lumF[i] = lum(F[o], F[o + 1], F[o + 2]) / 255;
    out.size[i] = F[o + 3] / 255;
    out.lumS[i] = lum(S[o], S[o + 1], S[o + 2]) / 255;
    out.lumZ[i] = lum(Z[o], Z[o + 1], Z[o + 2]) / 255;
    out.lumPalm[i] = Math.max(0, lum(F[o] - P[o], F[o + 1] - P[o + 1], F[o + 2] - P[o + 2]) / 255);
    const sky = clamp01((A[o] - Z[o]) / kk);
    const palm = clamp01((A[o + 1] - Z[o + 1]) / kk);
    const hill = clamp01((A[o + 2] - Z[o + 2]) / kk);
    const dish = clamp01((B[o] - Y[o]) / kk);
    const ground = clamp01((B[o + 1] - Y[o + 1]) / kk);
    out.mos[i] = clamp01((B[o + 2] - Y[o + 2]) / kk);
    out.sky[i] = sky;
    out.palm[i] = palm;
    out.hill[i] = hill;
    out.dish[i] = dish;
    out.ground[i] = ground;
    out.bldg[i] = clamp01(1 - sky - palm - hill - dish - ground);
  }
  return out;
}

// ---------------------------------------------------------------- contact sheets
/** items: [{ png: Buffer, label }]. Draws them scaled by `scale` in a grid, labels below, via a browser canvas. */
export async function sheet(page, items, { cols = 2, scale = 0.5, out, bg = '#d6d3cc' }) {
  const urls = items.map((it) => 'data:image/png;base64,' + it.png.toString('base64'));
  const labels = items.map((it) => it.label);
  await page.setContent('<html><body></body></html>');
  const data = await page.evaluate(async ([urls, labels, cols, scale, bg]) => {
    const load = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; });
    const imgs = await Promise.all(urls.map(load));
    const cw = Math.max(...imgs.map((i) => i.width)) * scale, ch = Math.max(...imgs.map((i) => i.height)) * scale;
    const gap = 8, lab = 22;
    const rows = Math.ceil(imgs.length / cols);
    const c = document.createElement('canvas');
    c.width = Math.ceil(cols * (cw + gap) + gap);
    c.height = Math.ceil(rows * (ch + lab + gap) + gap);
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    imgs.forEach((im, k) => {
      const X = gap + (k % cols) * (cw + gap), Y = gap + Math.floor(k / cols) * (ch + lab + gap);
      x.drawImage(im, X, Y, im.width * scale, im.height * scale);
      x.fillStyle = '#222'; x.font = '14px monospace'; x.fillText(labels[k], X + 2, Y + ch + 16);
    });
    return c.toDataURL('image/png');
  }, [urls, labels, cols, scale, bg]);
  save(out, Buffer.from(data.split(',')[1], 'base64'));
}
