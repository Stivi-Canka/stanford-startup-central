"use client";

import { useEffect, useRef, useState } from "react";
import { BANNER_TEX_H, BANNER_TEX_W } from "@/components/skyline/banner";
import { createContext, GUST_CROSSING, layoutFor, maxCanvasSide, type GL } from "@/components/skyline/renderer";
import { fieldFrag, MAX_PALMS, VERT } from "@/components/skyline/shaders";

// TEMPORARY (design-v2 spike), see page.tsx.
//
// Renders only pass 1 of the hero (fieldFrag, unmodified) into a cols x rows
// RGBA8 framebuffer with the uniforms renderer.ts render() sets, and exposes
// the pixels on window.__field ({ cols, rows, data }: RGBA bytes, top row
// first) and window.__printField (base64 passes, the uniforms used, checks).
// readPixels needs no flip: the field pass maps gl_FragCoord.y = 0 to the top
// of the scene, and DRAW_FRAG samples texel row 0 for the top row of dots.
//
// RGB is the dot's colour; alpha is NOT opacity but the dot-size factor (1
// everywhere except the mosaic's tesserae, 0.55..1). DRAW_FRAG sizes a dot as
//   r = 0.5 * sqrt(clamp(lum * 1.7, 0, 1)) * alpha,  lum = dot(rgb, (0.299, 0.587, 0.114))
// in cell units (0.5 = touching), and drops dots with r < 0.07 (fading in to 0.11).
//
// Query string (all optional):
//   cols, rows     field size (default 288 x 180: the hero's grid at 1440 x 900, 1x)
//   cell           dot pitch in CSS px (default 5). The shader's edge smoothing,
//                  window frames and tesserae are sized in dots, so pass the print's pitch.
//   lw, lh         frame given to layoutFor() for the palms, the Dish and the arcades
//                  (default cols*cell x rows*cell). Must be a wide frame (lw/lh >= 0.9).
//   scale, ox, oy  override the layout's CSS px per scene unit and its origin
//                  (the foot of the church on its centre line, CSS px from the top left)
//   arcade         override where the arcades end (|x|, scene units)
//   day            0 night .. 1 golden hour
//   t              scene clock, s (palm sway, frond flutter, mosaic glints). Default 0:
//                  the mosaic's light sweep is then off the facade.
//   stars=1        uStars 1 (default 0)
//   moon=hero      the hero's moon (default: moved far above the frame with halo 0,
//                  never radius 0, which divides by zero in the shader)
//   sun=hero       the hero's sun (default: same place, radius 1e-4: no disc and no
//                  glow, the same light direction for the stone, palms and dome)
//   palms          all (default) | noedge (without the two big framing palms) | none
//   light=1        one sample per dot (the phones' field) instead of four
//   passes=all     also render the matte passes (see MATTE below)
//   k              flag level of the matte passes (default 0.8, so nothing clamps)
// Always off: the shooting star (age -1), the Dish's beam (-1), the gust (-1),
// the banner plane (opacity 0) and the About sign (uSign.z 0).

// renderer.ts keeps these module-private; same values.
const CHURCH_W = 0.4;
const HOOVER_SCALE = 0.73;
const HOOVER_X = -0.325;
const FOOTHILLS = 0.19;

// MATTE: a copy of the field shader in which the sky, the palms, the
// foothills, the Dish, the paving and the mosaic's gold can each be swapped
// for a flat colour.
// The scene is composited with mix() only, so the output is linear in every
// layer's colour: two renders that differ only in one layer's flag colour
// differ by exactly (flag difference) x (that layer's visible coverage). The
// buildings are never swapped, so with every other layer black they are what
// remains (premultiplied by their coverage). Each anchor must match once.
const MATTE_UNIFORMS = `
uniform vec4 uMatteOn;        // 1 = swap: x sky, y palms, z foothills, w the Dish
uniform float uMatteGroundOn; // 1 = swap the paving
uniform vec3 uMatteSky;
uniform vec3 uMattePalm;
uniform vec3 uMatteHill;
uniform vec3 uMatteDish;
uniform vec3 uMatteGround;
uniform float uMatteMosOn;    // 1 = swap the mosaic's gold
uniform vec3 uMatteMos;
vec3 msel(float on, vec3 flag, vec3 c) { return on > 0.5 ? flag : c; }
`;

