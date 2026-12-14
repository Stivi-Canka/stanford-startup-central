"use client";

import { useEffect, useRef, useState } from "react";
import { createSkyDebug, describeGl } from "@/components/skyline/debug";
import type { SceneMode } from "@/components/skyline/scene-mode";
import { cappedDpr, isTouchDevice } from "@/components/skyline/still";
import { mastheadHeight } from "@/lib/layout";
import { getPageForm, subscribePageForm, type PageFormKind } from "@/lib/page-form";
import { skyDay, subscribeSkyMode } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { formStateFor, lerpFormState, placedPalmsFrom, SWAY_SPEED, type FormState } from "./layout";
import { muteOverridesFromUrl } from "./palette";
// Types only: the WebGL renderer and the 2D still painter load on first use
// (init and startStill), so the layout chunk every page shares stays small.
import type { BackdropRenderer } from "./renderer";
import type { createStillPainter } from "./still";

const FPS = 15;               // the palms' slow sway needs no more
const SETTLE_MS = 460;        // horizon, skyline, and palm glide between page forms (in sync with CSS VTs)
const FADE_MS = 1300;         // a day/night switch fades over 1.2 s (lib/sky-time.ts)
const STILL_TIME = 4.5;       // the moment still frames show (the sway clock starts here)
const RECHECK_MS = 60_000;    // a static frame follows Stanford time this often
const PAUSE_CHECK_MS = 500;   // how often a paused sway looks for its dialog or menu closing
const RESTORE_WAIT_MS = 2000; // a lost context that isn't back by then gets the 2D still
const IDLE_TIMEOUT_MS = 1500; // under the homepage, set up within this long
const STILL_DEBOUNCE_MS = 120;
const PAUSE_SELECTOR = "dialog[open], [data-backdrop-pause]";
// Text entry on card pages (sign in, onboarding): the sway holds still while
// someone types, and resumes once the field loses focus.
const FIELD_SELECTOR =
  'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="file"], [type="range"], [type="color"], [type="image"], [type="hidden"])';

/** True only while the browser has an active CSS View Transition (safe on older browsers). */
function isViewTransitionActive(): boolean {
  try {
    return document.documentElement.matches(":active-view-transition");
  } catch {
    return false;
  }
}

// Mirrors CSS `--ease-out`: cubic-bezier(0.2, 0.7, 0.2, 1) (app/globals.css),
// solved for x by bisection so the WebGL horizon and palms glide in lockstep
// with the View Transition paper/scene clip animations.
const bezier = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
function easeOut(x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 24; i++) {
    const v = bezier(t, 0.2, 0.2);
    if (Math.abs(v - x) < 1e-5) break;
    if (v < x) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return bezier(t, 0.7, 1);
}

/**
 * The unified halftone sky canvas behind every page (DESIGN.md §2.4), mounted
 * once in `app/layout.tsx` so it never remounts across navigations. Decorative.
 *
 * Subscribes to `lib/page-form.ts` and draws all three page forms:
 * - `home`: hero edge palms paused/idle under the homepage's own full scene.
 * - `masthead`: compressed sky in [0, H], faint right-aligned Stanford skyline
 *   silhouette, edge palms resting on the horizon; WebGL scissors to [0, H] and
 *   pauses sway via IntersectionObserver when the masthead scrolls out of view.
 * - `card`: full-viewport sky, larger bottom skyline silhouette, brighter lush
 *   palms framing the compact centered card.
 *
 * Between forms, horizon, skyline, palms, and palette glide smoothly (~460ms)
 * only while `:active-view-transition` is active (and reduced motion is off);
 * otherwise they snap immediately. Falls back to the 2D still (`still.ts`,
 * `?backdrop=still`) and CSS sky gradient. `?debug=sky` shows live telemetry.
 */
