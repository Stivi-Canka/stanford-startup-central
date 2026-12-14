import { BANNER_TEX_H, BANNER_TEX_W } from "./banner";
import type { Vec4 } from "./flyers";
import { createContext, maxCanvasSide, type GL } from "./gl";
import {
  CHURCH_W,
  HEADER,
  HERO_TEXT,
  HOOVER_SCALE,
  HOOVER_X,
  layoutFor,
  PLANE_LINE,
  signPlacement,
  type Layout,
  type SignAvoid,
} from "./layout";
import { DRAW_FRAG, fieldFrag, MAX_PALMS, VERT } from "./shaders";
import { SIGN_GLINT_LIFE } from "./sign";
import { cappedDpr, type StillScene } from "./still";
import type { SkyView } from "@/lib/sky-time";

export { createContext, maxCanvasSide, type GL } from "./gl";
export { aboutSignRect, cellCssFor, HERO_TEXT, layoutFor, signPlacement, type SignAvoid, type SignRect } from "./layout";

type Program = { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** Per-frame effects; all off for reduced motion. */
export type SkylineEffects = {
  /** Shooting star: start x, start y, angle, age in seconds; age < 0 = none. */
  shoot: [number, number, number, number];
  /** Age of the Dish's beam in seconds; < 0 = none. */
  beam: number;
  /** Star brightness, 1 at rest. */
  stars: number;
  /** Age in seconds of a gust crossing the palms from left to right; < 0 = none. */
  gust: number;
  /** The banner plane and its banner, or null. */
  plane: { plane: Vec4; banner: Vec4 } | null;
  /** Age in seconds of the About sign's glint (its "i" brightening); < 0 = none. */
  glint: number;
};

export const NO_EFFECTS: SkylineEffects = { shoot: [0, 0, 0, -1], beam: -1, stars: 1, gust: -1, plane: null, glint: -1 };

/** How long a gust takes to cross the scene, in seconds; the palms settle over a few more. */
export const GUST_CROSSING = 2.4;
export const GUST_LIFE = GUST_CROSSING + 4.5;
export const GLINT_LIFE = SIGN_GLINT_LIFE;

/** Where the banner plane flies, in CSS px. */
export type FlightPlan = {
  width: number;
  cell: number;
  planeY: number;
  planeSpeed: number;
};

const NIGHT_PAPER: [number, number, number] = [4 / 255, 6 / 255, 11 / 255];   // #04060b
const DAY_PAPER: [number, number, number] = [5 / 255, 6 / 255, 12 / 255];     // #05060c
const GAIN = 1.7;

/**
 * Draws the Stanford scene as halftone dots with WebGL, at night or golden
 * hour (setDay). A small pass paints the scene at one texel per dot, and a
 * full-resolution pass draws the dots. SkylineRenderer.create() returns null
 * when WebGL is unavailable.
 */
const FIELD_UNIFORMS = [
  "uCell", "uOrigin", "uScale", "uTime", "uLayout", "uDepth", "uMoon", "uShoot", "uBeam",
  "uPalms", "uPalmCount", "uPalmBack", "uStars", "uGust", "uDay", "uSun", "uGroundDepth",
  "uPlane", "uBanner", "uBannerText", "uBannerSize", "uSign",
] as const;
const DRAW_UNIFORMS = ["uField", "uGrid", "uCellPx", "uHeight", "uBg", "uGain"] as const;

type PendingProgram = { program: WebGLProgram; vs: WebGLShader; fs: WebGLShader; uniforms: readonly string[] };

/** Compiles and links a program without asking for the result, so the GPU can work in parallel. */
function startLink(gl: GL, fragSource: string, uniforms: readonly string[]): PendingProgram {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, fragSource);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return { program, vs, fs, uniforms };
}

/** Checks a started program (this waits for it if it isn't done) and looks up its uniforms. */
function finishLink(gl: GL, { program, vs, fs, uniforms }: PendingProgram): Program {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const log = gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error(log ?? "program link failed");
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  const u: Program["u"] = {};
  for (const name of uniforms) u[name] = gl.getUniformLocation(program, name);
  return { program, u };
}

