"use client";

import { useEffect } from "react";
import styles from "./landing.module.css";
import { createPlaqueParticleEngine, type YearMeasurement } from "./plaque-particles";

/** Time between blocks that enter together, left to right. */
const STAGGER_MS = 110;
/** When many enter at once (a fast scroll, a tall screen), the whole run fits in this. */
const MAX_RUN_MS = 660;
/** After a block's particle assembly + ember glow finish, flip to "settled" to release GPU layers. */
const SETTLE_MS = 2400;

const inOrder = (a: Element, b: Element) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * Coordinates two IntersectionObservers for the landing page (no scroll listeners):
 * 1. Watches `[data-home-paper-section]` (even under reduced motion) so `<html>`
 *    switches its root background to `var(--paper)` whenever the bottom Paper
 *    section is in view — preventing dark sky from showing on bottom overscroll
 *    or mobile dynamic toolbar shifts.
 * 2. Reveals `[data-reveal]` blocks (plaques, the blank "20__" plaque, and the
 *    Founders' Club figures) once each, left to right in chronological order.
 *    Company plaque years assemble via a shared 60fps Canvas 2D particle engine
 *    and ignite a GPU-composited ember glow on the company name, then flip to
 *    `data-state="settled"` to release compositor layers. Everything is
 *    server-rendered in its resting state; with reduced motion or without
 *    JavaScript nothing is held back.
 */
export function LandingReveal() {
  // Always keep root background synced with the bottom white Paper section so
  // rubber-band overscroll and mobile dynamic toolbar reveals never show a dark bar.
  useEffect(() => {
    const paper = document.querySelector<HTMLElement>("[data-home-paper-section]");
    if (!paper) return;
    const root = document.documentElement;
    const setPaper = (on: boolean) => {
      if (on) root.dataset.homePaper = "true";
      else delete root.dataset.homePaper;
    };

    const rect = paper.getBoundingClientRect();
    setPaper(rect.top < window.innerHeight + 120 && rect.bottom > 0);

    const paperObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setPaper(entry.isIntersecting);
      },
      { rootMargin: "0px 0px 120px 0px", threshold: 0 },
    );
    paperObserver.observe(paper);

    return () => {
      paperObserver.disconnect();
      delete root.dataset.homePaper;
    };
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    // Each block reveals once per page load. Next can hide this page in an
    // Activity and run the effect again on return: blocks already shown
    // ("lit", "settled", or "seen" in view at first) are never held back again.
    const candidates = [...document.querySelectorAll<HTMLElement>("[data-reveal]")].filter(
      (el) => el.dataset.state !== "lit" && el.dataset.state !== "settled" && !("seen" in el.dataset),
    );
    const waiting: HTMLElement[] = [];
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (el.dataset.state === "waiting" || r.top >= window.innerHeight || r.bottom <= 0) waiting.push(el);
      else el.dataset.seen = "";
    }
    if (!waiting.length) return;
    for (const el of waiting) {
      el.dataset.state = "waiting";
    }

    const particles = createPlaqueParticleEngine(styles.yearCanvas);
    const settleTimers = new Set<number>();
    let cachedYearColor: string | null = null;

    const getYearColor = (sampleHost: HTMLElement): string => {
      if (cachedYearColor) return cachedYearColor;
      const resolved = getComputedStyle(sampleHost).getPropertyValue("--plaque-year").trim();
      cachedYearColor = resolved || "#e8c062";
      return cachedYearColor;
    };

    const reveal = (els: HTMLElement[]) => {
      els.sort(inOrder);
      // Read phase: measure all entering plaque year SVGs before any DOM writes.
      const measurements: (YearMeasurement | null)[] = els.map((el) => particles.measure(el));
      const firstMeasured = measurements.find((m): m is YearMeasurement => m !== null);
      const yearColor = firstMeasured ? getYearColor(firstMeasured.host) : "#e8c062";

      // Write phase: stagger reveal, kick canvas particle assembly, and schedule layer release.
      const step = Math.min(STAGGER_MS, MAX_RUN_MS / Math.max(1, els.length - 1));
      els.forEach((el, i) => {
        const staggerMs = Math.round(i * step);
        el.style.setProperty("--stagger", `${staggerMs}ms`);
        const measurement = measurements[i];
        if (measurement) {
          particles.start(measurement, staggerMs, yearColor);
        }
        el.dataset.state = "lit";

        const timer = window.setTimeout(() => {
          settleTimers.delete(timer);
          if (el.dataset.state === "lit") {
            el.dataset.state = "settled";
          }
        }, staggerMs + SETTLE_MS);
        settleTimers.add(timer);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting && (e.target as HTMLElement).dataset.state === "waiting")
          .map((e) => e.target as HTMLElement);
        if (!entering.length) return;
        entering.forEach((el) => observer.unobserve(el));
        reveal(entering);
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.15 },
    );
    waiting.forEach((el) => observer.observe(el));

    // Keyboard focus landing inside a block that is still held back reveals it at once.
    const onFocus = (event: FocusEvent) => {
      const block = (event.target as Element | null)?.closest?.<HTMLElement>('[data-reveal][data-state="waiting"]');
      if (!block) return;
      observer.unobserve(block);
      reveal([block]);
    };
    document.addEventListener("focusin", onFocus);

    const clearSettleTimers = () => {
      for (const timer of settleTimers) {
        window.clearTimeout(timer);
      }
      settleTimers.clear();
    };

    // Switching to reduced motion mid-visit: stop particles/glow and show everything at rest.
    const onMotion = () => {
      if (!reduce.matches) return;
      observer.disconnect();
      particles.flushAll();
      clearSettleTimers();
      document
        .querySelectorAll<HTMLElement>('[data-reveal][data-state="waiting"], [data-reveal][data-state="lit"]')
        .forEach((el) => {
          el.dataset.state = "settled";
        });
    };
    reduce.addEventListener("change", onMotion);

    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", onFocus);
      reduce.removeEventListener("change", onMotion);
      particles.flushAll();
      clearSettleTimers();
      document.querySelectorAll<HTMLElement>('[data-reveal][data-state="lit"]').forEach((el) => {
        el.dataset.state = "settled";
      });
    };
  }, []);

  return null;
}
