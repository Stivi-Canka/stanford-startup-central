"use client";

import { useEffect, useRef, useState } from "react";
import { gullAt, newGulls, type Gull, type Vec4 } from "@/components/skyline/flyers";
import { createContext, GUST_CROSSING, GUST_LIFE, maxCanvasSide } from "@/components/skyline/renderer";
import { BACKDROP, type SceneMode } from "@/components/skyline/scene-mode";
import { DRAW_FRAG, VERT } from "@/components/skyline/shaders";
import { createSkyDebug, describeGl } from "@/components/skyline/debug";
import { cappedDpr, drawStill, type StillScene } from "@/components/skyline/still";
import { getSkyView, skyDay, subscribeSkyMode, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { MAX_SKY_GULLS, MAX_SKY_PALMS, SKY_FRAG } from "./shaders";

const FPS = 8;                         // the stars change slowly, so a few frames a second is plenty
const FPS_PALMS = 15;                  // enough for the palms' slow sway
const FPS_MOVING = 30;                 // smooth while a shooting star or a gull crosses
const GUST_EVERY: [number, number] = [20, 30];
const SHOOT_EVERY: [number, number] = [10, 20];
const SHOOT_LIFE = 0.9;
const GULL_EVERY: [number, number] = [35, 60];   // calmer than the homepage
const HEADER_CLEAR = 72;               // CSS px kept clear for the page header
const RECHECK_MS = 60_000;
const RESTORE_WAIT_MS = 2000;
const NIGHT_PAPER: [number, number, number] = [4 / 255, 6 / 255, 11 / 255];
const DAY_PAPER: [number, number, number] = [5 / 255, 6 / 255, 12 / 255];

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

/** Where golden hour's sun sits: low near the bottom right. */
const sunFor = (w: number, h: number): [number, number, number] => [w * 0.84, h * 0.9, Math.min(22, Math.max(9, 0.014 * Math.max(w, h)))];

/**
 * Palms framing the page's edges, in scene units (h CSS px each, y up from the
 * bottom edge, x = 0 at the centre), far to near. They stand at the sides, so
 * the middle, where the form card sits, stays calm: on wide screens two each
 * side reaching at most about a fifth of the width in; on phones and tall
 * screens one in each bottom corner, below the card.
 */
function palmsFor(w: number, h: number): number[][] {
  const S = h;
  // A palm by where its crown is (CSS px from the top left) and its frond length.
  const palm = (x: number, crownY: number, reach: number, phase: number) => {
    const size = reach / (0.3 * S);
    return [(x - w / 2) / S, (h - crownY) / S - 0.95 * size, size, phase];
  };
  if (w < 640 || w / h < 0.9) {
    const reach = Math.min(0.36 * w, 0.2 * h);
    return [palm(0, 0.88 * h, reach, 1.3), palm(w, 0.83 * h, reach * 1.1, 2.2)];
  }
  return [
    palm(0.13 * w, 0.62 * h, Math.min(0.14 * h, 0.09 * w), 3.7),
    palm(0.88 * w, 0.64 * h, Math.min(0.13 * h, 0.085 * w), 4.6),
    palm(0.035 * w, 0.4 * h, Math.min(0.25 * h, 0.16 * w), 1.3),
    palm(0.965 * w, 0.34 * h, Math.min(0.27 * h, 0.17 * w), 2.2),
  ];
}

/**
 * The hero's sky behind forms and content, following the time at Stanford like
 * the hero (lib/sky-time.ts). Night: slowly twinkling stars and an occasional
 * shooting star. Golden hour: the warm sky, the sun low near the bottom right,
 * and now and then a gull, only at heights clear of every card (`sky-avoid`).
 * With `palms`, the hero's palms sway at the edges, with a gust every 20-30 s.
 * No moon or buildings, on the same fixed halftone grid. Decorative. Reduced
 * motion gets a still frame with no flyovers or sway. It's never blank: without
 * WebGL (or if it fails or is lost) a 2D canvas shows a still of the sky
 * (components/skyline/still.ts), and failing that a gradient in its colours.
 */
export function PageSky({ className, palms = false }: { className?: string; palms?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<SceneMode>("loading");
  const [view, setView] = useState<SkyView>("night");

  useEffect(() => {
    const canvas = canvasRef.current;
    const stillCanvas = stillRef.current;
    if (!canvas || !stillCanvas) return;

    // The static fallback: the 2D still, or failing that the gradient.
    let disposed = false;
    const showFallback = () => {
      const current = getSkyView();
      setView(current);
      const { width: w, height: h } = stillCanvas.getBoundingClientRect();
      const scene: StillScene = { view: current, sun: sunFor(w, h) };
      let ok = false;
      try {
        ok = drawStill(stillCanvas, scene, w, h);
      } catch (error) {
        console.error("Page sky: still frame failed", error);
      }
      if (!disposed) setMode(ok ? "still" : "backdrop");
    };
    const fallbackOnly = () => {
      showFallback();
      const redraw = () => showFallback();
      const observer = new ResizeObserver(redraw);
      observer.observe(stillCanvas);
      const unsubscribe = subscribeSkyMode(redraw);
      const recheck = window.setInterval(redraw, RECHECK_MS);
      return () => {
        disposed = true;
        observer.disconnect();
        unsubscribe();
        window.clearInterval(recheck);
      };
    };

    const context = createContext(canvas);
    if (!context) return fallbackOnly();
    const { gl } = context;
    // A software-only context can draw the sky, but not keep up: still frames only.
    const software = context.software;
    const maxSide = maxCanvasSide(gl);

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
      console.warn("Page sky: WebGL setup failed; showing the still frame.", error);
      return fallbackOnly();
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
      const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
      // Capped so the canvas stays within the browser's and the GPU's limits.
      const dpr = cappedDpr(w, h, Math.min(window.devicePixelRatio || 1, 2), maxSide);
      const W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      const cellPx = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr));   // the hero's dot spacing
      size = { w, h, cellPx, dpr, cols: Math.ceil(gl.drawingBufferWidth / cellPx), rows: Math.ceil(gl.drawingBufferHeight / cellPx) };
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

    // Gusts crossing the palms, scheduled on the sky's clock.
    let gustStart = -100;
    let gustAt = between([6, 12]);
    const palmData = new Float32Array(MAX_SKY_PALMS * 4);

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
      gl.uniform3f(gl.getUniformLocation(sky, "uSun"), ...sunFor(w, h));
      gullData.fill(0);
      if (moving) liveGulls().slice(0, MAX_SKY_GULLS).forEach((g, i) => gullData.set(g, i * 4));
      gl.uniform4fv(gl.getUniformLocation(sky, "uGulls"), gullData);
      // Palms, lit at night from the upper left and by day from the sun.
      const layout = palms ? palmsFor(w, h).slice(0, MAX_SKY_PALMS) : [];
      palmData.fill(0);
      layout.forEach((pm, i) => palmData.set(pm, i * 4));
      gl.uniform1f(gl.getUniformLocation(sky, "uScale"), h);
      gl.uniform4fv(gl.getUniformLocation(sky, "uPalms"), palmData);
      gl.uniform1f(gl.getUniformLocation(sky, "uPalmCount"), layout.length);
      const half = w / 2 / h;
      const gustAge = moving && time - gustStart <= GUST_LIFE ? time - gustStart : -1;
      gl.uniform3f(gl.getUniformLocation(sky, "uGust"), gustAge, -half - 0.15, (2 * half + 0.3) / GUST_CROSSING);
      const [sunX, sunY] = sunFor(w, h);
      gl.uniform4f(gl.getUniformLocation(sky, "uLights"), -1.2 * half, 1.2, (sunX - w / 2) / h, (h - sunY) / h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      bindProgram(draw);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(gl.getUniformLocation(draw, "uField"), 0);
      gl.uniform2f(gl.getUniformLocation(draw, "uGrid"), cols, rows);
      gl.uniform1f(gl.getUniformLocation(draw, "uCellPx"), cellPx);
      gl.uniform1f(gl.getUniformLocation(draw, "uHeight"), gl.drawingBufferHeight);
      gl.uniform3f(gl.getUniformLocation(draw, "uBg"), ...(NIGHT_PAPER.map((v, i) => v + (DAY_PAPER[i] - v) * day) as [number, number, number]));
      gl.uniform1f(gl.getUniformLocation(draw, "uGain"), 1.7);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // If anything goes wrong with WebGL, switch to the still frame for good.
    let failed = false;
    const fail = (why: string, error?: unknown) => {
      if (failed) return;
      failed = true;
      console.warn(`Page sky: ${why}; showing the still frame.`, error ?? "");
      cancelAnimationFrame(raf);
      raf = 0;
      showFallback();
    };
    const drawStillFrame = () => {
      if (failed) {
        showFallback();
        return;
      }
      try {
        render(clock, skyDay(reducedMotion.matches), false);
      } catch (error) {
        fail("drawing failed", error);
      }
    };

    let raf = 0, last = 0, clock = 0;
    const animating = () => !failed && !software && !document.hidden && !reducedMotion.matches;

    // ?debug=sky: an on-screen readout of what's running (components/skyline/debug.ts).
    const debug = createSkyDebug("page sky");
    const reportTimer = debug
      ? window.setInterval(() => {
          debug.set("mode", failed ? "2D still" : animating() ? "WebGL animating" : "WebGL still frame");
          debug.set("webgl", describeGl(gl));
          debug.set("software webgl", software);
          debug.set("prefers-reduced-motion", reducedMotion.matches ? "REDUCE (animation off)" : "no");
          debug.set("palms", palms);
        }, 1000)
      : 0;
    const loop = (now: number) => {
      raf = 0;
      if (!animating()) { last = 0; return; }
      raf = requestAnimationFrame(loop);
      const fps = shootAge() >= 0 || gulls.length ? FPS_MOVING : palms ? FPS_PALMS : FPS;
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
      if (palms && clock >= gustAt) {
        gustStart = clock;
        gustAt = clock + between(GUST_EVERY);
      }
      try {
        render(clock, day, true);
        debug?.frame();
      } catch (error) {
        fail("animation failed", error);
      }
    };
    const start = () => { if (!raf && animating()) raf = requestAnimationFrame(loop); };

    // The first frame is drawn right away, before any resize or visibility event.
    try {
      resize();
    } catch (error) {
      fail("resizing failed", error);
    }
    drawStillFrame();
    if (!failed) setMode("live");
    start();

    let resizeRaf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (!failed) {
          try {
            resize();
          } catch (error) {
            fail("resizing failed", error);
          }
        }
        drawStillFrame();
      });
    });
    observer.observe(canvas);
    const onVisibility = () => start();
    const onMotion = () => (reducedMotion.matches ? drawStillFrame() : start());
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    const unsubscribe = subscribeSkyMode(() => (animating() ? start() : drawStillFrame()));
    const recheck = window.setInterval(() => {
      if (!animating() && !document.hidden) drawStillFrame();
    }, RECHECK_MS);

    // Phones may drop the context in the background. The page sky has no restore
    // path of its own, so a lost context that doesn't come back soon shows the still.
    let restoreTimer = 0;
    const onLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      restoreTimer = window.setTimeout(() => fail("WebGL context lost"), RESTORE_WAIT_MS);
    };
    const onRestored = () => {
      window.clearTimeout(restoreTimer);
      fail("WebGL context was reset");
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    return () => {
      disposed = true;
      window.clearInterval(reportTimer);
      debug?.dispose();
      window.clearTimeout(restoreTimer);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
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
  }, [palms]);

  return (
    <div aria-hidden="true" className={cn("overflow-hidden", className)} data-scene={mode}>
      {mode === "backdrop" && <div className="absolute inset-0" style={{ background: BACKDROP.sky[view] }} />}
      <canvas
        ref={stillRef}
        className={cn("absolute inset-0 h-full w-full transition-opacity duration-700", mode === "still" ? "opacity-100" : "opacity-0")}
      />
      <canvas
        ref={canvasRef}
        className={cn("absolute inset-0 h-full w-full transition-opacity duration-700", mode === "live" ? "opacity-100" : "opacity-0")}
      />
    </div>
  );
}
