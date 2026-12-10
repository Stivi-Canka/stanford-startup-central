"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createSkyDebug, describeGl } from "@/components/skyline/debug";
import type { SceneMode } from "@/components/skyline/scene-mode";
import { cappedDpr, isTouchDevice } from "@/components/skyline/still";
import { skyDay, subscribeSkyMode } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { gutterPalms, lightsAt, placePalms, sunFor, SWAY_SPEED, type GutterPalm } from "./layout";
import { muteFromUrl } from "./palette";
import { BackdropRenderer } from "./renderer";
import { createStillPainter } from "./still";

const FPS = 15;                        // the palms' slow sway needs no more
const SETTLE_MS = 480;                 // the palms' glide between the homepage and the gutters
const FADE_MS = 1300;                  // a day/night switch fades over 1.2 s (lib/sky-time.ts)
const STILL_TIME = 4.5;                // the moment still frames show (the sway clock starts here)
const RECHECK_MS = 60_000;             // a static frame follows Stanford time this often
const PAUSE_CHECK_MS = 500;            // how often a paused sway looks for its dialog or menu closing
const RESTORE_WAIT_MS = 2000;          // a lost context that isn't back by then gets the 2D still
const IDLE_TIMEOUT_MS = 1500;          // under the homepage, set up within this long
const STILL_DEBOUNCE_MS = 120;
const FIRST_LOAD_MS = 2500;            // the homepage arriving this soon after load is the first page, not a navigation
const PAUSE_SELECTOR = "dialog[open], [data-backdrop-pause]";

// The homepage's presence: while a BackdropHome is mounted, the backdrop sits
// under the homepage's own scene, which covers it, so it doesn't animate.
let homeCount = 0;
const homeListeners = new Set<() => void>();
const notifyHome = () => homeListeners.forEach((listener) => listener());

/**
 * Rendered by the homepage. While it's mounted the backdrop waits under the
 * homepage's scene, paused, with its palms where the scene's edge palms stand;
 * when it unmounts (a navigation away) they settle into the side gutters. A
 * layout effect, so the backdrop knows before its own effects run.
 */
export function BackdropHome(): null {
  useLayoutEffect(() => {
    homeCount++;
    notifyHome();
    return () => {
      homeCount--;
      notifyHome();
    };
  }, []);
  return null;
}

// cubic-bezier(0.4, 0, 0.2, 1), solved for x by bisection.
const bezier = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
function easeStandard(x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 24; i++) {
    const v = bezier(t, 0.4, 0.2);
    if (Math.abs(v - x) < 1e-5) break;
    if (v < x) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return bezier(t, 0, 1);
}

/**
 * The sky behind every page (DESIGN.md §4): the homepage's night or golden
 * hour, muted, as halftone dots on the homepage's grid, with dim palms in the
 * side gutters. Mounted once in the root layout, so it persists across
 * navigations. Decorative.
 *
 * Cheap: drawn once per resize or day/night change; only the palms move, at
 * 15 frames a second, and nothing is drawn while the tab is hidden, under the
 * homepage, with reduced motion, without gutter palms, or while a dialog or
 * menu (`dialog[open]`, `[data-backdrop-pause]`) covers the page. Late frames
 * step it down: standard resolution, one sample per dot, then a still frame.
 *
 * Never blank: until it draws (and if nothing can), the page's CSS gradient
 * shows through. Without WebGL, if it fails, or if the context is lost for
 * 2 s, a 2D canvas shows a still of the same sky and palms (still.ts);
 * `?backdrop=still` forces that path. `?debug=sky` shows what's running.
 */