const DISH_PICKS = [
  "pick(vec3(0.26, 0.28, 0.33), G_DARK * 0.9, 0.22)",
  "pick(SHADOW * 1.4, G_DARK * 0.8, 0.22)",
  "pick(vec3(0.52, 0.54, 0.57), G_DARK * 1.1, 0.22)",
  "pick(vec3(0.44, 0.46, 0.5), G_DARK * 0.9, 0.22)",
];

const MATTE_PATCHES: [string, string][] = [
  ["uniform vec4 uSign;", `uniform vec4 uSign;\n${MATTE_UNIFORMS}\n`],
  [
    "if (uDay > 0.0) col = uDay >= 1.0 ? daySky(p, aa) : mix(col, daySky(p, aa), uDay);",
    "if (uDay > 0.0) col = uDay >= 1.0 ? daySky(p, aa) : mix(col, daySky(p, aa), uDay);\n  col = msel(uMatteOn.x, uMatteSky, col);",
  ],
  ["col = mix(col, pick(vec3(0.018, 0.024, 0.046)", "col = mix(col, msel(uMatteOn.z, uMatteHill, pick(vec3(0.018, 0.024, 0.046)"],
  ["0.9), fill(dh, aa));", "0.9)), fill(dh, aa));"],
  ...DISH_PICKS.map((p): [string, string] => [p, `msel(uMatteOn.w, uMatteDish, ${p})`]),
  ["col = mix(col, bark, barkCover);", "col = mix(col, msel(uMatteOn.y, uMattePalm, bark), barkCover);"],
  ["col = mix(col, frond, cover);", "col = mix(col, msel(uMatteOn.y, uMattePalm, frond), cover);"],
  ["col = mix(col, ground, fill(p.y, aa));", "col = mix(col, msel(uMatteGroundOn, uMatteGround, ground), fill(p.y, aa));"],
  ["col = mix(col, pick(gold, goldG, 0.0), m);", "col = mix(col, msel(uMatteMosOn, uMatteMos, pick(gold, goldG, 0.0)), m);"],
];

function patchSource(src: string, patches: [string, string][]) {
  let out = src;
  for (const [find, replace] of patches) {
    const count = out.split(find).length - 1;
    if (count !== 1) throw new Error(`matte anchor found ${count} times: ${find}`);
    out = out.replace(find, () => replace);
  }
  return out;
}

type V3 = [number, number, number];
type V4 = [number, number, number, number];

type PassSpec = {
  name: string;
  what: string;
  matte: boolean;
  on?: V4;
  groundOn?: number;
  mosOn?: number;
  sky?: V3;
  palm?: V3;
  hill?: V3;
  dish?: V3;
  ground?: V3;
  mos?: V3;
};

const passSpecs = (k: number): PassSpec[] => [
  { name: "F", what: "the field, unmodified shader", matte: false },
  { name: "M", what: "matte shader, nothing swapped (must equal F)", matte: true },
  { name: "S", what: "sky swapped for black (everything but the sky, premultiplied)", matte: true, on: [1, 0, 0, 0] },
  { name: "P", what: "palms swapped for black (F - P = the palms, premultiplied)", matte: true, on: [0, 1, 0, 0] },
  { name: "Z", what: "sky, palms, foothills, Dish, paving black (the buildings, premultiplied)", matte: true, on: [1, 1, 1, 1], groundOn: 1 },
  {
    name: "A",
    what: "as Z, with sky (k,0,0), palms (0,k,0), foothills (0,0,k): (A - Z) / k = their coverage",
    matte: true,
    on: [1, 1, 1, 1],
    groundOn: 1,
    sky: [k, 0, 0],
    palm: [0, k, 0],
    hill: [0, 0, k],
  },
  {
    name: "Y",
    what: "as Z, and the mosaic's gold black too",
    matte: true,
    on: [1, 1, 1, 1],
    groundOn: 1,
    mosOn: 1,
  },
  {
    name: "B",
    what: "as Y, with the Dish (k,0,0), paving (0,k,0), mosaic (0,0,k): (B - Y) / k = their coverage",
    matte: true,
    on: [1, 1, 1, 1],
    groundOn: 1,
    mosOn: 1,
    dish: [k, 0, 0],
    ground: [0, k, 0],
    mos: [0, 0, k],
  },
];

