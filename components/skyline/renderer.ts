import { BANNER_TEX_H, BANNER_TEX_W } from "./banner";
import type { Vec4 } from "./flyers";
import { DRAW_FRAG, fieldFrag, MAX_PALMS, VERT } from "./shaders";
import { SIGN_GLINT_LIFE, SIGN_H, SIGN_W } from "./sign";
import { cappedDpr, type StillScene } from "./still";
import type { SkyView } from "@/lib/sky-time";

export type GL = WebGLRenderingContext | WebGL2RenderingContext;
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
const CHURCH_W = 0.4;                 // facade width, scene units
const HOOVER_SCALE = 0.73;            // close view: Hoover looks smaller next to the church
const HOOVER_X = -0.325;
const HEADER = 70;                    // CSS px kept clear for the page header
const TALLEST = 0.44;                 // scene units: Hoover's lantern, the scene's highest point
// Dots kept clear under the header for the banner plane: its centre line sits
// 5 dots below HEADER, the banner reaches 5 dots below that, and then at least
// 6 dots of open sky before the top of Hoover (the church's gable is lower
// still), so the plane clearly flies above the buildings.
const PLANE_LINE = 5;
const PLANE_CLEAR = PLANE_LINE + 5 + 6;

// The About sign (sign.ts): on the paving in front of the right arcade, between
// the church's right pier (x 0.2) and the near palm's trunk (x 0.42), well
// below the sun. Scene units.
const SIGN_X = 0.29;
const SIGN_X_MAX = 0.36;              // as far right as it may move to clear the hero text
const SIGN_Y = -0.012;                // its foot, just in front of the arcade
const SIGN_HEIGHT = 0.064;            // the height it aims for: about 40% of the arcade's
const SIGN_HEIGHT_MAX = 0.105;        // on smaller scenes it would tower over the arcade, so it's left out
const HERO_TEXT_GAP = 12;             // CSS px between the hero's text and the sign

/**
 * The hero's text block at the bottom left (components/home/hero.tsx): how
 * far it reaches from the bottom-left corner, in CSS px. The sign moves right
 * to clear it, or is left out. The hero measures the real block and passes it
 * to both the scene and aboutSignRect, so they agree.
 */
export type SignAvoid = { width: number; height: number };

/** A generous guess at the hero's text block, until it's measured. */
export const HERO_TEXT: SignAvoid = { width: 780, height: 250 };

type Layout = {
  scale: number;
  origin: [number, number];
  dishX: number;
  dishScale: number;
  arcadeEnd: number;
  moon: [number, number, number, number];
  /** Golden hour: low on the right, just above the foothills, beside the Dish (x, y, radius). */
  sun: [number, number, number];
  palms: number[][];                  // base x, base y, size, sway phase
  palmBack: number;
  sky: { x0: number; x1: number; y0: number; y1: number };
  /** Scene y at the top edge, and the depth of paving below the church's foot. */
  top: number;
  groundDepth: number;
  /** The banner plane's height, in scene units. */
  plane: number;
  /** Where the About sign would stand (x, y of its foot, scene units), or null in this framing. */
  sign: [number, number] | null;
};

/**
 * Close view with the church centred. Laptop: the facade spans about 40% of the
 * width, Hoover to its left, the moon between them, the Dish small on the
 * foothills to the right, palms at several depths. Tall frames (phones): the
 * frame is just wide enough for Hoover, large palms in the top corners, the
 * Dish crops at the right edge, and the text sits below.
 */