export class SkylineRenderer {
  private gl: GL;
  private field: Program;
  private draw: Program;
  private buffer: WebGLBuffer;
  private fieldTex: WebGLTexture;
  private fbo: WebGLFramebuffer;
  private bannerTex: WebGLTexture;

  private cellPx = 1;
  private cellCss = 1;
  private size = { w: 1440, h: 900 };
  private grid: [number, number] = [1, 1];
  private layout: Layout = layoutFor(1440, 900);
  private palms = new Float32Array(MAX_PALMS * 4);
  private sign: ReturnType<typeof signPlacement> = null;
  private signAvoid: SignAvoid = HERO_TEXT;
  private day = 0;
  private maxSide = 4096;

  /** WebGL version and GPU, for the ?debug=sky readout. */
  get glInfo() {
    return this.gl;
  }

  /** Whether the context is software-only (see createContext). */
  readonly software: boolean;

  /**
   * A renderer, or null without WebGL or if setup fails. `light` draws one
   * sample per dot instead of four, about four times less work for the GPU.
   */
  static create(canvas: HTMLCanvasElement, light = false): SkylineRenderer | null {
    const context = createContext(canvas);
    if (!context) return null;
    try {
      return new SkylineRenderer(context.gl, context.software, light || context.software);
    } catch (error) {
      console.error("Skyline: WebGL setup failed", error);
      return null;
    }
  }

  private light: boolean;

