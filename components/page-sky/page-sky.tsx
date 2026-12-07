"use client";

import { useEffect, useRef, useState } from "react";
import { gullAt, newGulls, type Gull, type Vec4 } from "@/components/skyline/flyers";
import { DRAW_FRAG, VERT } from "@/components/skyline/shaders";
import { skyDay, subscribeSkyMode } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { MAX_SKY_GULLS, SKY_FRAG } from "./shaders";

const FPS = 8;                         // the stars change slowly, so a few frames a second is plenty
const FPS_MOVING = 30;                 // smooth while a shooting star or a gull crosses
const SHOOT_EVERY: [number, number] = [10, 20];
const SHOOT_LIFE = 0.9;
const GULL_EVERY: [number, number] = [35, 60];   // calmer than the homepage
const HEADER_CLEAR = 72;               // CSS px kept clear for the page header
const RECHECK_MS = 60_000;
const NIGHT_PAPER: [number, number, number] = [4 / 255, 6 / 255, 11 / 255];
const DAY_PAPER: [number, number, number] = [5 / 255, 6 / 255, 12 / 255];

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

type GL = WebGLRenderingContext | WebGL2RenderingContext;

/**
 * The hero's sky behind forms and content, following the time at Stanford like
 * the hero (lib/sky-time.ts). Night: slowly twinkling stars and an occasional
 * shooting star. Golden hour: the warm sky, the sun low near the bottom right,
 * and now and then a gull, only at heights clear of every card (`sky-avoid`).
 * No moon or buildings, on the same fixed halftone grid. Decorative. Reduced
 * motion gets a still frame with no flyovers. Without WebGL it stays empty and
 * the page's dark background shows through.
 */