export function layoutFor(w: number, h: number): Layout {
  const hooverLeft = HOOVER_X - 0.102 * HOOVER_SCALE;
  if (w / h < 0.9) {
    const scale = w / 2 / (-hooverLeft + 0.03);
    const horizon = h * 0.56;
    const halfW = w / 2 / scale;
    const top = horizon / scale;
    const S = (0.36 * w) / (0.3 * scale);                 // corner palms: crowns about 36% of the width
    return {
      scale, origin: [w / 2, horizon],
      dishX: halfW - 0.02, dishScale: 0.32, arcadeEnd: halfW + 0.1,
      moon: [-halfW + 0.52 * halfW, (horizon - 0.15 * h) / scale, (0.05 * w) / scale, 1.0],
      sun: [0.7 * halfW, 0.27, (0.025 * w) / scale],
      palms: [
        [-halfW - 0.02, (horizon - 0.06 * h) / scale - 0.95 * S, S, 1.3],
        [halfW + 0.02, (horizon - 0.1 * h) / scale - 0.95 * S, S, 2.2],
      ],
      palmBack: 0,
      sky: { x0: -halfW + 0.05, x1: halfW - 0.05, y0: top * 0.6, y1: top - 0.03 },
      top, groundDepth: (h - horizon) / scale,
      // The plane crosses the open sky between the header and the corner palms' crowns.
      plane: Math.min(0.7, top - 0.15),
      // Too small to read in this framing; the hero shows an About button instead.
      sign: null,
    };
  }
  const horizon = h * 0.78;
  // Small enough that the tallest building stays below the banner plane's lane
  // under the header (this only shrinks the scene on short, wide screens).
  const lane = HEADER + PLANE_CLEAR * (w < 640 ? 4 : 5);
  const scale = Math.max(1, Math.min((0.4 * w) / CHURCH_W, (0.7 * h) / 0.45, (horizon - lane) / TALLEST));
  const halfW = w / 2 / scale, left = -halfW, right = halfW;
  const top = horizon / scale;
  return {
    scale, origin: [w / 2, horizon],
    dishX: 0.32, dishScale: 0.32, arcadeEnd: halfW + 0.1,
    moon: [-0.2, Math.min(0.43, top - 0.06), 0.03, 1.0],
    sun: [0.255, 0.268, 0.016],
    palms: [
      // Behind the arcades: crowns above the roof, on both sides.
      [-0.44, 0.01, 0.15, 0.4], [-0.52, 0.01, 0.19, 2.1], [0.25, 0.01, 0.12, 4.4], [0.37, 0.01, 0.15, 1.9],
      [0.43, 0.01, 0.2, 3.3],
      // In front of the arcades.
      [-0.5, -0.03, 0.3, 5.2], [0.42, -0.035, 0.34, 1.1],
      // Large ones framing the edges, the left one kept clear of Hoover.
      [left - 0.04, 0.42 - 0.95 * 0.55, 0.55, 2.7], [right - 0.02, 0.44 - 0.95 * 0.6, 0.6, 0.9],
    ],
    palmBack: 5,
    sky: { x0: left + 0.05, x1: right - 0.05, y0: top * 0.82, y1: top - 0.02 },
    top, groundDepth: (h - horizon) / scale,
    // The plane flies high, just under the header and above every building.
    plane: top,
    sign: [SIGN_X, SIGN_Y],
  };
}

/** The dot spacing in CSS px for a canvas w CSS px wide at this device pixel ratio (as SkylineRenderer.resize). */
export function cellCssFor(w: number, dpr: number) {
  return Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr)) / dpr;
}

/**
 * Where the About sign sits on the dot grid: its foot's centre as a grid
 * corner (column, row; CSS px = value x cell) and k, the dots per design
 * pixel. Null when this layout leaves it out: the tall framing, a scene too
 * small for it to read at its size, no room clear of the hero text, or off
 * the canvas.
 */
export function signPlacement(
  L: Layout,
  w: number,
  h: number,
  cell: number,
  avoid: SignAvoid = HERO_TEXT,
): { col: number; row: number; k: number } | null {
  if (!L.sign) return null;
  const k = Math.max(1, Math.round((SIGN_HEIGHT * L.scale) / (SIGN_H * cell)));
  const height = SIGN_H * k * cell, half = (SIGN_W / 2) * k * cell;   // CSS px
  if (height / L.scale > SIGN_HEIGHT_MAX) return null;
  let x = L.origin[0] + L.sign[0] * L.scale;
  const bottom = L.origin[1] - L.sign[1] * L.scale;
  const clearOfText = avoid.width + HERO_TEXT_GAP + half;
  if (bottom > h - avoid.height && x < clearOfText) {
    x = clearOfText;
    if ((x - L.origin[0]) / L.scale > SIGN_X_MAX) return null;
  }
  if (x - half < 0 || x + half > w || bottom - height < HEADER || bottom > h) return null;
  return { col: Math.round(x / cell), row: Math.round(bottom / cell), k };
}

