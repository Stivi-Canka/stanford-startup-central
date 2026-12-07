"use client";

import { useEffect, useRef, useState } from "react";
import { skyDay, subscribeSkyMode } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { BANNER_MESSAGES } from "./banner";
import { gullAt, newGulls, newPlane, pickMessage, planeAt, type Gull, type Plane, type Vec4 } from "./flyers";
import { GUST_LIFE, NO_EFFECTS, SkylineRenderer, type SkylineEffects } from "./renderer";

const FPS = 30;
// The moment shown as a still frame for reduced motion.
const STILL_TIME = 4.5;
const SHOOT_EVERY: [number, number] = [10, 20];
const SHOOT_LIFE = 0.9;
const BEAM_EVERY: [number, number] = [16, 32];
const BEAM_LIFE = 5.5;
const GUST_EVERY: [number, number] = [20, 30];
const GULL_EVERY: [number, number] = [15, 30];
const PLANE_EVERY: [number, number] = [60, 90];
// A still frame (reduced motion, or a paused loop) re-checks Stanford time this often.
const RECHECK_MS = 60_000;

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

/**
 * Stanford in halftone dots: Memorial Church, Hoover Tower, the Dish and palms,
 * at night or in golden hour, following the time at Stanford (lib/sky-time.ts)
 * with a gradual blend at sunrise and sunset. Decorative, so it's hidden from
 * assistive tech. Palms sway, with a gust every 20-30 s. At night stars twinkle,
 * and a shooting star and the Dish's beam appear now and then; by day gulls glide
 * past and, more rarely, a banner plane. The dot grid never moves. Reduced
 * motion gets one still frame with no events. Without WebGL the canvas stays
 * empty and the dark hero shows through.
 */
export function Skyline({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: SkylineRenderer | null = null;
    let onScreen = true;
    let raf = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let dprCap = 2;
    let clock = STILL_TIME;
    let size = { w: 0, h: 0 };

    // How far the page has scrolled past the pinned hero: 0 at the top, 1 once the
    // first section covers it. Stars fade with it; at 1 the loop pauses.
    let covered = 0;
    // Occasional events, scheduled on the scene clock. Night: shooting stars and
    // the Dish's beam. Day: gulls and the banner plane.
    let shoot: [number, number, number] | null = null;
    let shootAt = clock + between([4, 12]);
    let shootStart = 0;
    let beamAt = clock + between([6, 14]);
    let beamStart = -100;
    let gustAt = clock + between([8, 14]);
    let gustStart = -100;
    let gulls: Gull[] = [];
    let gullAtTime = clock + between([4, 9]);
    let plane: Plane | null = null;
    let planeAtTime = clock + between([18, 30]);
    let lastMessage: string | null = null;

    const animating = () => !!renderer && onScreen && covered < 1 && !document.hidden && !reducedMotion.matches;

    const effects = (): SkylineEffects => {
      const stars = 1 - Math.min(1, covered / 0.6);
      if (reducedMotion.matches) return { ...NO_EFFECTS, stars };
      const shootAge = shoot ? clock - shootStart : -1;
      const beamAge = clock - beamStart;
      const gustAge = clock - gustStart;
      const width = size.w;
      return {
        shoot: shoot && shootAge <= SHOOT_LIFE ? [shoot[0], shoot[1], shoot[2], shootAge] : [0, 0, 0, -1],
        beam: beamAge <= BEAM_LIFE ? beamAge : -1,
        stars,
        gust: gustAge <= GUST_LIFE ? gustAge : -1,
        gulls: gulls.map((g) => gullAt(g, clock, width)).filter((g): g is Vec4 => g !== null),
        plane: plane ? planeAt(plane, clock, width) : null,
      };
    };
    const drawNow = () => {
      if (!renderer) return;
      renderer.setDay(skyDay(reducedMotion.matches));
      renderer.render(reducedMotion.matches ? STILL_TIME : clock, effects());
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
      const plan = renderer.flightPlan();
      if (clock >= gullAtTime) {
        if (isDay) {
          const y = plan.gullBand[0] + Math.random() * (plan.gullBand[1] - plan.gullBand[0]);
          gulls.push(...newGulls(clock, { width: plan.width, cell: plan.cell, y, span: plan.gullSpan, speed: plan.gullSpeed }));
        }
        gullAtTime = clock + between(GULL_EVERY);
      }
      gulls = gulls.filter((g) => gullAt(g, clock, plan.width) !== null);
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

    const loop = (now: number) => {
      raf = 0;
      if (!animating()) {
        lastFrame = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      if (lastFrame && now - lastFrame < 1000 / FPS - 2) return;
      if (lastFrame) {
        // Safeguard for slow devices: if frames keep arriving well under 20 a
        // second, render at standard resolution (the full-resolution dot pass is
        // the costly part on high-density screens). The dots look the same.
        slowFrames = now - lastFrame > 55 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > 45 && dprCap > 1) {
          dprCap = 1;
          applySize();
        }
        step(Math.min(now - lastFrame, 100) / 1000);
      }
      lastFrame = now;
      renderer!.render(clock, effects());
    };
    const start = () => {
      if (!raf && animating()) raf = requestAnimationFrame(loop);
    };
    const applySize = () => {
      if (!renderer || !size.w || !size.h) return;
      renderer.resize(size.w, size.h, Math.min(window.devicePixelRatio || 1, dprCap));
      drawNow();
    };
    const setup = () => {
      renderer = SkylineRenderer.create(canvas);
      if (!renderer) return;
      applySize();
      setReady(true);
      start();
    };

    const rect = canvas.getBoundingClientRect();
    size = { w: rect.width, h: rect.height };
    setup();

    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(([entry]) => {
      size = { w: entry.contentRect.width, h: entry.contentRect.height };
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(applySize);
    });
    resizeObserver.observe(canvas);

    // Pause while the hero is scrolled away or the tab is hidden.
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      start();
    });
    intersection.observe(canvas);

    let scrollRaf = 0;
    const onScroll = () => {
      covered = Math.min(1, Math.max(0, window.scrollY / Math.max(1, canvas.clientHeight)));
      // The loop picks the change up; when it isn't running (reduced motion), redraw once.
      if (reducedMotion.matches && !scrollRaf) {
        scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; drawNow(); });
      }
      start();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onVisibility = () => start();
    const onMotion = () => (reducedMotion.matches ? drawNow() : start());
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    // Day or night changed (the toggle), or the clock moved on while nothing animates.
    const onMode = () => (animating() ? start() : drawNow());
    const unsubscribe = subscribeSkyMode(onMode);
    const recheck = window.setInterval(() => {
      if (!animating() && !document.hidden) drawNow();
    }, RECHECK_MS);

    // Phones may drop the WebGL context in the background; rebuild it on return.
    const onContextLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", setup);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
      unsubscribe();
      window.clearInterval(recheck);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", setup);
      renderer?.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0", className)}
    />
  );
}