export function PageSky({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const opts: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
    const gl = (canvas.getContext("webgl2", opts) ?? canvas.getContext("webgl", opts)) as GL | null;
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error(gl.getShaderInfoLog(shader) ?? "shader compile failed");
      }
      return shader;
    };
    const link = (frag: string) => {
      const program = gl.createProgram()!;
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, frag));
      gl.linkProgram(program);
      return program;
    };
    let sky: WebGLProgram, draw: WebGLProgram;
    try {
      sky = link(SKY_FRAG);
      draw = link(DRAW_FRAG);
    } catch (error) {
      console.error("Page sky: WebGL setup failed", error);
      return;
    }
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer()!;
    const bindProgram = (program: WebGLProgram) => {
      gl.useProgram(program);
      const loc = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let size = { w: 0, h: 0, cellPx: 1, dpr: 1, cols: 1, rows: 1 };
    const cell = () => size.cellPx / size.dpr;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const cellPx = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr));   // the hero's dot spacing
      size = { w, h, cellPx, dpr, cols: Math.ceil(canvas.width / cellPx), rows: Math.ceil(canvas.height / cellPx) };
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size.cols, size.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    };

    // Shooting stars, scheduled on the sky's clock: start x, start y, angle (y down).
    let shoot: [number, number, number] | null = null;
    let shootStart = 0;
    let shootAt = between([1, 1.6]);                 // the first one within 2 s of opening the page
    const newShootingStar = (): [number, number, number] => {
      const goRight = Math.random() < 0.5;
      const angle = (goRight ? 0 : Math.PI) + (goRight ? 1 : -1) * (0.15 + Math.random() * 0.3);
      const x = size.w * (goRight ? 0.05 + Math.random() * 0.5 : 0.45 + Math.random() * 0.5);
      return [x, size.h * (0.05 + Math.random() * 0.45), angle];
    };
    const shootAge = () => (shoot && clock - shootStart <= SHOOT_LIFE ? clock - shootStart : -1);

    // Gulls by day, only at heights clear of the header and of every card.
    let gulls: Gull[] = [];
    let gullTime = between([6, 12]);
    const launchGulls = () => {
      const c = cell();
      const span = size.w < 640 ? 12 : 15;
      const reach = 0.6 * span * c + 2 * c;          // wing tips and the gentle rise and fall
      let bands: [number, number][] = [[HEADER_CLEAR + reach + 0.55 * span * c, size.h - reach]];
      for (const el of document.querySelectorAll(".sky-avoid")) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const top = r.top - reach, bottom = r.bottom + reach + 0.55 * span * c;   // a second gull flies a little higher
        bands = bands.flatMap(([a, b]): [number, number][] => {
          if (bottom <= a || top >= b) return [[a, b]];
          const out: [number, number][] = [];
          if (top > a) out.push([a, top]);
          if (bottom < b) out.push([bottom, b]);
          return out;
        });
      }
      bands = bands.filter(([a, b]) => b - a > c);
      if (!bands.length) return;                     // no clear sky right now; skip this one
      const total = bands.reduce((sum, [a, b]) => sum + b - a, 0);
      let pick = Math.random() * total;
      for (const [a, b] of bands) {
        if (pick <= b - a) {
          gulls.push(...newGulls(clock, { width: size.w, cell: c, y: a + pick, span, speed: Math.min(95, Math.max(45, size.w * 0.06)) }).slice(0, MAX_SKY_GULLS));
          return;
        }
        pick -= b - a;
      }
    };
    const gullData = new Float32Array(MAX_SKY_GULLS * 4);
    const liveGulls = (): Vec4[] => gulls.map((g) => gullAt(g, clock, size.w)).filter((g): g is Vec4 => g !== null);

    const render = (time: number, day: number, moving: boolean) => {
      if (gl.isContextLost()) return;
      const { w, h, cellPx, dpr, cols, rows } = size;
      const span = Math.max(w, h);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, cols, rows);
      bindProgram(sky);
      gl.uniform1f(gl.getUniformLocation(sky, "uCell"), cellPx / dpr);
      gl.uniform2f(gl.getUniformLocation(sky, "uSize"), w, h);
      gl.uniform1f(gl.getUniformLocation(sky, "uTime"), time % 3600);
      const age = moving ? shootAge() : -1;
      gl.uniform4f(gl.getUniformLocation(sky, "uShoot"), shoot?.[0] ?? 0, shoot?.[1] ?? 0, shoot?.[2] ?? 0, age);
      gl.uniform2f(gl.getUniformLocation(sky, "uStreak"), 1.05 * span, 0.16 * span);
      gl.uniform1f(gl.getUniformLocation(sky, "uDay"), day);
      gl.uniform3f(gl.getUniformLocation(sky, "uSun"), w * 0.84, h * 0.9, Math.min(22, Math.max(9, 0.014 * span)));
      gullData.fill(0);
      if (moving) liveGulls().slice(0, MAX_SKY_GULLS).forEach((g, i) => gullData.set(g, i * 4));
      gl.uniform4fv(gl.getUniformLocation(sky, "uGulls"), gullData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      bindProgram(draw);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(gl.getUniformLocation(draw, "uField"), 0);
      gl.uniform2f(gl.getUniformLocation(draw, "uGrid"), cols, rows);
      gl.uniform1f(gl.getUniformLocation(draw, "uCellPx"), cellPx);
      gl.uniform1f(gl.getUniformLocation(draw, "uHeight"), canvas.height);
      gl.uniform3f(gl.getUniformLocation(draw, "uBg"), ...(NIGHT_PAPER.map((v, i) => v + (DAY_PAPER[i] - v) * day) as [number, number, number]));
      gl.uniform1f(gl.getUniformLocation(draw, "uGain"), 1.7);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const drawStill = () => render(clock, skyDay(reducedMotion.matches), false);

    let raf = 0, last = 0, clock = 0;
    const animating = () => !document.hidden && !reducedMotion.matches;
    const loop = (now: number) => {
      raf = 0;
      if (!animating()) { last = 0; return; }
      raf = requestAnimationFrame(loop);
      const fps = shootAge() >= 0 || gulls.length ? FPS_MOVING : FPS;
      if (last && now - last < 1000 / fps - 2) return;
      if (last) clock += Math.min(now - last, 250) / 1000;
      last = now;
      const day = skyDay();
      if (clock >= shootAt) {
        if (day < 0.5) {
          shoot = newShootingStar();
          shootStart = clock;
        }
        shootAt = clock + between(SHOOT_EVERY);
      }
      if (clock >= gullTime) {
        if (day >= 0.5) launchGulls();
        gullTime = clock + between(GULL_EVERY);
      }
      gulls = gulls.filter((g) => gullAt(g, clock, size.w) !== null);
      render(clock, day, true);
    };
    const start = () => { if (!raf && animating()) raf = requestAnimationFrame(loop); };

    resize();
    drawStill();
    setReady(true);
    start();

    let resizeRaf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => { resize(); drawStill(); });
    });
    observer.observe(canvas);
    const onVisibility = () => start();
    const onMotion = () => (reducedMotion.matches ? drawStill() : start());
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    const unsubscribe = subscribeSkyMode(() => (animating() ? start() : drawStill()));
    const recheck = window.setInterval(() => {
      if (!animating() && !document.hidden) drawStill();
    }, RECHECK_MS);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
      unsubscribe();
      window.clearInterval(recheck);
      if (!gl.isContextLost()) {
        gl.deleteProgram(sky);
        gl.deleteProgram(draw);
        gl.deleteBuffer(buffer);
        gl.deleteTexture(tex);
        gl.deleteFramebuffer(fbo);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("transition-opacity duration-700", ready ? "opacity-100" : "opacity-0", className)}
    />
  );
}