export type FieldSetup = {
  cols: number;
  rows: number;
  cell: number;
  frame: [number, number];
  scale: number;
  origin: [number, number];
  top: number;
  groundDepth: number;
  dishX: number;
  dishScale: number;
  arcadeEnd: number;
  day: number;
  time: number;
  stars: number;
  moon: V4;
  sun: V3;
  palms: number[][];
  palmBack: number;
  gust: V3;
  supersample: boolean;
  uniforms: Record<string, number | number[]>;
};

export type PrintFieldResult =
  | { state: "running" }
  | { state: "error"; error: string }
  | {
      state: "ready";
      cols: number;
      rows: number;
      setup: FieldSetup;
      gl: { version: string; renderer: string; software: boolean };
      passes: Record<string, string>;
      passInfo: Record<string, string>;
      checks: { matteEqualsField?: { maxDiff: number; differing: number } };
      ms: number;
    };

declare global {
  interface Window {
    __field?: { cols: number; rows: number; data: number[] };
    __printField?: PrintFieldResult;
  }
}

function readSetup(search: string): FieldSetup {
  const q = new URLSearchParams(search);
  const num = (key: string, fallback: number) => {
    const raw = q.get(key);
    const n = raw === null || raw === "" ? NaN : Number(raw);
    return Number.isFinite(n) ? n : fallback;
  };
  const cell = num("cell", 5);
  const cols = Math.max(1, Math.round(num("cols", 288)));
  const rows = Math.max(1, Math.round(num("rows", 180)));
  const lw = num("lw", cols * cell);
  const lh = num("lh", rows * cell);
  if (lw / lh < 0.9) throw new Error(`lw/lh = ${(lw / lh).toFixed(3)}: layoutFor would use the tall (phone) branch; pass a wide frame`);
  const L = layoutFor(lw, lh);
  const scale = num("scale", L.scale);
  const ox = num("ox", L.origin[0]);
  const oy = num("oy", L.origin[1]);
  const h = rows * cell;

  const palmsMode = q.get("palms") ?? "all";
  let palms = L.palms.slice(0, MAX_PALMS);
  let palmBack = L.palmBack;
  if (palmsMode === "noedge") palms = palms.slice(0, 7);
  else if (palmsMode === "none") {
    palms = [];
    palmBack = 0;
  } else if (palmsMode !== "all") throw new Error(`palms=${palmsMode}: use all, noedge or none`);

  const moon: V4 = q.get("moon") === "hero" ? [...L.moon] : [L.moon[0], 50, L.moon[2], 0];
  const sun: V3 = q.get("sun") === "hero" ? [...L.sun] : [L.sun[0], L.sun[1], 1e-4];
  const gustFrom = L.sky.x0 - 0.15, gustTo = L.sky.x1 + 0.15;

  return {
    cols,
    rows,
    cell,
    frame: [lw, lh],
    scale,
    origin: [ox, oy],
    top: oy / scale,
    groundDepth: (h - oy) / scale,
    dishX: L.dishX,
    dishScale: L.dishScale,
    arcadeEnd: num("arcade", L.arcadeEnd),
    day: Math.min(1, Math.max(0, num("day", 0))),
    time: num("t", 0),
    stars: q.get("stars") === "1" ? 1 : 0,
    moon,
    sun,
    palms,
    palmBack,
    gust: [-1, gustFrom, (gustTo - gustFrom) / GUST_CROSSING],
    supersample: q.get("light") !== "1",
    uniforms: {},
  };
}

type Program = { program: WebGLProgram; loc: (name: string) => WebGLUniformLocation | null };