  /**
   * Like `create`, but lets the GPU compile and link the shaders off the main
   * thread (KHR_parallel_shader_compile) and resolves once they are ready, so
   * the page never stalls on the field shader (about half a second otherwise).
   * Without the extension it is `create`. Resolves null without WebGL, if setup
   * fails, or if `cancelled()` turns true while it waits.
   */
  static async prepare(canvas: HTMLCanvasElement, light = false, cancelled = () => false): Promise<SkylineRenderer | null> {
    const context = createContext(canvas);
    if (!context) return null;
    const { gl, software } = context;
    const lit = light || software;
    const ext = gl.getExtension("KHR_parallel_shader_compile");
    if (!ext) {
      try {
        return new SkylineRenderer(gl, software, lit);
      } catch (error) {
        console.error("Skyline: WebGL setup failed", error);
        return null;
      }
    }
    const pending = [startLink(gl, fieldFrag(!lit), FIELD_UNIFORMS), startLink(gl, DRAW_FRAG, DRAW_UNIFORMS)];
    const drop = () => {
      if (gl.isContextLost()) return;
      pending.forEach((p) => {
        gl.deleteShader(p.vs);
        gl.deleteShader(p.fs);
        gl.deleteProgram(p.program);
      });
    };
    while (!pending.every((p) => gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR))) {
      if (cancelled() || gl.isContextLost()) {
        drop();
        return null;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 16));
    }
    if (cancelled() || gl.isContextLost()) {
      drop();
      return null;
    }
    try {
      const [field, draw] = pending.map((p) => finishLink(gl, p));
      return new SkylineRenderer(gl, software, lit, { field, draw });
    } catch (error) {
      drop();
      console.error("Skyline: WebGL setup failed", error);
      return null;
    }
  }

  private constructor(gl: GL, software: boolean, light: boolean, programs?: { field: Program; draw: Program }) {
    this.gl = gl;
    this.software = software;
    this.light = light;
    this.maxSide = maxCanvasSide(gl);
    this.field = programs?.field ?? this.linkField(light);
    this.draw = programs?.draw ?? this.link(DRAW_FRAG, DRAW_UNIFORMS);

    // One triangle that covers the viewport.
    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    this.fieldTex = this.texture(gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.fbo = gl.createFramebuffer()!;

    // The banner's message, one texel per dot; linear filtering lets it glide smoothly.
    this.bannerTex = this.texture(gl.LINEAR);
    this.setBannerText(new Uint8Array(BANNER_TEX_W * BANNER_TEX_H));
  }

  /**
   * Size in CSS px and the device pixel ratio to render at. The ratio is capped
   * so the canvas stays within the browser's and the GPU's limits.
   */
  resize(cssW: number, cssH: number, wantDpr: number) {
    const { gl } = this;
    const w = Math.max(1, cssW), h = Math.max(1, cssH);
    const dpr = cappedDpr(w, h, wantDpr, this.maxSide);
    const canvas = gl.canvas as HTMLCanvasElement;
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    // Dots 5 CSS px apart, 4 on phones, on a grid that never moves. Whole
    // device pixels keep every dot the same shape.
    this.cellPx = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr));
    this.cellCss = this.cellPx / dpr;
    this.size = { w, h };
    this.grid = [Math.ceil(gl.drawingBufferWidth / this.cellPx), Math.ceil(gl.drawingBufferHeight / this.cellPx)];

    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.grid[0], this.grid[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fieldTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.layout = layoutFor(w, h);
    this.palms.fill(0);
    this.layout.palms.slice(0, MAX_PALMS).forEach((pm, i) => this.palms.set(pm, i * 4));
    this.sign = signPlacement(this.layout, w, h, this.cellCss, this.signAvoid);
  }

  /** The dot spacing in CSS px, for aboutSignRect. */
  get cell() {
    return this.cellCss;
  }

  /** The hero's text block, which the About sign keeps clear of (see signPlacement). */
  setSignAvoid(avoid: SignAvoid) {
    this.signAvoid = avoid;
    this.sign = signPlacement(this.layout, this.size.w, this.size.h, this.cellCss, avoid);
  }

  /** Switch to one sample per dot (light) or back to four. */
  setLight(light: boolean) {
    if (light === this.light) return;
    const next = this.linkField(light);
    this.gl.deleteProgram(this.field.program);
    this.field = next;
    this.light = light;
  }

  get isLight() {
    return this.light;
  }

  private linkField(light: boolean) {
    return this.link(fieldFrag(!light), FIELD_UNIFORMS);
  }

  /** 0 = night .. 1 = golden hour. */
  setDay(day: number) {
    this.day = Math.min(1, Math.max(0, day));
  }

  /** The banner's message as a BANNER_TEX_W x BANNER_TEX_H luminance bitmap. */
  setBannerText(data: Uint8Array) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.bannerTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, BANNER_TEX_W, BANNER_TEX_H, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
  }

  /** Where the banner plane flies on this frame, in CSS px. */
  flightPlan(): FlightPlan {
    const { layout: L, cellCss: c, size } = this;
    const css = (y: number) => L.origin[1] - y * L.scale;
    const planeY = Math.max(HEADER + PLANE_LINE * c, css(L.plane));
    return {
      width: size.w,
      cell: c,
      planeY,
      planeSpeed: Math.min(85, Math.max(45, size.w * 0.055)),
    };
  }

  /** A shooting star high in the visible sky, heading sideways and a little down. */
  randomShootingStar(): [number, number, number] {
    const { sky } = this.layout;
    const goRight = Math.random() < 0.5;
    const angle = (goRight ? 0 : Math.PI) + (goRight ? -1 : 1) * (0.12 + Math.random() * 0.2);
    const x = sky.x0 + (sky.x1 - sky.x0) * (goRight ? Math.random() * 0.6 : 0.4 + Math.random() * 0.6);
    return [x, sky.y0 + (sky.y1 - sky.y0) * (0.35 + Math.random() * 0.65), angle];
  }

  render(time: number, fx: SkylineEffects = NO_EFFECTS) {
    const { gl, layout: L, day } = this;
    if (gl.isContextLost()) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);

    // Pass 1: the scene, one texel per dot.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.grid[0], this.grid[1]);
    this.use(this.field);
    const f = this.field.u;
    gl.uniform1f(f.uCell, this.cellCss);
    gl.uniform2f(f.uOrigin, L.origin[0], L.origin[1]);
    gl.uniform1f(f.uScale, L.scale);
    gl.uniform1f(f.uTime, time % 3600);
    gl.uniform4f(f.uLayout, HOOVER_X, L.dishX, L.arcadeEnd, CHURCH_W);
    gl.uniform4f(f.uDepth, HOOVER_SCALE, L.dishScale, 0.19, L.top);
    gl.uniform4f(f.uMoon, L.moon[0], L.moon[1], L.moon[2], L.moon[3]);
    gl.uniform4f(f.uShoot, fx.shoot[0], fx.shoot[1], fx.shoot[2], fx.shoot[3]);
    gl.uniform1f(f.uBeam, fx.beam);
    gl.uniform1f(f.uStars, fx.stars);
    gl.uniform4fv(f.uPalms, this.palms);
    gl.uniform1f(f.uPalmCount, Math.min(L.palms.length, MAX_PALMS));
    gl.uniform1f(f.uPalmBack, L.palmBack);
    // A gust enters at the left edge and crosses in GUST_CROSSING seconds.
    const gustFrom = L.sky.x0 - 0.15, gustTo = L.sky.x1 + 0.15;
    gl.uniform3f(f.uGust, fx.gust, gustFrom, (gustTo - gustFrom) / GUST_CROSSING);
    gl.uniform1f(f.uDay, day);
    gl.uniform4f(f.uSun, L.sun[0], L.sun[1], L.sun[2], 0);
    gl.uniform1f(f.uGroundDepth, Math.max(0.01, L.groundDepth));
    const p = fx.plane;
    gl.uniform4f(f.uPlane, p?.plane[0] ?? 0, p?.plane[1] ?? 0, p?.plane[2] ?? 1, p ? p.plane[3] : 0);
    gl.uniform4f(f.uBanner, p?.banner[0] ?? 0, p?.banner[1] ?? 0, p?.banner[2] ?? 1, p?.banner[3] ?? 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bannerTex);
    gl.uniform1i(f.uBannerText, 1);
    gl.uniform2f(f.uBannerSize, BANNER_TEX_W, BANNER_TEX_H);
    const s = this.sign;
    gl.uniform4f(f.uSign, s?.col ?? 0, s?.row ?? 0, s?.k ?? 0, fx.glint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Pass 2: the dots, at full resolution.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // The drawing buffer can be smaller than the canvas if the browser had to cap it.
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.use(this.draw);
    const d = this.draw.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.uniform1i(d.uField, 0);
    gl.uniform2f(d.uGrid, this.grid[0], this.grid[1]);
    gl.uniform1f(d.uCellPx, this.cellPx);
    gl.uniform1f(d.uHeight, gl.drawingBufferHeight);
    gl.uniform3f(d.uBg, ...(NIGHT_PAPER.map((v, i) => v + (DAY_PAPER[i] - v) * day) as [number, number, number]));
    gl.uniform1f(d.uGain, GAIN);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    const { gl } = this;
    if (gl.isContextLost()) return;
    gl.deleteProgram(this.field.program);
    gl.deleteProgram(this.draw.program);
    gl.deleteBuffer(this.buffer);
    gl.deleteTexture(this.fieldTex);
    gl.deleteTexture(this.bannerTex);
    gl.deleteFramebuffer(this.fbo);
  }

  private texture(filter: number) {
    const { gl } = this;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  private use(p: Program) {
    const { gl } = this;
    gl.useProgram(p.program);
    const loc = gl.getAttribLocation(p.program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  private link(fragSource: string, uniforms: readonly string[]): Program {
    return finishLink(this.gl, startLink(this.gl, fragSource, uniforms));
  }
}

/** The hero's layout as a still for the 2D fallback (still.ts): sun, moon and ground in CSS px. */
export function heroStill(w: number, h: number, view: SkyView): StillScene {
  const L = layoutFor(w, h);
  const css = (x: number, y: number, r: number): [number, number, number] => [L.origin[0] + x * L.scale, L.origin[1] - y * L.scale, r * L.scale];
  return {
    view,
    sun: css(L.sun[0], L.sun[1], L.sun[2]),
    moon: css(L.moon[0], L.moon[1], L.moon[2]),
    ground: { y: L.origin[1], scale: L.scale, hills: 0.19, dishX: L.dishX },
  };
}