export function Backdrop() {
  const glRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<SceneMode>("loading");

  useEffect(() => {
    const canvas = glRef.current;
    const stillCanvas = stillRef.current;
    if (!canvas || !stillCanvas) return;

    const forceStill = new URLSearchParams(window.location.search).get("backdrop") === "still";
    const mute = muteFromUrl();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touch = isTouchDevice();
    const mountedAt = performance.now();

    let disposed = false;
    let home = homeCount > 0;
    let leftHome = false;            // the visitor has left the homepage at least once
    let started = false;             // set up (WebGL or the 2D still)
    let renderer: BackdropRenderer | null = null;
    let still: ReturnType<typeof createStillPainter> | null = null;
    let lastError = "";
    let size = { w: 0, h: 0 };
    let applied = { w: 0, h: 0, dpr: 0 };
    let palms: GutterPalm[] = [];
    // The settle: 0 = the homepage's edge palms, 1 = in the gutters.
    let s = home ? 0 : 1;
    let settle: { from: number; to: number; start: number } | null = null;
    let clock = STILL_TIME;
    let raf = 0;
    let lastFrame = 0;
    let fadeUntil = 0;
    let overlay = false;
    let dprCap = 2;
    let slowFrames = 0;
    let tooSlow = false;
    let startedAt = 0;
    let lastDay = -1;
    let renderMs = 0;
    let stillMs = 0;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      size = { w: Math.max(1, rect.width), h: Math.max(1, rect.height) };
    };

    // Why the palms aren't swaying right now, or null if they should be.
    const blockedBy = (): string | null => {
      if (!renderer) return still ? "2D still" : started ? "nothing can draw (CSS gradient)" : "not set up";
      if (document.hidden) return "tab hidden";
      if (home) return "under the homepage";
      if (reducedMotion.matches) return "reduced motion";
      if (renderer.software) return "software WebGL";
      if (tooSlow) return "too slow";
      if (!palms.length) return "no gutter palms";
      if (overlay) return "dialog or menu open";
      return null;
    };

    // ?debug=sky: an on-screen readout of what's running.
    const debug = createSkyDebug("backdrop");
    const report = () => {
      if (!debug) return;
      const busy = settle !== null || performance.now() < fadeUntil;
      const paused = blockedBy();
      debug.set("mode", renderer ? "WebGL" : still ? "2D still" : started ? "CSS gradient" : "waiting");
      debug.set("webgl", renderer ? describeGl(renderer.gl) : "none");
      debug.set("software webgl", renderer?.software ?? false);
      debug.set("light (1 sample/dot)", renderer?.isLight ?? false);
      debug.set("prefers-reduced-motion", reducedMotion.matches ? "REDUCE (animation off)" : "no");
      debug.set("home", home);
      debug.set("palms", palms.length);
      debug.set("fps target", busy ? "every frame (settle or fade)" : paused ? 0 : FPS);
      debug.set("settle", settle ? `${s.toFixed(2)} -> ${settle.to}` : s.toFixed(2));
      debug.set("paused", paused ?? "no");
      debug.set("too slow", tooSlow);
      debug.set("dpr", `${window.devicePixelRatio} (cap ${dprCap})`);
      debug.set("canvas", renderer ? `${canvas.width}x${canvas.height} for ${Math.round(size.w)}x${Math.round(size.h)} css, cell ${renderer.size.cell.toFixed(2)}` : "-");
      debug.set(renderer ? "frame ms (gpu waited)" : "still ms", (renderer ? renderMs : stillMs).toFixed(2));
      if (lastError) debug.set("last error", lastError);
    };
    const reportTimer = debug ? window.setInterval(report, 1000) : 0;

    // The 2D still: the sky and the palms in the gutters, at a fixed moment.
    const drawStill = () => {
      if (!still || disposed) return;
      measure();
      const { w, h } = size;
      const dpr = cappedDpr(w, h, Math.min(window.devicePixelRatio || 1, 2));
      const cell = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr)) / dpr;
      palms = gutterPalms(w, h, cell);
      const day = skyDay(true);
      let ok = false;
      try {
        const t0 = performance.now();
        ok = still.draw({ w, h, day, time: STILL_TIME * SWAY_SPEED, palms: placePalms(palms, 1), lights: lightsAt(w, h, 1), sun: sunFor(w, h), mute });
        stillMs = performance.now() - t0;
        lastDay = day;
      } catch (error) {
        console.error("Backdrop: still frame failed", error);
        lastError = `still: ${error instanceof Error ? error.message : String(error)}`;
      }
      if (!ok) {
        // Nothing can draw: the CSS gradient underneath shows.
        still.release();
        still = null;
      }
      if (!disposed) setMode(ok ? "still" : "backdrop");
    };
    const startStill = () => {
      still = createStillPainter(stillCanvas);
      drawStill();
    };
    const fail = (why: string, error?: unknown) => {
      if (!renderer) return;
      console.warn(`Backdrop: ${why}; showing the still frame.`, error ?? "");
      lastError = `${why}${error instanceof Error ? `: ${error.message}` : ""}`;
      cancelAnimationFrame(raf);
      raf = 0;
      settle = null;
      renderer.dispose();
      renderer = null;
      startStill();
    };

    // One WebGL frame at the current settle and sway.
    const draw = (instant = reducedMotion.matches) => {
      if (!renderer || disposed) return;
      const { w, h } = size;
      try {
        const t0 = debug ? performance.now() : 0;
        const day = skyDay(instant);
        renderer.render({
          day,
          time: clock * SWAY_SPEED,
          palms: placePalms(palms, s),
          lights: lightsAt(w, h, s),
          sun: sunFor(w, h),
          mute,
        });
        lastDay = day;
        if (debug) {
          renderer.finish();
          renderMs = renderMs ? renderMs * 0.9 + (performance.now() - t0) * 0.1 : performance.now() - t0;
          debug.frame();
        }
      } catch (error) {
        fail("drawing failed", error);
      }
    };

    const applySize = () => {
      measure();
      if (!renderer) return;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      if (applied.w === size.w && applied.h === size.h && applied.dpr === dpr) return;
      try {
        renderer.resize(size.w, size.h, dpr);
        applied = { w: size.w, h: size.h, dpr };
      } catch (error) {
        fail("resizing failed", error);
        return;
      }
      palms = gutterPalms(size.w, size.h, renderer.size.cell);
    };

    // Frames that keep arriving late step the work down (as the homepage's
    // scene does): standard resolution, one sample per dot, then a still frame.
    const judge = (interval: number, now: number) => {
      if (now - startedAt < 3000) return;    // ignore the busy first moments
      const late = interval > (1000 / FPS) * 1.8 + 10;
      slowFrames = late ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames < 40 || !renderer) return;
      slowFrames = 0;
      if (dprCap > 1 && (window.devicePixelRatio || 1) > 1) {
        dprCap = 1;
        applySize();
      } else if (!renderer.isLight) {
        try {
          renderer.setLight(true);
        } catch (error) {
          fail("switching to light mode failed", error);
        }
      } else {
        console.info("Backdrop: frames too slow; showing a still frame.");
        tooSlow = true;
      }
    };

    // The loop: every frame while the palms settle or the sky fades between
    // day and night, else 15 fps while the palms sway, else nothing.
    const loop = (now: number) => {
      raf = 0;
      if (!renderer || disposed) return;
      const busy = settle !== null || now < fadeUntil;
      const sway = blockedBy() === null;
      if (!busy && !sway) {
        lastFrame = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      if (!busy && lastFrame && now - lastFrame < 1000 / FPS - 2) return;
      if (sway) {
        overlay = document.querySelector(PAUSE_SELECTOR) !== null;
        if (overlay && !busy) {
          cancelAnimationFrame(raf);
          raf = 0;
          lastFrame = 0;
          return;
        }
        if (lastFrame && !overlay) {
          if (!busy) judge(now - lastFrame, now);
          clock += Math.min(now - lastFrame, 100) / 1000;
        }
      }
      lastFrame = now;
      if (settle) {
        const k = Math.min(1, (now - settle.start) / SETTLE_MS);
        s = settle.from + (settle.to - settle.from) * easeStandard(k);
        if (k >= 1) settle = null;
      }
      draw();
    };
    const start = () => {
      if (!raf && renderer && !disposed) raf = requestAnimationFrame(loop);
    };

    // Glide the palms to `to` (1: into the gutters, 0: out to the homepage's
    // edge palms), or jump there when nothing should move.
    const startSettle = (to: number) => {
      if (!renderer) return;
      const instant = reducedMotion.matches || renderer.software || tooSlow || !palms.length || document.hidden;
      if (instant || (s === to && !settle)) {
        settle = null;
        s = to;
        draw();
        start();
        return;
      }
      settle = { from: s, to, start: performance.now() };
      start();
    };

    const init = () => {
      if (started || disposed) return;
      started = true;
      cancelIdle();
      startedAt = performance.now();
      measure();
      renderer = forceStill ? null : BackdropRenderer.create(canvas, touch);
      if (!renderer) {
        startStill();
        return;
      }
      applySize();
      draw();
      if (renderer) setMode("live");
      start();
    };

    // Under the homepage, set up when the browser is idle (the scene comes
    // first), so the first frame is ready before the visitor leaves; anywhere
    // else, right away, drawing the first frame now.
    let idleId = 0;
    let idleTimer = 0;
    const cancelIdle = () => {
      if (idleId) window.cancelIdleCallback?.(idleId);
      window.clearTimeout(idleTimer);
      idleId = idleTimer = 0;
    };
    if (!home) init();
    else if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(init, { timeout: IDLE_TIMEOUT_MS });
    else idleTimer = window.setTimeout(init, 600);

    // The homepage mounting or unmounting. Read after the commit (a
    // microtask), so a mount and unmount in the same commit (Strict Mode)
    // changes nothing.
    let homeQueued = false;
    const applyHome = () => {
      homeQueued = false;
      if (disposed) return;
      const next = homeCount > 0;
      if (next === home) return;
      home = next;
      if (!home) {
        leftHome = true;
        init();                        // if it hasn't yet: set up and draw now, at the homepage's pose
        startSettle(1);
      } else if (!leftHome && performance.now() - mountedAt < FIRST_LOAD_MS) {
        // The first page is the homepage (it hydrated after the backdrop): no glide under it.
        settle = null;
        s = 0;
        draw();
      } else {
        startSettle(0);
      }
    };
    const onHome = () => {
      if (homeQueued) return;
      homeQueued = true;
      queueMicrotask(applyHome);
    };
    homeListeners.add(onHome);

    let resizeRaf = 0;
    let stillTimer = 0;
    const observer = new ResizeObserver(() => {
      if (!started) return;
      if (renderer) {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          const before = applied;
          applySize();
          if (renderer && applied !== before) {
            draw();
            start();
          }
        });
      } else if (still) {
        window.clearTimeout(stillTimer);
        stillTimer = window.setTimeout(drawStill, STILL_DEBOUNCE_MS);
      }
    });
    observer.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) return;
      if (renderer && !raf && Math.abs(skyDay(true) - lastDay) > 0.002) draw();
      start();
    };
    const onMotion = () => {
      if (reducedMotion.matches) {
        settle = null;
        s = home ? 0 : 1;
        if (renderer) draw();
      } else {
        start();
      }
    };
    // The sun/moon switch: fade over every frame (or redraw the still once).
    const onSkyMode = () => {
      if (!started) return;
      if (!renderer) {
        drawStill();
        return;
      }
      if (home || reducedMotion.matches || document.hidden) {
        draw(true);
        return;
      }
      fadeUntil = performance.now() + FADE_MS;
      start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    const unsubscribe = subscribeSkyMode(onSkyMode);
    // While nothing animates, follow Stanford time (dawn and dusk drift slowly).
    const recheck = window.setInterval(() => {
      if (!started || raf || document.hidden || Math.abs(skyDay(true) - lastDay) < 0.002) return;
      if (renderer) draw(true);
      else drawStill();
    }, RECHECK_MS);
    // A paused sway looks now and then for its dialog or menu closing.
    const pauseCheck = window.setInterval(() => {
      if (!renderer || raf || !overlay) return;
      overlay = document.querySelector(PAUSE_SELECTOR) !== null;
      if (!overlay) start();
    }, PAUSE_CHECK_MS);

    // Phones may drop the context in the background: while it's gone the CSS
    // gradient shows; it's rebuilt when restored, or after 2 s the 2D still
    // takes over.
    let restoreTimer = 0;
    const onLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      if (!renderer) return;
      setMode("loading");
      window.clearTimeout(restoreTimer);
      restoreTimer = window.setTimeout(() => fail("WebGL context lost"), RESTORE_WAIT_MS);
    };
    const onRestored = () => {
      window.clearTimeout(restoreTimer);
      if (!renderer) return;
      const light = renderer.isLight;
      const next = BackdropRenderer.create(canvas, light);
      if (!next) {
        fail("WebGL context could not be restored");
        return;
      }
      renderer = next;
      applied = { w: 0, h: 0, dpr: 0 };
      applySize();
      draw();
      if (renderer) setMode("live");
      start();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    return () => {
      disposed = true;
      cancelIdle();
      homeListeners.delete(onHome);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      window.clearTimeout(stillTimer);
      window.clearTimeout(restoreTimer);
      window.clearInterval(reportTimer);
      window.clearInterval(recheck);
      window.clearInterval(pauseCheck);
      debug?.dispose();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
      unsubscribe();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      renderer?.dispose();
      still?.release();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-scene={mode}
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full overflow-hidden print:hidden"
    >
      <canvas
        ref={stillRef}
        className={cn("absolute inset-0 h-full w-full opacity-0 transition-opacity duration-[400ms]", mode === "still" && "opacity-100")}
      />
      <canvas
        ref={glRef}
        className={cn("absolute inset-0 h-full w-full opacity-0 transition-opacity duration-[400ms]", mode === "live" && "opacity-100")}
      />
    </div>
  );
}