function link(gl: GL, frag: string): Program {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("createShader failed");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "compile failed");
    return shader;
  };
  const program = gl.createProgram();
  if (!program) throw new Error("createProgram failed");
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, frag);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link failed");
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    loc: (name) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
      return cache.get(name) ?? null;
    },
  };
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function run(search: string): Extract<PrintFieldResult, { state: "ready" }> & { field: Uint8Array } {
  const started = performance.now();
  const s = readSetup(search);
  const q = new URLSearchParams(search);
  const k = Math.min(0.9, Math.max(0.1, Number(q.get("k") ?? 0.8) || 0.8));
  const wantMattes = q.get("passes") === "all";

  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const context = createContext(canvas);
  if (!context) throw new Error("no WebGL");
  const { gl, software } = context;
  const limit = maxCanvasSide(gl);
  if (s.cols > limit || s.rows > limit) throw new Error(`grid ${s.cols}x${s.rows} exceeds the GPU limit ${limit}`);

  const plainSrc = fieldFrag(s.supersample);
  const programs = { plain: link(gl, plainSrc), matte: wantMattes ? link(gl, patchSource(plainSrc, MATTE_PATCHES)) : null };

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const texture = (w: number, h: number, filter: number, format: number, data: Uint8Array | null) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, format, gl.UNSIGNED_BYTE, data);
    return tex;
  };
  const fieldTex = texture(s.cols, s.rows, gl.NEAREST, gl.RGBA, null);
  // The plane is off, so the banner is never sampled; bind an empty one anyway.
  const bannerTex = texture(BANNER_TEX_W, BANNER_TEX_H, gl.LINEAR, gl.LUMINANCE, new Uint8Array(BANNER_TEX_W * BANNER_TEX_H));
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (status !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`framebuffer incomplete (${status})`);

  const palms = new Float32Array(MAX_PALMS * 4);
  s.palms.forEach((pm, i) => palms.set(pm, i * 4));

  // The uniforms renderer.ts render() sets for pass 1, with every event off.
  const uniforms: Record<string, number[]> = {
    uCell: [s.cell],
    uOrigin: [...s.origin],
    uScale: [s.scale],
    uTime: [s.time % 3600],
    uLayout: [HOOVER_X, s.dishX, s.arcadeEnd, CHURCH_W],
    uDepth: [HOOVER_SCALE, s.dishScale, FOOTHILLS, s.top],
    uMoon: [...s.moon],
    uShoot: [0, 0, 0, -1],
    uBeam: [-1],
    uStars: [s.stars],
    uPalmCount: [s.palms.length],
    uPalmBack: [s.palmBack],
    uGust: [...s.gust],
    uDay: [s.day],
    uSun: [s.sun[0], s.sun[1], s.sun[2], 0],
    uGroundDepth: [Math.max(0.01, s.groundDepth)],
    uPlane: [0, 0, 1, 0],
    uBanner: [0, 0, 1, 1],
    uBannerSize: [BANNER_TEX_W, BANNER_TEX_H],
    uSign: [0, 0, 0, -1],
  };
  s.uniforms = { ...uniforms, uPalms: Array.from(palms.subarray(0, s.palms.length * 4)) };

  const setVec = (loc: WebGLUniformLocation | null, v: number[]) => {
    if (!loc) return;
    if (v.length === 1) gl.uniform1f(loc, v[0]);
    else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
    else gl.uniform4f(loc, v[0], v[1], v[2], v[3]);
  };

  const render = (p: Program, spec: PassSpec) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, s.cols, s.rows);
    gl.useProgram(p.program);
    const aPos = gl.getAttribLocation(p.program, "aPos");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    for (const [name, v] of Object.entries(uniforms)) setVec(p.loc(name), v);
    gl.uniform4fv(p.loc("uPalms"), palms);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bannerTex);
    gl.uniform1i(p.loc("uBannerText"), 1);
    if (spec.matte) {
      setVec(p.loc("uMatteOn"), spec.on ?? [0, 0, 0, 0]);
      setVec(p.loc("uMatteGroundOn"), [spec.groundOn ?? 0]);
      setVec(p.loc("uMatteSky"), spec.sky ?? [0, 0, 0]);
      setVec(p.loc("uMattePalm"), spec.palm ?? [0, 0, 0]);
      setVec(p.loc("uMatteHill"), spec.hill ?? [0, 0, 0]);
      setVec(p.loc("uMatteDish"), spec.dish ?? [0, 0, 0]);
      setVec(p.loc("uMatteGround"), spec.ground ?? [0, 0, 0]);
      setVec(p.loc("uMatteMosOn"), [spec.mosOn ?? 0]);
      setVec(p.loc("uMatteMos"), spec.mos ?? [0, 0, 0]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = new Uint8Array(s.cols * s.rows * 4);
    gl.readPixels(0, 0, s.cols, s.rows, gl.RGBA, gl.UNSIGNED_BYTE, out);
    const err = gl.getError();
    if (err !== gl.NO_ERROR) throw new Error(`GL error ${err} in pass ${spec.name}`);
    return out;
  };

  const specs = passSpecs(k).filter((p) => !p.matte || wantMattes);
  const results: Record<string, Uint8Array> = {};
  for (const spec of specs) results[spec.name] = render(spec.matte ? programs.matte! : programs.plain, spec);

  const checks: Extract<PrintFieldResult, { state: "ready" }>["checks"] = {};
  if (results.M) {
    let maxDiff = 0, differing = 0;
    for (let i = 0; i < results.F.length; i++) {
      const d = Math.abs(results.F[i] - results.M[i]);
      if (d) differing++;
      if (d > maxDiff) maxDiff = d;
    }
    checks.matteEqualsField = { maxDiff, differing };
  }

  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const info = {
    version: String(gl.getParameter(gl.VERSION)),
    renderer: String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
    software,
  };
  gl.deleteProgram(programs.plain.program);
  if (programs.matte) gl.deleteProgram(programs.matte.program);
  gl.deleteTexture(fieldTex);
  gl.deleteTexture(bannerTex);
  gl.deleteFramebuffer(fbo);
  gl.deleteBuffer(buffer);
  gl.getExtension("WEBGL_lose_context")?.loseContext();

  const passes: Record<string, string> = {};
  const passInfo: Record<string, string> = {};
  for (const spec of specs) {
    passes[spec.name] = toBase64(results[spec.name]);
    passInfo[spec.name] = spec.what;
  }
  return {
    state: "ready",
    cols: s.cols,
    rows: s.rows,
    setup: s,
    gl: info,
    passes,
    passInfo: { ...passInfo, k: String(k) },
    checks,
    ms: Math.round(performance.now() - started),
    field: results.F,
  };
}