export function Backdrop() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<SceneMode>("loading");

  useEffect(() => {
    const canvas = glRef.current;
    const stillCanvas = stillRef.current;
    const sentinel = sentinelRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !stillCanvas || !sentinel || !wrap) return;

    const forceStill = new URLSearchParams(window.location.search).get("backdrop") === "still";
    const muteOverrides = muteOverridesFromUrl();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touch = isTouchDevice();

    let disposed = false;
    let form: PageFormKind = getPageForm();
    wrap.dataset.form = form;

    let started = false;
    let Renderer: typeof BackdropRenderer | null = null;
    let renderer: BackdropRenderer | null = null;
    let still: ReturnType<typeof createStillPainter> | null = null;
    let lastError = "";
    let size = { w: 1, h: 1 };
    let applied = { w: 0, h: 0, dpr: 0 };
    let currentState: FormState = formStateFor(form, 1440, 900, 5, muteOverrides);
    let transition: { from: FormState; to: FormState; toForm: PageFormKind; start: number } | null = null;
    let mastheadVisible = true;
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

    const currentCell = () => renderer?.size.cell ?? Math.max(2, Math.round((size.w < 640 ? 4 : 5) * Math.min(window.devicePixelRatio || 1, 2))) / Math.min(window.devicePixelRatio || 1, 2);

    const scissorFor = (): number | null => {
      if (form === "masthead" && transition === null) return mastheadHeight(size.w);
      return null;
    };

    // Why the palms aren't swaying right now, or null if they should be.
    const blockedBy = (): string | null => {
      if (!renderer) return still ? "2D still" : started ? "nothing can draw (CSS gradient)" : "not set up";
      if (document.hidden) return "tab hidden";
      if (form === "home") return "under the homepage";
      if (form === "masthead" && !mastheadVisible) return "masthead scrolled out";
      if (reducedMotion.matches) return "reduced motion";
      if (renderer.software) return "software WebGL";
      if (tooSlow) return "too slow";
      if (!placedPalmsFrom(currentState).length) return "no palms";
      if (overlay) return "dialog, menu or field focus";
      return null;
    };

    // ?debug=sky: an on-screen readout of what's running.
    const debug = createSkyDebug("backdrop");
    const report = () => {
      if (!debug) return;
      const busy = transition !== null || performance.now() < fadeUntil;
      const paused = blockedBy();
      const sc = scissorFor();
      debug.set("mode", renderer ? "WebGL" : still ? "2D still" : started ? "CSS gradient" : "waiting");
      debug.set("webgl", renderer ? describeGl(renderer.gl) : "none");
      debug.set("software webgl", renderer?.software ?? false);
      debug.set("light (1 sample/dot)", renderer?.isLight ?? false);
      debug.set("prefers-reduced-motion", reducedMotion.matches ? "REDUCE (animation off)" : "no");
      debug.set("form", form);
      debug.set("horizon", `${Math.round(currentState.horizon)}px${sc ? " (scissored)" : ""}`);
      debug.set("masthead visible", mastheadVisible);
      debug.set("palms", placedPalmsFrom(currentState).length);
      debug.set("fps target", busy ? "every frame (transition or fade)" : paused ? 0 : FPS);
      debug.set("transition", transition ? `-> ${transition.toForm}` : "idle");
      debug.set("paused", paused ?? "no");
      debug.set("too slow", tooSlow);
      debug.set("dpr", `${window.devicePixelRatio} (cap ${dprCap})`);
      debug.set("canvas", renderer ? `${canvas.width}x${canvas.height} for ${Math.round(size.w)}x${Math.round(size.h)} css, cell ${renderer.size.cell.toFixed(2)}` : "-");
      debug.set(renderer ? "frame ms (gpu waited)" : "still ms", (renderer ? renderMs : stillMs).toFixed(2));
      if (lastError) debug.set("last error", lastError);
    };
    const reportTimer = debug ? window.setInterval(report, 1000) : 0;

    // The 2D still: matches home, masthead (compressed sky + horizon band), and card forms.
    const drawStill = () => {
      if (!still || disposed) return;
      measure();
      const { w, h } = size;
      const dpr = cappedDpr(w, h, Math.min(window.devicePixelRatio || 1, 2));
      const cell = Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr)) / dpr;
      currentState = formStateFor(form, w, h, cell, muteOverrides);
      const day = skyDay(true);
      let ok = false;
      try {
        const t0 = performance.now();
        ok = still.draw({
          w,
          h,
          day,
          time: STILL_TIME * SWAY_SPEED,
          horizon: currentState.horizon,
          skyline: currentState.skyline,
          palms: placedPalmsFrom(currentState),
          palmLift: currentState.palmLift,
          mastheadCalm: currentState.mastheadCalm,
          lights: currentState.lights,
          sun: currentState.sun,
          mute: currentState.mute,
          scissorBottom: form === "masthead" ? mastheadHeight(w) : null,
        });
        stillMs = performance.now() - t0;
        lastDay = day;
      } catch (error) {
        console.error("Backdrop: still frame failed", error);
        lastError = `still: ${error instanceof Error ? error.message : String(error)}`;
      }
      if (!ok) {
        still.release();
        still = null;
      }
      if (!disposed) setMode(ok ? "still" : "backdrop");
    };
    const startStill = () => {
      import("./still").then(
        (m) => {
          if (disposed || renderer) return;
          still = m.createStillPainter(stillCanvas);
          drawStill();
        },
        (error) => {
          console.error("Backdrop: still painter failed to load", error);
          lastError = `still: ${error instanceof Error ? error.message : String(error)}`;
          if (!disposed) setMode("backdrop");
        },
      );
    };
    const fail = (why: string, error?: unknown) => {
      if (!renderer) return;
      console.warn(`Backdrop: ${why}; showing the still frame.`, error ?? "");
      lastError = `${why}${error instanceof Error ? `: ${error.message}` : ""}`;
      cancelAnimationFrame(raf);
      raf = 0;
      transition = null;
      renderer.dispose();
      renderer = null;
      startStill();
    };

    // One WebGL frame at the current state and sway clock.
    const draw = (instant = reducedMotion.matches) => {
      if (!renderer || disposed) return;
      try {
        const t0 = debug ? performance.now() : 0;
        const day = skyDay(instant);
        renderer.render({
          day,
          time: clock * SWAY_SPEED,
          horizon: currentState.horizon,
          skyline: currentState.skyline,
          palms: placedPalmsFrom(currentState),
          palmLift: currentState.palmLift,
          mastheadCalm: currentState.mastheadCalm,
          lights: currentState.lights,
          sun: currentState.sun,
          mute: currentState.mute,
          scissorBottom: scissorFor(),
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
      const nextTarget = formStateFor(form, size.w, size.h, renderer.size.cell, muteOverrides);
      if (transition) {
        transition = { ...transition, to: nextTarget };
      } else {
        currentState = nextTarget;
      }
    };

    // Frames that keep arriving late step the work down: standard resolution,
    // one sample per dot, then a still frame.
    const judge = (interval: number, now: number) => {
      if (now - startedAt < 3000) return;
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

    // The loop: every frame while gliding between forms or fading day/night,
    // else 15 fps while the palms sway, else completely idle.
    const loop = (now: number) => {
      raf = 0;
      if (!renderer || disposed) return;
      const busy = transition !== null || now < fadeUntil;
      const sway = blockedBy() === null;
      if (!busy && !sway) {
        lastFrame = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      if (!busy && lastFrame && now - lastFrame < 1000 / FPS - 2) return;
      if (sway) {
        overlay = pauseWanted();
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
      if (transition) {
        const k = Math.min(1, (now - transition.start) / SETTLE_MS);
        currentState = lerpFormState(transition.from, transition.to, easeOut(k));
        if (k >= 1) {
          currentState = transition.to;
          transition = null;
        }
      }
      draw();
    };
    const start = () => {
      if (!raf && renderer && !disposed) raf = requestAnimationFrame(loop);
    };

    // Something the sway should hold still for: an open dialog or menu, or
    // (on card pages) a focused text field.
    const pauseWanted = () =>
      document.querySelector(PAUSE_SELECTOR) !== null ||
      (form === "card" && document.activeElement?.matches(FIELD_SELECTOR) === true);

    const init = () => {
      if (started || disposed) return;
      started = true;
      cancelIdle();
      if (forceStill) {
        startStill();
        return;
      }
      import("./renderer").then(
        (m) => {
          if (disposed) return;
          Renderer = m.BackdropRenderer;
          // The shaders compile off the main thread; the 2D still or gradient shows until then.
          return Renderer.prepare(canvas, touch, () => disposed).then((next) => {
            if (disposed) {
              next?.dispose();
              return;
            }
            startedAt = performance.now();
            measure();
            renderer = next;
            if (!renderer) {
              startStill();
              return;
            }
            applySize();
            currentState = formStateFor(form, size.w, size.h, renderer.size.cell, muteOverrides);
            draw();
            if (renderer) setMode("live");
            start();
          });
        },
        (error) => {
          console.warn("Backdrop: renderer failed to load; showing the still frame.", error);
          lastError = `renderer: ${error instanceof Error ? error.message : String(error)}`;
          if (!disposed) startStill();
        },
      );
    };

    // Under the homepage, set up when idle (the homepage scene comes first), so
    // the first frame is ready before the visitor leaves; elsewhere, right away.
    let idleId = 0;
    let idleTimer = 0;
    const cancelIdle = () => {
      if (idleId) window.cancelIdleCallback?.(idleId);
      window.clearTimeout(idleTimer);
      idleId = idleTimer = 0;
    };
    if (form !== "home") init();
    else if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(init, { timeout: IDLE_TIMEOUT_MS });
    else idleTimer = window.setTimeout(init, 600);

    // Subscribe to page-form transitions from lib/page-form.ts (runs inside
    // PageForm's useLayoutEffect, synchronously within startViewTransition).
    const onForm = (nextForm: PageFormKind, prev: PageFormKind | null) => {
      if (disposed) return;
      const prevForm = form;
      wrap.dataset.form = nextForm;

      if (!started) {
        if (nextForm === "home") {
          form = nextForm;
          return;
        }
        // Navigating away from home before idle init ran: set up now. The
        // renderer loads a moment later and draws the destination form.
        init();
      }

      form = nextForm;
      if (nextForm === prevForm && !transition) return;

      if (!renderer) {
        if (still) drawStill();
        return;
      }

      measure();
      const target = formStateFor(nextForm, size.w, size.h, currentCell(), muteOverrides);
      const shouldGlide =
        prev !== null &&
        prev !== nextForm &&
        !reducedMotion.matches &&
        !renderer.software &&
        !tooSlow &&
        !document.hidden &&
        isViewTransitionActive();

      if (!shouldGlide) {
        transition = null;
        currentState = target;
        draw();
        start();
        return;
      }

      transition = { from: currentState, to: target, toForm: nextForm, start: performance.now() };
      draw();
      start();
    };
    const unsubscribeForm = subscribePageForm(onForm);

    // Pause palm sway when the masthead band [0, H] scrolls out of view (never a scroll listener).
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry || disposed) return;
        const next = entry.isIntersecting;
        if (next === mastheadVisible) return;
        mastheadVisible = next;
        if (next && form === "masthead") {
          if (renderer && !raf && Math.abs(skyDay(true) - lastDay) > 0.002) draw();
          start();
        }
      },
      { threshold: 0 },
    );
    io.observe(sentinel);

    let resizeRaf = 0;
    let stillTimer = 0;
    const resizeObserver = new ResizeObserver(() => {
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
    resizeObserver.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) return;
      if (renderer && !raf && Math.abs(skyDay(true) - lastDay) > 0.002) draw();
      start();
    };
    const onMotion = () => {
      if (reducedMotion.matches) {
        transition = null;
        if (renderer) {
          measure();
          currentState = formStateFor(form, size.w, size.h, renderer.size.cell, muteOverrides);
          draw();
        }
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
      if (form === "home" || (form === "masthead" && !mastheadVisible) || reducedMotion.matches || document.hidden) {
        draw(true);
        return;
      }
      fadeUntil = performance.now() + FADE_MS;
      start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    const unsubscribeSky = subscribeSkyMode(onSkyMode);

    // While nothing animates, follow Stanford time (dawn and dusk drift slowly).
    const recheck = window.setInterval(() => {
      if (!started || raf || document.hidden || Math.abs(skyDay(true) - lastDay) < 0.002) return;
      if (renderer) draw(true);
      else drawStill();
    }, RECHECK_MS);

    // A paused sway looks now and then for its dialog or menu closing.
    const pauseCheck = window.setInterval(() => {
      if (!renderer || raf || !overlay) return;
      overlay = pauseWanted();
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
      if (!renderer || !Renderer) return;
      const light = renderer.isLight;
      const next = Renderer.create(canvas, light);
      if (!next) {
        fail("WebGL context could not be restored");
        return;
      }
      renderer = next;
      applied = { w: 0, h: 0, dpr: 0 };
      applySize();
      currentState = formStateFor(form, size.w, size.h, renderer.size.cell, muteOverrides);
      draw();
      if (renderer) setMode("live");
      start();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    return () => {
      disposed = true;
      cancelIdle();
      unsubscribeForm();
      io.disconnect();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      window.clearTimeout(stillTimer);
      window.clearTimeout(restoreTimer);
      window.clearInterval(reportTimer);
      window.clearInterval(recheck);
      window.clearInterval(pauseCheck);
      debug?.dispose();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
      unsubscribeSky();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      renderer?.dispose();
      still?.release();
    };
  }, []);

  return (
    <>
      {/* In-flow top-of-document sentinel matching the masthead band [0, H] for IntersectionObserver. */}
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[var(--mh,280px)] print:hidden"
      />
      <div
        ref={wrapRef}
        aria-hidden="true"
        data-backdrop-wrap=""
        data-scene={mode}
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full overflow-hidden print:hidden"
      >
        <canvas
          ref={stillRef}
          className={cn("absolute inset-0 h-full w-full opacity-0 transition-opacity duration-200 ease-paper motion-reduce:transition-none", mode === "still" && "opacity-100")}
        />
        <canvas
          ref={glRef}
          className={cn("absolute inset-0 h-full w-full opacity-0 transition-opacity duration-200 ease-paper motion-reduce:transition-none", mode === "live" && "opacity-100")}
        />
      </div>
    </>
  );
}
