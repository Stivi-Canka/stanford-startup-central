import { DRAW_FRAG, FIELD_FRAG, MAX_PALMS, VERT } from "./shaders";

type GL = WebGLRenderingContext | WebGL2RenderingContext;
type Program = { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** Per-frame effects; all off for reduced motion. */
export type SkylineEffects = {
  /** Shooting star: start x, start y, angle, age in seconds; age < 0 = none. */
  shoot: [number, number, number, number];
  /** Age of the Dish's beam in seconds; < 0 = none. */
  beam: number;
  /** Star brightness, 1 at rest; fades as the page scrolls. */
  stars: number;
  /** Age in seconds of a gust crossing the palms from left to right; < 0 = none. */
  gust: number;
};

export const NO_EFFECTS: SkylineEffects = { shoot: [0, 0, 0, -1], beam: -1, stars: 1, gust: -1 };

/** How long a gust takes to cross the scene, in seconds; the palms settle over a few more. */
export const GUST_CROSSING = 2.4;
export const GUST_LIFE = GUST_CROSSING + 4.5;

const BACKGROUND: [number, number, number] = [4 / 255, 6 / 255, 11 / 255]; // #04060b
const GAIN = 1.7;
const CHURCH_W = 0.4;                 // facade width, scene units
const HOOVER_SCALE = 0.73;            // close view: Hoover looks smaller next to the church
const HOOVER_X = -0.325;

type Layout = {
  scale: number;
  origin: [number, number];
  dishX: number;
  dishScale: number;
  arcadeEnd: number;
  moon: [number, number, number, number];
  palms: number[][];                  // base x, base y, size, sway phase
  palmBack: number;
  sky: { x0: number; x1: number; y0: number; y1: number };
};

/**
 * Close view with the church centred. Laptop: the facade spans about 40% of the
 * width, Hoover to its left, the moon between them, the Dish small on the
 * foothills to the right, palms at several depths. Tall frames (phones): the
 * frame is just wide enough for Hoover, large palms in the top corners, the
 * Dish crops at the right edge, and the text sits below.
 */
function layoutFor(w: number, h: number): Layout {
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
      palms: [
        [-halfW - 0.02, (horizon - 0.06 * h) / scale - 0.95 * S, S, 1.3],
        [halfW + 0.02, (horizon - 0.1 * h) / scale - 0.95 * S, S, 2.2],
      ],
      palmBack: 0,
      sky: { x0: -halfW + 0.05, x1: halfW - 0.05, y0: top * 0.6, y1: top - 0.03 },
    };
  }
  const scale = Math.min((0.4 * w) / CHURCH_W, (0.7 * h) / 0.45);
  const horizon = h * 0.78;
  const halfW = w / 2 / scale, left = -halfW, right = halfW;
  const top = horizon / scale;
  return {
    scale, origin: [w / 2, horizon],
    dishX: 0.32, dishScale: 0.32, arcadeEnd: halfW + 0.1,
    moon: [-0.2, Math.min(0.43, top - 0.06), 0.03, 1.0],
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
  };
}

/**
 * Draws the Stanford night scene as halftone dots with WebGL. A small pass
 * paints the scene at one texel per dot, and a full-resolution pass draws the
 * dots. SkylineRenderer.create() returns null when WebGL is unavailable.
 */
export class SkylineRenderer {
  private gl: GL;
  private field: Program;
  private draw: Program;
  private buffer: WebGLBuffer;
  private fieldTex: WebGLTexture;
  private fbo: WebGLFramebuffer;

  private cellPx = 1;
  private cellCss = 1;
  private grid: [number, number] = [1, 1];
  private layout: Layout = layoutFor(1440, 900);
  private palms = new Float32Array(MAX_PALMS * 4);

  static create(canvas: HTMLCanvasElement): SkylineRenderer | null {
    const opts: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    };
    const gl =
      (canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl", opts) as WebGLRenderingContext | null);
    if (!gl) return null;
    try {
      return new SkylineRenderer(gl);
    } catch (error) {
      console.error("Skyline: WebGL setup failed", error);
      return null;
    }
  }

  private constructor(gl: GL) {
    this.gl = gl;
    this.field = this.link(FIELD_FRAG, [
      "uCell", "uOrigin", "uScale", "uTime", "uLayout", "uDepth", "uMoon", "uShoot", "uBeam",
      "uPalms", "uPalmCount", "uPalmBack", "uStars", "uGust",
    ]);
    this.draw = this.link(DRAW_FRAG, ["uField", "uGrid", "uCellPx", "uHeight", "uBg", "uGain"]);

    // One triangle that covers the viewport.
    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    this.fieldTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.fbo = gl.createFramebuffer()!;
  }

  /** Size in CSS px and the device pixel ratio to render at. */
  resize(cssW: number, cssH: number, dpr: number) {
    const { gl } = this;
    const w = Math.max(1, cssW), h = Math.max(1, cssH);
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));

    // Dots 5 CSS px apart, 4 on phones, on a grid that never moves. Whole
    // device pixels keep every dot the same shape.
    this.cellPx = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr));
    this.cellCss = this.cellPx / dpr;
    this.grid = [Math.ceil(canvas.width / this.cellPx), Math.ceil(canvas.height / this.cellPx)];

    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.grid[0], this.grid[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fieldTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.layout = layoutFor(w, h);
    this.palms.fill(0);
    this.layout.palms.slice(0, MAX_PALMS).forEach((pm, i) => this.palms.set(pm, i * 4));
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
    const { gl, layout: L } = this;
    if (gl.isContextLost()) return;
    const canvas = gl.canvas as HTMLCanvasElement;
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
    gl.uniform4f(f.uDepth, HOOVER_SCALE, L.dishScale, 0.19, 0);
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
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Pass 2: the dots, at full resolution.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    this.use(this.draw);
    const d = this.draw.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
    gl.uniform1i(d.uField, 0);
    gl.uniform2f(d.uGrid, this.grid[0], this.grid[1]);
    gl.uniform1f(d.uCellPx, this.cellPx);
    gl.uniform1f(d.uHeight, canvas.height);
    gl.uniform3fv(d.uBg, BACKGROUND);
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
    gl.deleteFramebuffer(this.fbo);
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