export function PrintField() {
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("rendering...");

  useEffect(() => {
    window.__printField = { state: "running" };
    try {
      const { field, ...result } = run(window.location.search);
      window.__field = { cols: result.cols, rows: result.rows, data: Array.from(field) };
      window.__printField = result;
      // Show the field one pixel per dot (alpha ignored: it is the dot-size factor).
      const canvas = previewRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        canvas.width = result.cols;
        canvas.height = result.rows;
        const image = ctx.createImageData(result.cols, result.rows);
        for (let i = 0; i < field.length; i += 4) {
          image.data[i] = field[i];
          image.data[i + 1] = field[i + 1];
          image.data[i + 2] = field[i + 2];
          image.data[i + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
      }
      const check = result.checks.matteEqualsField;
      setStatus(
        `ready: ${result.cols} x ${result.rows} dots, day ${result.setup.day}, ${Object.keys(result.passes).join(" ")}` +
          (check ? `, matte shader vs field: max diff ${check.maxDiff}` : "") +
          ` (${result.gl.renderer}, ${result.ms} ms)`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.__printField = { state: "error", error: message };
      setStatus(`error: ${message}`);
    }
  }, []);

  return (
    <main className="space-y-4 p-6 font-mono text-xs text-neutral-300">
      <p id="status">{status}</p>
      <canvas ref={previewRef} className="w-full max-w-5xl [image-rendering:pixelated]" />
    </main>
  );
}