export type SignRect = { x: number; y: number; width: number; height: number };

/**
 * The About sign's box in CSS px from the hero's top left, for a hero w x h
 * CSS px with dots `cell` CSS px apart (the renderer's `cell`, or cellCssFor)
 * and the hero's text block `avoid`, or null when the scene doesn't show it.
 * Pure, so the HTML can place a button exactly over the drawn sign.
 */
export function aboutSignRect(w: number, h: number, cell = cellCssFor(w, 1), avoid: SignAvoid = HERO_TEXT): SignRect | null {
  const s = signPlacement(layoutFor(w, h), w, h, cell, avoid);
  if (!s) return null;
  return {
    x: (s.col - (SIGN_W / 2) * s.k) * cell,
    y: (s.row - SIGN_H * s.k) * cell,
    width: SIGN_W * s.k * cell,
    height: SIGN_H * s.k * cell,
  };
}

/**
 * A WebGL 2 (or 1) context for the halftone scenes, or null when there is
 * none (as in Chrome with graphics acceleration off). Never throws. `software`
 * is true when only a slow context with a major performance caveat (software
 * rendering) was available: good for one still frame, not for animation.
 */
export function createContext(canvas: HTMLCanvasElement): { gl: GL; software: boolean } | null {
  const base: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
  let reason = "";
  const onError = (event: Event) => {
    reason = (event as WebGLContextEvent).statusMessage || reason;
  };
  canvas.addEventListener("webglcontextcreationerror", onError);
  try {
    for (const software of [false, true]) {
      const opts = { ...base, failIfMajorPerformanceCaveat: !software };
      const gl =
        (canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null) ??
        (canvas.getContext("webgl", opts) as WebGLRenderingContext | null);
      if (gl && !gl.isContextLost()) return { gl, software };
    }
    console.info(`Halftone sky: WebGL unavailable${reason ? ` (${reason})` : ""}; showing the still frame.`);
    return null;
  } catch (error) {
    console.info("Halftone sky: WebGL unavailable; showing the still frame.", error);
    return null;
  } finally {
    canvas.removeEventListener("webglcontextcreationerror", onError);
  }
}

/** The largest canvas side this context can draw to. */
export function maxCanvasSide(gl: GL) {
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | null;
  return Math.min(
    (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096,
    (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number) || 4096,
    viewport?.[0] || 4096,
    viewport?.[1] || 4096,
  );
}

/**
 * Draws the Stanford scene as halftone dots with WebGL, at night or golden
 * hour (setDay). A small pass paints the scene at one texel per dot, and a
 * full-resolution pass draws the dots. SkylineRenderer.create() returns null
 * when WebGL is unavailable.
 */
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

  private constructor(gl: GL, software: boolean, light: boolean) {
    this.gl = gl;
    this.software = software;
    this.light = light;
    this.maxSide = maxCanvasSide(gl);
    this.field = this.linkField(light);
    this.draw = this.link(DRAW_FRAG, ["uField", "uGrid", "uCellPx", "uHeight", "uBg", "uGain"]);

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
    return this.link(fieldFrag(!light), [
      "uCell", "uOrigin", "uScale", "uTime", "uLayout", "uDepth", "uMoon", "uShoot", "uBeam",
      "uPalms", "uPalmCount", "uPalmBack", "uStars", "uGust", "uDay", "uSun", "uGroundDepth",
      "uPlane", "uBanner", "uBannerText", "uBannerSize", "uSign",
    ]);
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

  private link(fragSource: string, uniforms: string[]): Program {
    const { gl } = this;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error(gl.getShaderInfoLog(shader) ?? "shader compile failed");
      }
      return shader;
    };
    const program = gl.createProgram()!;
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, fragSource);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(program) ?? "program link failed");
    }
    const u: Program["u"] = {};
    for (const name of uniforms) u[name] = gl.getUniformLocation(program, name);
    return { program, u };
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
