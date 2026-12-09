// Master-asset test: render one wide field at a fixed density in scene units
// (independent of any viewport), map it to density, then area-resample it to
// a viewport's print grid the way a runtime would, and compare with the field
// rendered directly at that grid.
//
//   node print-master.mjs
// Playwright isn't a project dependency: point PLAYWRIGHT at an install's index.mjs.
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
import { capture, layers, encodePNG, sheet, savePNG, save } from './print-lib.mjs';
import { FRAMES, MAPS, captureParams, density, renderPrint, saveDensity, frameScale } from './print-field.mjs';

const OUT = process.env.OUT ?? 'print-out/master';

// The master window, scene units: wide enough for ~3:1 viewports at the
// height-based scale, from just below the paving strip to above Hoover's lantern.
export const MASTER = { x0: -1.6, x1: 1.6, y0: -0.1, y1: 0.47 };

/** Capture params for a master at `tpu` texels per scene unit (virtual scale 1000 CSS px/unit). */
export function masterParams(tpu, day = 0) {
  const scale = 1000, cell = scale / tpu;
  return {
    cols: Math.round((MASTER.x1 - MASTER.x0) * tpu),
    rows: Math.round((MASTER.y1 - MASTER.y0) * tpu),
    cell: +cell.toFixed(6),
    scale,
    ox: -MASTER.x0 * scale,
    oy: MASTER.y1 * scale,
    lw: 1440,
    lh: 900,
    arcade: 2.0,
    palms: 'noedge',
    day,
    t: 0,
    passes: 'all',
  };
}

/**
 * The runtime resample: for each dot of a P-pitch grid anchored at the
 * viewport's top left, the area-weighted mean of the master's ink area (d^2)
 * over the dot's square footprint, d = sqrt(mean). `view`: scene -> CSS px
 * (scale, ox = CSS x of the church's centre line, oy = CSS y of its foot).
 */
export function resample(master, mcols, mrows, tpu, { W, H, P, scale, ox, oy }) {
  const cols = Math.ceil(W / P), rows = Math.ceil(H / P);
  const d = new Float32Array(cols * rows);
  const area = new Float32Array(master.length);
  for (let i = 0; i < master.length; i++) area[i] = master[i] * master[i];
  const k = tpu / scale; // master texels per CSS px
  for (let j = 0; j < rows; j++) {
    // the dot's footprint in master texel coordinates (v down from y1)
    const v0 = (MASTER.y1 - (oy - j * P) / scale) * tpu, v1 = v0 + P * k;
    for (let c = 0; c < cols; c++) {
      const u0 = ((c * P - ox) / scale - MASTER.x0) * tpu, u1 = u0 + P * k;
      let sum = 0, wsum = 0;
      for (let y = Math.floor(v0); y < Math.ceil(v1); y++) {
        const wy = Math.min(v1, y + 1) - Math.max(v0, y);
        if (wy <= 0) continue;
        for (let x = Math.floor(u0); x < Math.ceil(u1); x++) {
          const wx = Math.min(u1, x + 1) - Math.max(u0, x);
          if (wx <= 0) continue;
          const inside = x >= 0 && x < mcols && y >= 0 && y < mrows;
          sum += (inside ? area[y * mcols + x] : 0) * wx * wy;
          wsum += wx * wy;
        }
      }
      d[j * cols + c] = wsum > 0 ? Math.sqrt(sum / wsum) : 0;
    }
  }
  return { d, cols, rows };
}

const TPU = Number(process.env.TPU ?? 320);
const VIEWPORTS = [
  { W: 1440, H: 900, dpr: 1 },
  { W: 1440, H: 900, dpr: 2 },
  { W: 390, H: 844, dpr: 3 },
  { W: 1920, H: 1080, dpr: 1 },
  { W: 1280, H: 720, dpr: 1 },
  { W: 768, H: 1024, dpr: 2 },
  { W: 360, H: 740, dpr: 3 },
];

