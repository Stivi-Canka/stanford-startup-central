// The backdrop's WebGL renderer: the field pass (one texel per dot) into a
// texture, then the muted dot pass to the canvas (shaders.ts). Sizes follow
// the homepage's renderer exactly (components/skyline/renderer.ts), so the
// dots fall on the same grid. In settled masthead form, both passes scissor
// to the masthead band [0, H] to save fragment work.

import { createContext, maxCanvasSide, type GL } from "@/components/skyline/gl";
import { VERT } from "@/components/skyline/glsl";
import { cappedDpr } from "@/components/skyline/still";
import type { PlacedPalm, SkylinePose, Vec4 } from "./layout";
import { GAIN, mastheadCalmEnd, paperAt, type Mute } from "./palette";
import { BACKDROP_DRAW_FRAG, backdropFieldFrag, MAX_BACKDROP_PALMS } from "./shaders";

type Program = { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** What one frame shows. */
export type BackdropFrame = {
  /** 0 = night .. 1 = golden hour. */
  day: number;
  /** The palms' sway clock, s (already slowed). */
  time: number;
  /** Horizon y from top of viewport, CSS px. */
  horizon: number;
  /** Faint halftone Stanford skyline silhouette standing on the horizon. */
  skyline: SkylinePose;
  palms: PlacedPalm[];
  /** Palm silhouette lift: 0 on home, ~0.62 on masthead, 1 on card. */
  palmLift: number;
  /** 1 in masthead form (calms golden-hour lower-left text zone), 0 elsewhere. */
  mastheadCalm: number;
  /** Moon x, y and sun x, y (CSS px), for the palms' rims. */
  lights: Vec4;
  /** Golden hour's sun: x, y, radius (CSS px). */
  sun: [number, number, number];
  mute: Mute;
  /** Optional masthead band bottom in CSS px; when set, scissor both passes to [0, scissorBottom]. */
  scissorBottom?: number | null;
};

export type BackdropSize = { w: number; h: number; dpr: number; cellPx: number; cell: number; cols: number; rows: number };

const FIELD_UNIFORMS = [
  "uCell",
  "uSize",
  "uHorizon",
  "uDay",
  "uSun",
  "uGlow",
  "uTime",
  "uPalmId",
  "uPalmAt",
  "uPalmDepth",
  "uPalmCount",
  "uPalmLift",
  "uCalm",
  "uLights",
  "uSkyline",
  "uSkylineFade",
];
const DRAW_UNIFORMS = ["uField", "uGrid", "uCellPx", "uHeight", "uBg", "uGain", "uMute", "uInk", "uTextCalm"];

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

export class BackdropRenderer {
  readonly gl: GL;
  /** Only a software context was available (see createContext): good for still frames, not animation. */
  readonly software: boolean;
  size: BackdropSize = { w: 1, h: 1, dpr: 1, cellPx: 5, cell: 5, cols: 1, rows: 1 };

  private light: boolean;
  private field: Program;
  private draw: Program;
  private buffer: WebGLBuffer;
  private tex: WebGLTexture;
  private fbo: WebGLFramebuffer;
  private maxSide: number;
  private attached = false;
  private palmId = new Float32Array(MAX_BACKDROP_PALMS * 4);
  private palmAt = new Float32Array(MAX_BACKDROP_PALMS * 4);
  private palmDepth = new Float32Array(MAX_BACKDROP_PALMS);

  /** A renderer, or null without WebGL or if setup fails. `light`: one sample per dot instead of four. */
  static create(canvas: HTMLCanvasElement, light: boolean): BackdropRenderer | null {
    const context = createContext(canvas);
    if (!context) return null;
    try {
      return new BackdropRenderer(context.gl, context.software, light || context.software);
    } catch (error) {
      console.warn("Backdrop: WebGL setup failed", error);
      return null;
    }
  }

  /**
   * Like `create`, but lets the GPU compile and link the shaders off the main
   * thread (KHR_parallel_shader_compile) and resolves once they are ready, so
   * setting up never stalls the page. Without the extension it is `create`.
   * Resolves null without WebGL, if setup fails, or if `cancelled()` turns true.
   */
  static async prepare(canvas: HTMLCanvasElement, light: boolean, cancelled = () => false): Promise<BackdropRenderer | null> {
    const context = createContext(canvas);
    if (!context) return null;
    const { gl, software } = context;
    const lit = light || software;
    const ext = gl.getExtension("KHR_parallel_shader_compile");
    if (!ext) {
      try {
        return new BackdropRenderer(gl, software, lit);
      } catch (error) {
        console.warn("Backdrop: WebGL setup failed", error);
        return null;
      }
    }
    const pending = [startLink(gl, backdropFieldFrag(!lit), FIELD_UNIFORMS), startLink(gl, BACKDROP_DRAW_FRAG, DRAW_UNIFORMS)];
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
      return new BackdropRenderer(gl, software, lit, { field, draw });
    } catch (error) {
      drop();
      console.warn("Backdrop: WebGL setup failed", error);
      return null;
    }
  }

  private constructor(gl: GL, software: boolean, light: boolean, programs?: { field: Program; draw: Program }) {
    this.gl = gl;
    this.software = software;
    this.light = light;
    this.maxSide = maxCanvasSide(gl);
    this.field = programs?.field ?? this.link(backdropFieldFrag(!light), FIELD_UNIFORMS);
    this.draw = programs?.draw ?? this.link(BACKDROP_DRAW_FRAG, DRAW_UNIFORMS);
    // One triangle that covers the viewport.
    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.fbo = gl.createFramebuffer()!;
  }

  get isLight() {
    return this.light;
  }

  /** Switch to one sample per dot (light) or back to four. */
  setLight(light: boolean) {
    if (light === this.light) return;
    const next = this.link(backdropFieldFrag(!light), FIELD_UNIFORMS);
    this.gl.deleteProgram(this.field.program);
    this.field = next;
    this.light = light;
  }

  /**
   * Size in CSS px and the device pixel ratio wanted: the homepage's rules
   * (cappedDpr; dots 5 CSS px apart, 4 under 640px, in whole device pixels).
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
    const cellPx = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr));
    const cols = Math.ceil(gl.drawingBufferWidth / cellPx), rows = Math.ceil(gl.drawingBufferHeight / cellPx);
    if (!this.attached || cols !== this.size.cols || rows !== this.size.rows) {
      this.attached = true;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    this.size = { w, h, dpr, cellPx, cell: cellPx / dpr, cols, rows };
  }

  render(frame: BackdropFrame) {
    const { gl, size } = this;
    if (gl.isContextLost()) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);

    const scissored = frame.scissorBottom != null && frame.scissorBottom < size.h;
    const bandPx = scissored
      ? Math.min(gl.drawingBufferHeight, Math.ceil((frame.scissorBottom! / size.h) * gl.drawingBufferHeight) + size.cellPx)
      : gl.drawingBufferHeight;
    const bandRows = scissored ? Math.min(size.rows, Math.floor(bandPx / size.cellPx) + 1) : size.rows;

    // Pass 1: sky, faint Stanford skyline silhouette, and palms, one texel per dot.
    // Note: FBO row 0 (bottom in GL coords) stores screen top y = 0, so scissoring
    // rows [0, bandRows) renders only the masthead band.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, size.cols, size.rows);
    if (scissored) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, size.cols, bandRows);
    } else {
      gl.disable(gl.SCISSOR_TEST);
    }
    this.use(this.field);
    const f = this.field.u;
    gl.uniform1f(f.uCell, size.cell);
    gl.uniform2f(f.uSize, size.w, size.h);
    gl.uniform1f(f.uHorizon, frame.horizon);
    gl.uniform1f(f.uDay, Math.min(1, Math.max(0, frame.day)));
    gl.uniform3f(f.uSun, frame.sun[0], frame.sun[1], frame.sun[2]);
    gl.uniform1f(f.uGlow, frame.mute.glow);
    gl.uniform1f(f.uTime, frame.time % 3600);
    const palms = frame.palms.slice(0, MAX_BACKDROP_PALMS);
    this.palmId.fill(0);
    this.palmAt.fill(0);
    this.palmDepth.fill(0);
    palms.forEach((p, i) => {
      this.palmId.set(p.id, i * 4);
      this.palmAt.set(p.at, i * 4);
      this.palmDepth[i] = p.depth;
    });
    gl.uniform4fv(f.uPalmId, this.palmId);
    gl.uniform4fv(f.uPalmAt, this.palmAt);
    gl.uniform1fv(f.uPalmDepth, this.palmDepth);
    gl.uniform1f(f.uPalmCount, palms.length);
    gl.uniform1f(f.uPalmLift, frame.palmLift);
    gl.uniform1f(f.uCalm, frame.mastheadCalm);
    gl.uniform4f(f.uLights, frame.lights[0], frame.lights[1], frame.lights[2], frame.lights[3]);
    gl.uniform4f(f.uSkyline, frame.skyline.cx, frame.skyline.y, frame.skyline.scale, frame.skyline.alpha);
    gl.uniform2f(f.uSkylineFade, frame.skyline.fadeLeft[0], frame.skyline.fadeLeft[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Pass 2: the muted dots, at full resolution. The drawing buffer can be
    // smaller than the canvas if the browser had to cap it.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    const bg = paperAt(frame.mute, frame.day);
    if (scissored) {
      // Fast-clear below the masthead band to the dark sky paper, then shade only [0, H].
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(bg[0], bg[1], bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, gl.drawingBufferHeight - bandPx, gl.drawingBufferWidth, bandPx);
    } else {
      gl.disable(gl.SCISSOR_TEST);
    }
    this.use(this.draw);
    const d = this.draw.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(d.uField, 0);
    gl.uniform2f(d.uGrid, size.cols, size.rows);
    gl.uniform1f(d.uCellPx, size.cellPx);
    gl.uniform1f(d.uHeight, gl.drawingBufferHeight);
    gl.uniform3f(d.uBg, bg[0], bg[1], bg[2]);
    gl.uniform1f(d.uGain, GAIN);
    gl.uniform3f(d.uMute, frame.mute.sat, frame.mute.lift, frame.mute.knee);
    gl.uniform2f(d.uInk, frame.mute.inkLo, frame.mute.inkHi);
    gl.uniform4f(
      d.uTextCalm,
      gl.drawingBufferWidth,
      (frame.horizon / size.h) * gl.drawingBufferHeight,
      mastheadCalmEnd(size.w),
      frame.mastheadCalm,
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (scissored) gl.disable(gl.SCISSOR_TEST);
  }

  /** Waits for the GPU to finish (one pixel read back): for the ?debug=sky timing only. */
  finish() {
    const { gl } = this;
    if (gl.isContextLost()) return;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  dispose() {
    const { gl } = this;
    if (gl.isContextLost()) return;
    gl.deleteProgram(this.field.program);
    gl.deleteProgram(this.draw.program);
    gl.deleteBuffer(this.buffer);
    gl.deleteTexture(this.tex);
    gl.deleteFramebuffer(this.fbo);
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
