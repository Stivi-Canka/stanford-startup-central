"use client";

import { useEffect, useRef, useState } from "react";
import { getSkyView, skyDay, subscribeSkyMode, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { BANNER_MESSAGES } from "./banner";
import { newPlane, pickMessage, planeAt, type Plane } from "./flyers";
import {
  GLINT_LIFE,
  GUST_LIFE,
  heroStill,
  NO_EFFECTS,
  SkylineRenderer,
  type SignAvoid,
  type SkylineEffects,
} from "./renderer";
import { BACKDROP, type SceneMode } from "./scene-mode";
import { createSkyDebug, describeGl } from "./debug";
import { drawStill, isTouchDevice } from "./still";

const FPS = 30;
const FPS_TOUCH = 20;                  // lighter on phones and tablets; the motion is slow anyway
const FPS_TOUCH_SLOW = 12;             // and lighter still if a phone falls behind
// The moment shown as a still frame (reduced motion, slow devices, exports).
const STILL_TIME = 4.5;
const SHOOT_EVERY: [number, number] = [10, 20];
const SHOOT_LIFE = 0.9;
const BEAM_EVERY: [number, number] = [16, 32];
const BEAM_LIFE = 5.5;
const GUST_EVERY: [number, number] = [20, 30];
const PLANE_EVERY: [number, number] = [60, 90];
const GLINT_EVERY: [number, number] = [8, 14];   // the About sign's "i", day and night
// A still frame (reduced motion, or a paused loop) re-checks Stanford time this often.
const RECHECK_MS = 60_000;
// If the context is lost and not restored within this long, show the still frame.
const RESTORE_WAIT_MS = 2000;

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

/**
 * Stanford in halftone dots: Memorial Church, Hoover Tower, the Dish and palms,
 * at night or in golden hour, following the time at Stanford (lib/sky-time.ts)
 * with a gradual blend at sunrise and sunset. Decorative, so it's hidden from
 * assistive tech. Palms sway, with a gust every 20-30 s. At night stars twinkle,
 * and a shooting star and the Dish's beam appear now and then; by day a red
 * banner plane crosses from right to left, high above the buildings. The dot grid never moves.
 *
 * Phones and tablets render lighter: one sample per dot, a capped resolution
 * and 20 frames a second. It's never blank. Reduced motion, or a desktop too
 * slow to keep up, gets one still frame with no events. Without WebGL (or if it
 * fails or is lost) a 2D canvas shows a still of the sky and foothills
 * (still.ts), and if even that fails, a gradient in the scene's colours.
 *
 * The About sign stands on the plaza (renderer.ts aboutSignRect); its "i"
 * glints every 8-14 s. It keeps clear of the hero's text, `signAvoid` (the
 * measured block; a generous guess until then). The still frame and the
 * gradient leave the sign out, so `onModeChange` tells the page which one is
 * showing, and `onCell` reports the dot spacing the scene uses, so the page
 * can place its button exactly over the sign.
 */
export function Skyline({
  className,
  onModeChange,
  onCell,
  signAvoid,
}: {
  className?: string;
  onModeChange?: (mode: SceneMode) => void;
  onCell?: (cell: number) => void;
  signAvoid?: SignAvoid;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<SceneMode>("loading");
  const [paused, setPaused] = useState(false);
  const [view, setView] = useState<SkyView>("night");
  // The latest props, for the long-lived loop below.
  const onCellRef = useRef(onCell);
  const avoidRef = useRef(signAvoid);
  // Set by the loop: re-place the sign and redraw.
  const applyAvoidRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  useEffect(() => {
    onCellRef.current = onCell;
  }, [onCell]);

  useEffect(() => {
    avoidRef.current = signAvoid;
    applyAvoidRef.current?.();
  }, [signAvoid]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const stillCanvas = stillRef.current;
    if (!wrap || !canvas || !stillCanvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touch = isTouchDevice();
    let fps = touch ? FPS_TOUCH : FPS;
    let renderer: SkylineRenderer | null = null;
    let fallback = false;
    let inView = true;
    let raf = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let tooSlow = false;
    let started = 0;
    let dprCap = 2;
    let clock = STILL_TIME;
    let size = { w: 0, h: 0 };
    let restoreTimer = 0;
    let disposed = false;

    // Occasional events, scheduled on the scene clock. Night: shooting stars and
    // the Dish's beam. Day: the banner plane.
    let shoot: [number, number, number] | null = null;
    let shootAt = clock + between([4, 12]);
    let shootStart = 0;
    let beamAt = clock + between([6, 14]);
    let beamStart = -100;
    let gustAt = clock + between([8, 14]);
    let gustStart = -100;
    let plane: Plane | null = null;
    let planeAtTime = clock + between([18, 30]);
    let lastMessage: string | null = null;
    let glintAt = clock + between([3, 6]);
    let glintStart = -100;

    const still = () => reducedMotion.matches || tooSlow;
    // Animate only while the hero is visible in the viewport and the tab is active.
    const animating = () => !!renderer && !fallback && inView && !document.hidden && !still();

    // ?debug=sky: an on-screen readout of what's running (see debug.ts).
    const debug = createSkyDebug("hero");
    const report = (why?: string) => {
      if (!debug) return;
      debug.set("mode", fallback ? "2D still (no WebGL)" : renderer ? (still() ? "WebGL still frame" : "WebGL animating") : "starting");
      debug.set("webgl", renderer ? describeGl(renderer.glInfo) : "none");
      debug.set("software webgl", renderer?.software ?? false);
      debug.set("light mode", renderer?.isLight ?? false);
      debug.set("prefers-reduced-motion", reducedMotion.matches ? "REDUCE (animation off)" : "no");
      debug.set("touch device", touch);
      debug.set("too slow", tooSlow);
      debug.set("fps target", fps);
      debug.set("dpr", `${window.devicePixelRatio} (cap ${dprCap})`);
      debug.set("canvas", `${canvas.width}x${canvas.height} for ${Math.round(size.w)}x${Math.round(size.h)} css`);
      debug.set("in view", inView);
      debug.set("tab hidden", document.hidden);
      if (why) debug.set("last error", why);
    };
    const reportTimer = debug ? window.setInterval(() => report(), 1000) : 0;

    // The static fallback: the 2D still, or failing that the gradient.
    const showFallback = () => {
      fallback = true;
      cancelAnimationFrame(raf);
      raf = 0;
      const current = getSkyView();
      setView(current);
      if (!size.w || !size.h) return;
      let ok = false;
      try {
        ok = drawStill(stillCanvas, heroStill(size.w, size.h, current), size.w, size.h);
      } catch (error) {
        console.error("Skyline: still frame failed", error);
      }
      if (!disposed) setMode(ok ? "still" : "backdrop");
    };
    const fail = (why: string, error?: unknown) => {
      if (fallback) return;
      console.warn(`Skyline: ${why}; showing the still frame.`, error ?? "");
      report(`${why}: ${error instanceof Error ? error.message : String(error ?? "")}`);
      renderer = null;
      showFallback();
    };

    const effects = (): SkylineEffects => {
      if (still()) return NO_EFFECTS;
      const shootAge = shoot ? clock - shootStart : -1;
      const beamAge = clock - beamStart;
      const gustAge = clock - gustStart;
      const glintAge = clock - glintStart;
      return {
        shoot: shoot && shootAge <= SHOOT_LIFE ? [shoot[0], shoot[1], shoot[2], shootAge] : [0, 0, 0, -1],
        beam: beamAge <= BEAM_LIFE ? beamAge : -1,
        stars: 1,
        gust: gustAge <= GUST_LIFE ? gustAge : -1,
        plane: plane ? planeAt(plane, clock, size.w) : null,
        glint: glintAge <= GLINT_LIFE ? glintAge : -1,
      };
    };
    const drawNow = () => {
      if (fallback) {
        showFallback();
        return;
      }
      if (!renderer) return;
      try {
        renderer.setDay(skyDay(still()));
        renderer.render(still() ? STILL_TIME : clock, effects());
      } catch (error) {
        fail("drawing failed", error);
      }
    };

    const step = (dt: number) => {
      clock += dt;
      if (!renderer) return;
      const day = skyDay();
      renderer.setDay(day);
      const isDay = day >= 0.5;
      // Night events wait while it's day, and day events while it's night.
      if (clock >= shootAt) {
        if (!isDay) {
          shoot = renderer.randomShootingStar();
          shootStart = clock;
        }
        shootAt = clock + between(SHOOT_EVERY);
      }
      if (clock >= beamAt) {
        if (!isDay) beamStart = clock;
        beamAt = clock + BEAM_LIFE + between(BEAM_EVERY);
      }
      if (clock >= gustAt) {
        gustStart = clock;
        gustAt = clock + between(GUST_EVERY);
      }
      if (clock >= glintAt) {
        glintStart = clock;
        glintAt = clock + between(GLINT_EVERY);
      }
      const plan = renderer.flightPlan();
      if (clock >= planeAtTime) {
        if (isDay && !plane) {
          lastMessage = pickMessage(BANNER_MESSAGES, lastMessage);
          plane = newPlane(clock, { cell: plan.cell, y: plan.planeY, speed: plan.planeSpeed, message: lastMessage });
          renderer.setBannerText(plane.text);
        }
        planeAtTime = clock + between(PLANE_EVERY);
      }
      if (plane && !planeAt(plane, clock, plan.width)) plane = null;
    };

    // Too slow to keep up? Frames that keep arriving well behind schedule step
    // the work down: standard resolution (the dots look the same), then one
    // sample per dot. Past that, a desktop shows a still frame; a phone or
    // tablet never does, it just slows to 12 frames a second, so it keeps its
    // gentle animation.
    const judge = (interval: number, now: number) => {
      if (now - started < 3000) return;       // ignore the busy first moments after load
      const late = interval > 1000 / fps * 1.8 + 10;
      slowFrames = late ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames < 40) return;
      slowFrames = 0;
      if (!renderer) return;
      if (dprCap > 1) {
        dprCap = 1;
        applySize();
      } else if (!renderer.isLight) {
        renderer.setLight(true);
      } else if (touch) {
        fps = FPS_TOUCH_SLOW;
      } else {
        console.info("Skyline: frames too slow; showing a still frame.");
        tooSlow = true;
        drawNow();
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (!animating()) {
        lastFrame = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      if (lastFrame && now - lastFrame < 1000 / fps - 2) return;
      try {
        if (lastFrame) {
          judge(now - lastFrame, now);
          step(Math.min(now - lastFrame, 100) / 1000);
        }
        lastFrame = now;
        if (!tooSlow) {
          renderer!.render(clock, effects());
          debug?.frame();
        }
      } catch (error) {
        fail("animation failed", error);
      }
    };
    const start = () => {
      if (!raf && animating()) raf = requestAnimationFrame(loop);
    };
    const applySize = () => {
      if (!size.w || !size.h) return;
      if (renderer && !fallback) {
        try {
          if (avoidRef.current) renderer.setSignAvoid(avoidRef.current);
          renderer.resize(size.w, size.h, Math.min(window.devicePixelRatio || 1, dprCap));
          onCellRef.current?.(renderer.cell);
        } catch (error) {
          fail("resizing failed", error);
          return;
        }
      }
      drawNow();
      if (renderer && !fallback && !disposed) setMode("live");
    };
    // The hero's text block moved (fonts loaded, a resize): re-place the sign.
    applyAvoidRef.current = () => {
      if (!renderer || fallback || !avoidRef.current) return;
      renderer.setSignAvoid(avoidRef.current);
      drawNow();
    };
    // The shaders compile off the main thread (SkylineRenderer.prepare); until
    // they are ready there is no renderer, so nothing draws and the sky
    // gradient shows through, as before the first frame.
    let setupRun = 0;
    const setup = () => {
      window.clearTimeout(restoreTimer);
      renderer?.dispose();
      renderer = null;
      const run = ++setupRun;
      const stale = () => disposed || run !== setupRun;
      void SkylineRenderer.prepare(canvas, touch, stale).then(
        (next) => {
          if (stale()) {
            next?.dispose();
            return;
          }
          // Re-measure after async shader compilation so a layout or resize
          // during compilation never leaves size stale or 0x0.
          const latest = canvas.getBoundingClientRect();
          if (latest.width > 0 && latest.height > 0) size = { w: latest.width, h: latest.height };
          renderer = next;
          if (!renderer) {
            showFallback();
            return;
          }
          // A software-only context can draw the real scene, but not keep up: one still frame.
          if (renderer.software) tooSlow = true;
          fallback = false;
          started = performance.now();
          applySize();
          start();
        },
        (error) => {
          if (!stale()) fail("setup failed", error);
        },
      );
    };

    // Draw the first frame right away, before any resize or visibility event.
    const rect = canvas.getBoundingClientRect();
    size = { w: rect.width, h: rect.height };
    setup();

    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(([entry]) => {
      const next = { w: entry.contentRect.width, h: entry.contentRect.height };
      if (next.w === size.w && next.h === size.h) return;
      size = next;
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(applySize);
    });
    resizeObserver.observe(canvas);

    // Pause the WebGL loop when the hero scrolls completely out of view (never a scroll listener).
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry || disposed) return;
        const next = entry.isIntersecting;
        if (next === inView) return;
        inView = next;
        setPaused(!next);
        if (!next) {
          cancelAnimationFrame(raf);
          raf = 0;
          lastFrame = 0;
        } else {
          drawNow();
          start();
        }
      },
      { threshold: 0 },
    );
    io.observe(wrap);

    // Paused while the tab is hidden.
    const onVisibility = () => start();
    const onMotion = () => (still() ? drawNow() : start());
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    // Day or night changed (the toggle), or the clock moved on while nothing animates.
    const onMode = () => (animating() ? start() : drawNow());
    const unsubscribe = subscribeSkyMode(onMode);
    const recheck = window.setInterval(() => {
      if (!animating() && inView && !document.hidden) drawNow();
    }, RECHECK_MS);

    // Phones may drop the WebGL context in the background; rebuild it on return,
    // and show the still frame meanwhile if that takes a while.
    const onContextLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      window.clearTimeout(restoreTimer);
      restoreTimer = window.setTimeout(() => fail("WebGL context lost"), RESTORE_WAIT_MS);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", setup);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      io.disconnect();
      resizeObserver.disconnect();
      window.clearInterval(reportTimer);
      debug?.dispose();
      applyAvoidRef.current = null;
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
      unsubscribe();
      window.clearInterval(recheck);
      window.clearTimeout(restoreTimer);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", setup);
      renderer?.dispose();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={cn("relative", className)}
      data-scene={mode}
      data-paused={paused ? "true" : "false"}
    >
      {mode === "backdrop" && <div className="absolute inset-0" style={{ background: BACKDROP.hero[view] }} />}
      <canvas
        ref={stillRef}
        className={cn("absolute inset-0 h-full w-full transition-opacity duration-1000 motion-reduce:transition-none", mode === "still" ? "opacity-100" : "opacity-0")}
      />
      <canvas
        ref={canvasRef}
        className={cn("absolute inset-0 h-full w-full transition-opacity duration-1000 motion-reduce:transition-none", mode === "live" ? "opacity-100" : "opacity-0")}
      />
    </div>
  );
}