async function main() {
  const b = await chromium.launch({ headless: true });
  const page = await b.newPage();
  const fn = MAPS.hybrid();

  // 1. Direct render vs master resampled (desktop and phone, P 6), for the report.
  const report = [];
  const items = [];
  for (const target of ['desktop', 'phone']) {
    const f = FRAMES[target];
    const P = 6;
    const scale = frameScale(f);
    const view = { W: f.W, H: f.H, P, scale, ox: f.W / 2, oy: f.footY * f.H };
    const dcap = await capture(page, captureParams(f, P, 0));
    const direct = density(dcap, layers(dcap), fn);
    const r0 = renderPrint(direct, dcap.cols, dcap.rows, { W: f.W, H: f.H, P, opacity: 0.16 });
    items.push({ png: encodePNG(r0.w, r0.h, 3, r0.img), label: `${target}: direct at the print grid ${dcap.cols}x${dcap.rows}` });
    for (const tpu of [160, 240, 320]) {
      const mcap = await capture(page, masterParams(tpu));
      const md = density(mcap, layers(mcap), fn);
      const rs = resample(md, mcap.cols, mcap.rows, tpu, view);
      let diff = 0, maxd = 0;
      for (let i = 0; i < rs.d.length; i++) {
        const e = Math.abs(rs.d[i] - direct[i]);
        diff += e;
        if (e > maxd) maxd = e;
      }
      report.push({ target, tpu, master: `${mcap.cols}x${mcap.rows}`, texelsPerDot: +(tpu / (scale / P)).toFixed(2), meanAbsDiff: +(diff / rs.d.length).toFixed(4), maxAbsDiff: +maxd.toFixed(3) });
      const r = renderPrint(rs.d, rs.cols, rs.rows, { W: f.W, H: f.H, P, opacity: 0.16 });
      items.push({ png: encodePNG(r.w, r.h, 3, r.img), label: `${target}: master ${tpu}/unit resampled (tesserae averaged)` });
    }
  }
  console.table(report);
  save(`${OUT}/resample-report.json`, JSON.stringify(report, null, 2));
  const pg = await b.newPage();
  await sheet(pg, items.slice(0, 4), { cols: 2, scale: 0.5, out: `${OUT}/resample-desktop.png` });
  await sheet(pg, items.slice(4), { cols: 4, scale: 1, out: `${OUT}/resample-phone.png` });

  // 2. The master asset: RGB PNG, R = density without tesserae, G = mosaic coverage.
  const assets = {};
  for (const day of [0, 1]) {
    const name = day ? 'day' : 'night';
    const mp = masterParams(TPU, day);
    const mcap = await capture(page, mp);
    const L = layers(mcap);
    const dd = density(mcap, L, fn);
    const n = mcap.cols * mcap.rows;
    const rgb = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      rgb[i * 3] = Math.round(dd.base[i] * 255);
      rgb[i * 3 + 1] = Math.round(L.mos[i] * 255);
    }
    const file = `${OUT}/skyline-print-${name}-${TPU}.png`;
    savePNG(file, mcap.cols, mcap.rows, 3, rgb);
    saveDensity(`${OUT}/skyline-print-${name}-${TPU}-view`, dd, mcap.cols, mcap.rows, { note: 'for viewing: density with the shader tesserae, white = no ink' });
    const meta = {
      file,
      cols: mcap.cols,
      rows: mcap.rows,
      tpu: TPU,
      window: MASTER,
      channels: { R: 'ink density without tesserae: dot radius / (0.5 x pitch), 0..255', G: 'mosaic coverage 0..255 (dot size x mix(1, 0.55 + 0.45 hash, G))', B: 'unused (0)' },
      mapping: 'hybrid: a = min(lumZ*1.7, bldg) + 0.7 palm + 0.7 dish + 0.12 hill + paving; R = sqrt(a)',
      capture: mcap.url,
      setup: mcap.setup,
    };
    save(`${OUT}/skyline-print-${name}-${TPU}.json`, JSON.stringify(meta, null, 2));
    assets[name] = { meta, rgb, png: (await import('node:fs')).readFileSync(file) };
    console.log(name, `${mcap.cols}x${mcap.rows}`, `${assets[name].png.length} bytes`);
  }

  // 3. The runtime prototype in the browser: decode (check the bytes), draw, screenshot.
  const runtime = (await import('node:fs')).readFileSync(new URL('./print-runtime.js', import.meta.url), 'utf8');
  const runs = [];
  for (const vp of VIEWPORTS) {
    const ctx = await b.newContext({ viewport: { width: vp.W, height: vp.H }, deviceScaleFactor: vp.dpr });
    const p = await ctx.newPage();
    await p.setContent('<html><body style="margin:0;background:#ECEAE5"><canvas id="c" style="position:fixed;left:0;top:0"></canvas></body></html>');
    await p.addScriptTag({ content: runtime });
    const a = assets.night;
    const src = Buffer.from(a.rgb).toString('base64');
    const res = await p.evaluate(async ([url, meta, src, opts]) => {
      const M = await window.SkylinePrint.decode(url);
      const raw = Uint8Array.from(atob(src), (ch) => ch.charCodeAt(0));
      let mismatches = 0;
      for (let i = 0; i < M.w * M.h; i++) if (M.r[i] !== raw[i * 3] || M.g[i] !== raw[i * 3 + 1]) mismatches++;
      const t0 = performance.now();
      const info = window.SkylinePrint.draw(document.getElementById('c'), M, meta, { W: innerWidth, H: innerHeight, ...opts });
      return { size: `${M.w}x${M.h}`, mismatches, drawMs: +(performance.now() - t0).toFixed(1), ...info };
    }, ['data:image/png;base64,' + a.png.toString('base64'), a.meta, src, { P: 6, opacity: 0.16 }]);
    const shot = `${OUT}/runtime-${vp.W}x${vp.H}@${vp.dpr}x.png`;
    await p.screenshot({ path: shot });
    runs.push({ viewport: `${vp.W}x${vp.H}@${vp.dpr}x`, ...res, view: { scale: +res.view.scale.toFixed(1), halfW: +res.view.halfW.toFixed(3) }, shot });
    await ctx.close();
  }
  console.table(runs.map((run) => Object.fromEntries(Object.entries(run).filter(([key]) => key !== "shot"))));
  save(`${OUT}/runtime-report.json`, JSON.stringify(runs, null, 2));
  await b.close();
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
